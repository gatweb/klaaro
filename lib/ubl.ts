import { InvoiceData } from './mistral'

interface UserProfile {
    company_name?: string;
    vat_number?: string;
    email?: string;
    address?: string;
    peppol_id?: string;
}

// Helper to escape XML special characters
function escapeXml(unsafe: string | number | undefined | null): string {
    if (unsafe === undefined || unsafe === null) return '';
    return String(unsafe)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

// Peppol scheme 0208 : numéro d'entreprise belge, chiffres uniquement
const digitsOnly = (value: string | undefined) => (value || '').replace(/\D/g, '');
// Numéro de TVA sans espaces ni points ; vide si ce n'en est pas un (« Exonéré »)
const cleanVat = (value: string | undefined) => {
    const vat = (value || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    return /\d{8,}/.test(vat) ? vat : '';
};
// S = taux normal ou réduit, Z = taux zéro (S à 0 % est refusé par Peppol)
const taxCategory = (rate: number) => (rate === 0 ? 'Z' : 'S');

// Group items by tax rate and compute subtotals per rate
function computeTaxSubtotals(items: NonNullable<InvoiceData['items']>, currency: string): { xml: string; totalTax: number; totalHT: number } {
    const rateMap = new Map<number, { taxableAmount: number; taxAmount: number }>();

    items.forEach(item => {
        const rate = item.tax_rate ?? 21;
        const lineHT = item.total || 0;
        const lineTax = lineHT * (rate / 100);

        const existing = rateMap.get(rate) || { taxableAmount: 0, taxAmount: 0 };
        existing.taxableAmount += lineHT;
        existing.taxAmount += lineTax;
        rateMap.set(rate, existing);
    });

    let totalTax = 0;
    let totalHT = 0;
    let xml = '';

    rateMap.forEach((amounts, rate) => {
        totalTax += amounts.taxAmount;
        totalHT += amounts.taxableAmount;
        xml += `
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="${currency}">${amounts.taxableAmount.toFixed(2)}</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="${currency}">${amounts.taxAmount.toFixed(2)}</cbc:TaxAmount>
            <cac:TaxCategory>
                <cbc:ID>${taxCategory(rate)}</cbc:ID>
                <cbc:Percent>${rate}</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>`;
    });

    return { xml, totalTax, totalHT };
}

export function generateUBL(invoice: InvoiceData, userProfile: UserProfile): string {
    const invoiceId = escapeXml(invoice.invoice_number || `INV-${Date.now()}`);
    const issueDate = escapeXml(invoice.invoice_date || new Date().toISOString().split('T')[0]);
    const currency = escapeXml(invoice.currency || 'EUR');

    const supplierName = escapeXml(invoice.supplier_name || 'Fournisseur Inconnu');
    const supplierVat = cleanVat(invoice.supplier_vat);
    const supplierAddress = escapeXml(invoice.supplier_address || '');
    const customerName = escapeXml(userProfile.company_name || 'Client Inconnu');
    const customerAddress = escapeXml(userProfile.address || '');

    // Buyer Party / Peppol Logic
    const rawBuyerVAT = digitsOnly(userProfile.vat_number);
    const buyerPeppol = (userProfile.peppol_id || '').replace(/\D/g, '') || rawBuyerVAT;
    const buyerVAT = cleanVat(userProfile.vat_number);

    // Compute amounts from line items when available
    const hasItems = invoice.items && invoice.items.length > 0;
    let taxSubtotalsXml = '';
    let taxExclusiveAmount: number;
    let taxAmount: number;
    let taxInclusiveAmount: number;

    if (hasItems) {
        const subtotals = computeTaxSubtotals(invoice.items!, currency);
        taxSubtotalsXml = subtotals.xml;
        taxExclusiveAmount = subtotals.totalHT;
        taxAmount = subtotals.totalTax;
        taxInclusiveAmount = taxExclusiveAmount + taxAmount;
    } else {
        taxExclusiveAmount = (invoice.total_amount || 0) - (invoice.tax_amount || 0);
        taxAmount = invoice.tax_amount || 0;
        taxInclusiveAmount = invoice.total_amount || 0;
        taxSubtotalsXml = `
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="${currency}">${taxExclusiveAmount.toFixed(2)}</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="${currency}">${taxAmount.toFixed(2)}</cbc:TaxAmount>
            <cac:TaxCategory>
                <cbc:ID>S</cbc:ID>
                <cbc:Percent>21</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>`;
    }

    // BT-10 BuyerReference is mandatory in Peppol BIS 3.0
    const buyerReference = escapeXml(buyerPeppol || invoiceId);

    return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
    <cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
    <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
    <cbc:ID>${invoiceId}</cbc:ID>
    <cbc:IssueDate>${issueDate}</cbc:IssueDate>${invoice.due_date ? `
    <cbc:DueDate>${escapeXml(invoice.due_date)}</cbc:DueDate>` : ''}
    <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
    <cbc:DocumentCurrencyCode>${currency}</cbc:DocumentCurrencyCode>
    <cbc:BuyerReference>${buyerReference}</cbc:BuyerReference>

    <cac:AccountingSupplierParty>
        <cac:Party>
            <cbc:EndpointID schemeID="0208">${digitsOnly(supplierVat)}</cbc:EndpointID>
            <cac:PartyName>
                <cbc:Name>${supplierName}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                ${supplierAddress ? `<cbc:StreetName>${supplierAddress}</cbc:StreetName>` : ''}
                <cac:Country>
                    <cbc:IdentificationCode>BE</cbc:IdentificationCode>
                </cac:Country>
            </cac:PostalAddress>
            ${supplierVat ? `
            <cac:PartyTaxScheme>
                <cbc:CompanyID>${supplierVat}</cbc:CompanyID>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:PartyTaxScheme>` : ''}
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${supplierName}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingSupplierParty>

    <cac:AccountingCustomerParty>
        <cac:Party>
            <cbc:EndpointID schemeID="0208">${buyerPeppol}</cbc:EndpointID>
            <cac:PartyName>
                <cbc:Name>${customerName}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                ${customerAddress ? `<cbc:StreetName>${customerAddress}</cbc:StreetName>` : ''}
                <cac:Country>
                    <cbc:IdentificationCode>BE</cbc:IdentificationCode>
                </cac:Country>
            </cac:PostalAddress>
            ${buyerVAT ? `
            <cac:PartyTaxScheme>
                <cbc:CompanyID>${buyerVAT}</cbc:CompanyID>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:PartyTaxScheme>` : ''}
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${customerName}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingCustomerParty>

    <cac:PaymentMeans>
        <cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>
    </cac:PaymentMeans>

    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="${currency}">${taxAmount.toFixed(2)}</cbc:TaxAmount>${taxSubtotalsXml}
    </cac:TaxTotal>

    <cac:LegalMonetaryTotal>
        <cbc:LineExtensionAmount currencyID="${currency}">${taxExclusiveAmount.toFixed(2)}</cbc:LineExtensionAmount>
        <cbc:TaxExclusiveAmount currencyID="${currency}">${taxExclusiveAmount.toFixed(2)}</cbc:TaxExclusiveAmount>
        <cbc:TaxInclusiveAmount currencyID="${currency}">${taxInclusiveAmount.toFixed(2)}</cbc:TaxInclusiveAmount>
        <cbc:PayableAmount currencyID="${currency}">${taxInclusiveAmount.toFixed(2)}</cbc:PayableAmount>
    </cac:LegalMonetaryTotal>

    ${hasItems ? invoice.items!.map((item, index) => `
    <cac:InvoiceLine>
        <cbc:ID>${index + 1}</cbc:ID>
        <cbc:InvoicedQuantity unitCode="C62">${item.quantity}</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="${currency}">${(item.total || 0).toFixed(2)}</cbc:LineExtensionAmount>
        <cac:Item>
            <cbc:Name>${escapeXml(item.description)}</cbc:Name>
            <cac:ClassifiedTaxCategory>
                <cbc:ID>${taxCategory(item.tax_rate ?? 21)}</cbc:ID>
                <cbc:Percent>${item.tax_rate ?? 21}</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:ClassifiedTaxCategory>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="${currency}">${(item.unit_price || 0).toFixed(2)}</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>`).join('') : `
    <cac:InvoiceLine>
        <cbc:ID>1</cbc:ID>
        <cbc:InvoicedQuantity unitCode="C62">1</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="${currency}">${taxExclusiveAmount.toFixed(2)}</cbc:LineExtensionAmount>
        <cac:Item>
            <cbc:Name>Services / Marchandises (Import)</cbc:Name>
            <cac:ClassifiedTaxCategory>
                <cbc:ID>S</cbc:ID>
                <cbc:Percent>21</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:ClassifiedTaxCategory>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="${currency}">${taxExclusiveAmount.toFixed(2)}</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>`}
</Invoice>`;
}
