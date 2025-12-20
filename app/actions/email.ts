'use server'

import { InvoiceData } from '@/lib/mistral'

interface EmailResult {
    success: boolean;
    message?: string;
}

export async function sendInvoiceEmail(toEmail: string, invoice: InvoiceData): Promise<EmailResult> {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    console.log(`
    📧 MOCK EMAIL SENT 📧
    -----------------------
    To: ${toEmail}
    Subject: Facture de ${invoice.supplier_name}
    Attachment: invoice_${invoice.invoice_number}.xml
    
    Body:
    Bonjour,
    Veuillez trouver ci-joint la facture ${invoice.invoice_number} d'un montant de ${invoice.total_amount} ${invoice.currency}.
    Cordialement.
    -----------------------
    `);

    // In a real app, use Resend, SendGrid, or Nodemailer here
    // Example: await resend.emails.send({ ... })

    return { success: true, message: 'Email envoyé avec succès !' };
}
