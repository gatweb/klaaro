import { InvoiceData } from '../../mistral';

interface UBLOptions {
    exemptionReason?: string;
    isIntraCommunity?: boolean;
}

/**
 * Generates a Peppol BIS Billing 3.0 compliant UBL 2.1 XML string.
 */
export function generateUBL(
    invoice: any, 
    profile: any, 
    client: any,
    options: UBLOptions = {}
): string {
    const data = invoice.extracted_data as InvoiceData;
    const issueDate = data.invoice_date || new Date().toISOString().split('T')[0];
    const currency = data.currency || 'EUR';
    const invoiceID = data.invoice_number || `INV-${Date.now()}`;

    // Helper to escape XML
    const e = (str: string | undefined | null) => {
        if (!str) return '';
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    };

    // Calculate totals and group by VAT rate
    const items = data.items || [];
    const vatGroups: Record<number, { base: number; vat: number }> = {};
    
    let totalTaxExclusiveAmount = 0;
    
    items.forEach(item => {
        const rate = item.tax_rate || 21;
        const total = (item.quantity || 1) * (item.unit_price || 0);
        totalTaxExclusiveAmount += total;
        
        if (!vatGroups[rate]) vatGroups[rate] = { base: 0, vat: 0 };
        vatGroups[rate].base += total;
        vatGroups[rate].vat += total * (rate / 100);
    });

    const totalTaxAmount = Object.values(vatGroups).reduce((acc, g) => acc + g.vat, 0);
    const totalTaxInclusiveAmount = totalTaxExclusiveAmount + totalTaxAmount;

    // Supplier & Customer IDs
    const supplierVAT = (profile.vat_number || '').replace(/[^0-9A-Z]/g, '');
    const supplierKBO = supplierVAT.startsWith('BE') ? supplierVAT.substring(2) : supplierVAT;
    
    const customerVAT = (client.vat_number || '').replace(/[^0-9A-Z]/g, '');
    const customerKBO = customerVAT.startsWith('BE') ? customerVAT.substring(2) : customerVAT;

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
         xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
         xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
    <cbc:CustomizationID>urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>
    <cbc:ProfileID>urn:fdc:peppol.eu:2017:poacc:billing:01:1.0</cbc:ProfileID>
    <cbc:ID>${e(invoiceID)}</cbc:ID>
    <cbc:IssueDate>${issueDate}</cbc:IssueDate>
    <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
    <cbc:DocumentCurrencyCode>${currency}</cbc:DocumentCurrencyCode>
    
    <cac:AccountingSupplierParty>
        <cac:Party>
            <cbc:EndpointID schemeID="0208">${e(supplierKBO)}</cbc:EndpointID>
            <cac:PartyName>
                <cbc:Name>${e(profile.company_name)}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                <cbc:StreetName>${e(profile.address?.split('\n')[0])}</cbc:StreetName>
                <cbc:CityName>${e(profile.address?.split('\n').pop()?.split(' ').pop())}</cbc:CityName>
                <cbc:PostalZone>${e(profile.address?.match(/\d{4}/)?.[0])}</cbc:PostalZone>
                <cac:Country>
                    <cbc:IdentificationCode>BE</cbc:IdentificationCode>
                </cac:Country>
            </cac:PostalAddress>
            <cac:PartyTaxScheme>
                <cbc:CompanyID>${e(profile.vat_number)}</cbc:CompanyID>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:PartyTaxScheme>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${e(profile.company_name)}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingSupplierParty>

    <cac:AccountingCustomerParty>
        <cac:Party>
            <cbc:EndpointID schemeID="0208">${e(customerKBO)}</cbc:EndpointID>
            <cac:PartyName>
                <cbc:Name>${e(client.name)}</cbc:Name>
            </cac:PartyName>
            <cac:PostalAddress>
                <cbc:StreetName>${e(client.address?.split('\n')[0])}</cbc:StreetName>
                <cac:Country>
                    <cbc:IdentificationCode>BE</cbc:IdentificationCode>
                </cac:Country>
            </cac:PostalAddress>
            <cac:PartyTaxScheme>
                <cbc:CompanyID>${e(client.vat_number)}</cbc:CompanyID>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:PartyTaxScheme>
            <cac:PartyLegalEntity>
                <cbc:RegistrationName>${e(client.name)}</cbc:RegistrationName>
            </cac:PartyLegalEntity>
        </cac:Party>
    </cac:AccountingCustomerParty>

    <cac:TaxTotal>
        <cbc:TaxAmount currencyID="${currency}">${totalTaxAmount.toFixed(2)}</cbc:TaxAmount>
        ${Object.entries(vatGroups).map(([rate, vals]) => `
        <cac:TaxSubtotal>
            <cbc:TaxableAmount currencyID="${currency}">${vals.base.toFixed(2)}</cbc:TaxableAmount>
            <cbc:TaxAmount currencyID="${currency}">${vals.vat.toFixed(2)}</cbc:TaxAmount>
            <cac:TaxCategory>
                <cbc:ID>${options.isIntraCommunity ? 'K' : (rate === '0' ? 'E' : 'S')}</cbc:ID>
                <cbc:Percent>${rate}</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:TaxCategory>
        </cac:TaxSubtotal>`).join('')}
    </cac:TaxTotal>

    <cac:LegalMonetaryTotal>
        <cbc:LineExtensionAmount currencyID="${currency}">${totalTaxExclusiveAmount.toFixed(2)}</cbc:LineExtensionAmount>
        <cbc:TaxExclusiveAmount currencyID="${currency}">${totalTaxExclusiveAmount.toFixed(2)}</cbc:TaxExclusiveAmount>
        <cbc:TaxInclusiveAmount currencyID="${currency}">${totalTaxInclusiveAmount.toFixed(2)}</cbc:TaxInclusiveAmount>
        <cbc:PayableAmount currencyID="${currency}">${totalTaxInclusiveAmount.toFixed(2)}</cbc:PayableAmount>
    </cac:LegalMonetaryTotal>

    ${items.map((item, index) => `
    <cac:InvoiceLine>
        <cbc:ID>${index + 1}</cbc:ID>
        <cbc:InvoicedQuantity unitCode="HUR">${item.quantity || 1}</cbc:InvoicedQuantity>
        <cbc:LineExtensionAmount currencyID="${currency}">${((item.quantity || 1) * (item.unit_price || 0)).toFixed(2)}</cbc:LineExtensionAmount>
        <cac:Item>
            <cbc:Name>${e(item.description)}</cbc:Name>
            <cac:ClassifiedTaxCategory>
                <cbc:ID>${options.isIntraCommunity ? 'K' : (item.tax_rate === 0 ? 'E' : 'S')}</cbc:ID>
                <cbc:Percent>${item.tax_rate !== undefined ? item.tax_rate : 21}</cbc:Percent>
                <cac:TaxScheme>
                    <cbc:ID>VAT</cbc:ID>
                </cac:TaxScheme>
            </cac:ClassifiedTaxCategory>
        </cac:Item>
        <cac:Price>
            <cbc:PriceAmount currencyID="${currency}">${(item.unit_price || 0).toFixed(2)}</cbc:PriceAmount>
        </cac:Price>
    </cac:InvoiceLine>`).join('')}
</Invoice>`;

    return xml;
}
