import type { InvoiceData } from './mistral'
import { buildInvoiceXml } from './peppol/invoiceXml'

interface UserProfile {
    company_name?: string;
    vat_number?: string;
    email?: string;
    address?: string;
    peppol_id?: string;
}

/** Facture reçue et scannée : le fournisseur est lu sur le document, le client est l'utilisateur. */
export function generateUBL(invoice: InvoiceData, userProfile: UserProfile): string {
    return buildInvoiceXml(
        invoice,
        { name: invoice.supplier_name, vat: invoice.supplier_vat, address: invoice.supplier_address },
        {
            name: userProfile.company_name,
            vat: userProfile.vat_number,
            peppolId: userProfile.peppol_id,
            address: userProfile.address,
        },
    )
}
