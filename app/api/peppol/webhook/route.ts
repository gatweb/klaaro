import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Use service role to bypass RLS for webhook updates
const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        console.log('Storecove Webhook Received:', body);

        const { event, document_submission } = body;

        if (event === 'document_submission_status_changed' && document_submission) {
            const { guid, status, error_message } = document_submission;

            // Map Storecove status to our status
            let peppolStatus = 'sent';
            if (status === 'delivered') peppolStatus = 'delivered';
            if (status === 'failed') peppolStatus = 'failed';
            if (status === 'rejected') peppolStatus = 'rejected';

            // Find the invoice by storecove_document_id
            const { data: invoice, error: findError } = await supabaseAdmin
                .from('invoices')
                .select('id, user_id')
                .eq('storecove_document_id', guid)
                .single();

            if (findError || !invoice) {
                console.error('Invoice not found for guid:', guid);
                return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
            }

            // Update Invoice
            const updateData: any = {
                peppol_status: peppolStatus,
                storecove_error_message: error_message || null
            };

            if (status === 'delivered') {
                updateData.storecove_delivered_at = new Date().toISOString();
            }

            const { error: updateError } = await supabaseAdmin
                .from('invoices')
                .update(updateData)
                .eq('id', invoice.id);

            if (updateError) {
                console.error('Failed to update invoice from webhook:', updateError);
            }

            // Log the event
            await supabaseAdmin
                .from('peppol_logs')
                .insert({
                    invoice_id: invoice.id,
                    user_id: invoice.user_id,
                    event_type: `webhook_${status}`,
                    storecove_response: body
                });

            return NextResponse.json({ success: true });
        }

        return NextResponse.json({ message: 'Event ignored' });

    } catch (error: any) {
        console.error('Webhook error:', error);
        return NextResponse.json({ error: 'webhook_failed' }, { status: 500 });
    }
}
