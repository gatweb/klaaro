'use server'

import { Resend } from 'resend';
import { InvoiceData } from '@/lib/mistral';

const getResend = () => {
    if (!process.env.RESEND_API_KEY) {
        throw new Error('RESEND_API_KEY is not configured');
    }
    return new Resend(process.env.RESEND_API_KEY);
};

interface EmailResult {
    success: boolean;
    message?: string;
    error?: string;
}

export async function sendInvoiceEmail(
    toEmail: string,
    invoice: InvoiceData,
    clientInfo?: { name: string, address?: string, vat?: string }
): Promise<EmailResult> {
    if (!process.env.RESEND_API_KEY) {
        console.error('RESEND_API_KEY is not configured');
        return { success: false, error: 'Serveur non configuré pour l\'envoi d\'emails.' };
    }

    const totalHT = (invoice.total_amount || 0) - (invoice.tax_amount || 0);
    // ... (rest of breakdown/items logic remains same)
    const rates = [6, 12, 21];
    const breakdownRows = rates.map(rate => {
        const items = (invoice.items || []).filter((i: any) => (i.tax_rate || 21) === rate);
        if (items.length === 0) return '';

        let base = 0;
        let tax = 0;
        items.forEach((item: any) => {
            const lineHT = item.total || 0;
            base += lineHT;
            tax += lineHT * (rate / 100);
        });

        return `
            <tr>
                <td style="padding: 4px; color: #666;">${rate}%</td>
                <td style="padding: 4px; color: #666; text-align: right;">${base.toFixed(2)} €</td>
                <td style="padding: 4px; color: #666; text-align: right;">${tax.toFixed(2)} €</td>
            </tr>
        `;
    }).join('');

    const vatBreakdownTable = breakdownRows ? `
        <table style="width: 50%; float: right; clear: both; margin-top: 10px; font-size: 0.85em; border-collapse: collapse;">
            <thead>
                <tr style="border-bottom: 1px solid #eee;">
                    <th style="text-align: left; padding: 4px;">Taux</th>
                    <th style="text-align: right; padding: 4px;">Base</th>
                    <th style="text-align: right; padding: 4px;">TVA</th>
                </tr>
            </thead>
            <tbody>
                ${breakdownRows}
            </tbody>
        </table>
        <div style="clear: both;"></div>
    ` : '';

    const itemsTableRows = (invoice.items || []).map((item: any) => `
        <tr>
            <td style="padding: 8px; border-bottom: 1px solid #ddd;">${item.description}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${item.quantity}</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${(item.unit_price || 0).toFixed(2)} €</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${(item.tax_rate || 21)}%</td>
            <td style="padding: 8px; border-bottom: 1px solid #ddd; text-align: right;">${(item.total || 0).toFixed(2)} €</td>
        </tr>
    `).join('');

    const htmlBody = `
    <div style="font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Facture #${invoice.invoice_number}</h2>
        <p>Bonjour,</p>
        <p>Veuillez trouver ci-joint les détails de la facture de <strong>${invoice.supplier_name}</strong>.</p>
        
        ${clientInfo ? `
        <div style="background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <strong>Adressé à :</strong><br>
            ${clientInfo.name}<br>
            ${clientInfo.address ? `${clientInfo.address}<br>` : ''}
            ${clientInfo.vat ? `TVA: ${clientInfo.vat}` : ''}
        </div>` : ''}

        <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
            <thead>
                <tr style="background-color: #f1f5f9; text-align: left;">
                    <th style="padding: 8px;">Description</th>
                    <th style="padding: 8px; text-align: right;">Qté</th>
                    <th style="padding: 8px; text-align: right;">P.U.</th>
                    <th style="padding: 8px; text-align: right;">TVA</th>
                    <th style="padding: 8px; text-align: right;">Total HT</th>
                </tr>
            </thead>
            <tbody>
                ${itemsTableRows}
            </tbody>
        </table>

         ${vatBreakdownTable}

        <div style="margin-top: 20px; text-align: right;">
            <p>Total HT: <strong>${totalHT.toFixed(2)} €</strong></p>
            <p>TVA: <strong>${(invoice.tax_amount || 0).toFixed(2)} €</strong></p>
            <p style="font-size: 1.25em; color: #2563eb;">Total TTC: <strong>${(invoice.total_amount || 0).toFixed(2)} €</strong></p>
        </div>

        <hr style="margin: 30px 0; border: none; border-top: 1px solid #eee;">
        <p style="font-size: 0.9em; color: #666;">
            Ceci est un email automatique envoyé via Klaaro.
        </p>
    </div>
    `;

    try {
        const resend = getResend();
        const { error } = await resend.emails.send({
            from: 'Klaaro <noreply@klaaro.be>',
            to: [toEmail],
            subject: `Facture de ${invoice.supplier_name} (#${invoice.invoice_number || 'SANS_NUMERO'})`,
            html: htmlBody,
        });

        if (error) {
            console.error('Resend error:', error);
            return { success: false, error: error.message };
        }

        return { success: true, message: 'Email envoyé avec succès !' };
    } catch (err: any) {
        console.error('Failed to send email:', err);
        return { success: false, error: err.message || 'Erreur inattendue lors de l\'envoi.' };
    }
}
