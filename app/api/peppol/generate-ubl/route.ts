import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { generateUBL } from '@/lib/peppol/generators/ublGenerator';
import { validateInvoice } from '@/lib/peppol/validators/invoiceValidator';
import { autoFixInvoiceData } from '@/lib/peppol/autoFix';

export async function POST(request: NextRequest) {
    const supabase = await createClient();

    // 1. Authenticate User
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { invoice_id, options } = await request.json();

        if (!invoice_id) {
            return NextResponse.json({ error: 'invoice_id is required' }, { status: 400 });
        }

        // 2. Fetch Invoice
        const { data: invoice, error: invoiceError } = await supabase
            .from('invoices')
            .select('*, clients(*)')
            .eq('id', invoice_id)
            .single();

        if (invoiceError || !invoice) {
            return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
        }

        const client = invoice.clients;
        if (!client) {
            return NextResponse.json({ error: 'Client not found' }, { status: 400 });
        }

        // 3. Fetch User Profile
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (profileError || !profile) {
            return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
        }

        // 4. Validate Invoice
        const { conflict } = autoFixInvoiceData(invoice.extracted_data as any);
        if (conflict) {
            return NextResponse.json({ 
                error: 'VALIDATION_FAILED', 
                errors: [{
                    field: 'total_amount',
                    code: 'TOTALS_DISCREPANCY_CONFLICT',
                    message_fr: `Divergence détectée : le total lu (${conflict.totalLu.toFixed(2)}€) ne correspond pas à la somme des lignes (${conflict.sommeLignes.toFixed(2)}€).`,
                    message_en: `Totals discrepancy: read total (${conflict.totalLu.toFixed(2)}€) does not match sum of items (${conflict.sommeLignes.toFixed(2)}€).`,
                    message_nl: `Afwijking gedetecteerd: gelezen totaal (${conflict.totalLu.toFixed(2)}€) komt niet overeen met regels (${conflict.sommeLignes.toFixed(2)}€).`
                }]
            }, { status: 422 });
        }

        const validation = validateInvoice(invoice.extracted_data as any, true, profile, client);
        if (!validation.valid) {
            return NextResponse.json({ 
                error: 'VALIDATION_FAILED', 
                errors: validation.errors 
            }, { status: 422 });
        }

        // 5. Generate UBL XML
        const xml = generateUBL(invoice, profile, client, options);

        // 5. Update Invoice with XML and Status
        const { error: updateError } = await supabase
            .from('invoices')
            .update({
                ubl_xml: xml,
                ubl_status: 'ubl_generated',
                ubl_generated_at: new Date().toISOString()
            })
            .eq('id', invoice_id);

        if (updateError) {
            throw new Error(`Failed to update invoice: ${updateError.message}`);
        }

        // 6. Log the generation
        await supabase
            .from('peppol_logs')
            .insert({
                invoice_id,
                user_id: user.id,
                event_type: 'generation',
                payload: { options }
            });

        return NextResponse.json({ 
            success: true, 
            xml: xml,
            ubl_status: 'ubl_generated'
        });

    } catch (error: any) {
        console.error('UBL generation error:', error);
        return NextResponse.json({ 
            error: 'generation_failed',
            details: error.message 
        }, { status: 500 });
    }
}
