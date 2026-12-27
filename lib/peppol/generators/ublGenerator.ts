import { buildInvoiceXml, type InvoiceXmlOptions } from '../invoiceXml';

/** Facture émise par l'utilisateur (`profile`) à un de ses clients. */
export function generateUBL(
    invoice: any,
    profile: any,
    client: any,
    options: Omit<InvoiceXmlOptions, 'zeroRate'> = {},
): string {
    return buildInvoiceXml(
        invoice.extracted_data,
        { name: profile.company_name, vat: profile.vat_number, peppolId: profile.peppol_id, address: profile.address },
        { name: client.name, vat: client.vat_number, peppolId: client.peppol_id, address: client.address },
        { ...options, zeroRate: 'E' },
    );
}
