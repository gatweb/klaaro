import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { mapToStorecove, sendToStorecove } from '@/lib/storecove';

export async function POST(request: NextRequest) {
    const supabase = await createClient();

    // 1. Authenticate User
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const { invoice_id } = await request.json();

        if (!invoice_id) {
            return NextResponse.json({ error: 'invoice_id is required' }, { status: 400 });
        }

        // 2. Fetch Invoice (with RLS)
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
            return NextResponse.json({ error: 'Client not associated with this invoice' }, { status: 400 });
        }

        // 3. Fetch User Profile
        const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

        if (profileError || !profile) {
            return NextResponse.json({ error: 'User profile not found' }, { status: 404 });
        }

        // 4. Map & Send to Storecove
        const payload = mapToStorecove(invoice, profile, client);
        const storecoveResponse = await sendToStorecove(payload);

        // 5. Update Invoice Status
        const { error: updateError } = await supabase
            .from('invoices')
            .update({
                peppol_status: 'sent',
                storecove_document_id: storecoveResponse.guid, // Storecove uses 'guid'
                storecove_sent_at: new Date().toISOString()
            })
            .eq('id', invoice_id);

        if (updateError) {
            console.error('Failed to update invoice status:', updateError);
        }

        // 6. Log the event
        const { error: logError } = await supabase
            .from('peppol_logs')
            .insert({
                invoice_id: invoice_id,
                user_id: user.id,
                event_type: 'submission',
                payload: payload,
                storecove_response: storecoveResponse
            });

        if (logError) {
            console.error('Failed to log peppol event:', logError);
        }

        return NextResponse.json({ 
            success: true, 
            document_id: storecoveResponse.guid 
        });

    } catch (error: any) {
        console.error('Peppol send error:', error);
        return NextResponse.json({ 
            error: 'failed_to_send',
            details: error.message 
        }, { status: 500 });
    }
}
