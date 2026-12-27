import { describe, it, expect } from 'vitest';
import { generateUBL } from './ublGenerator';

describe('ublGenerator', () => {
    const mockProfile = {
        company_name: "Klaaro Dev",
        vat_number: "BE0123456789",
        address: "Rue de la Loi 1, 1000 Bruxelles"
    };

    const mockClient = {
        name: "Client Test",
        vat_number: "BE0987654321",
        address: "Boulevard Anspach 10, 1000 Bruxelles"
    };

    const mockInvoiceBase = {
        extracted_data: {
            invoice_number: "INV-2026-001",
            invoice_date: "2026-05-07",
            currency: "EUR",
            items: [
                { description: "Service A", quantity: 2, unit_price: 50, tax_rate: 21 }
            ]
        }
    };

    it('should generate standard B2B 21% VAT UBL', () => {
        const xml = generateUBL(mockInvoiceBase, mockProfile, mockClient);
        expect(xml).toContain('<cbc:CustomizationID>urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0</cbc:CustomizationID>');
        expect(xml).toContain('<cbc:Percent>21</cbc:Percent>');
        expect(xml).toContain('<cbc:ID>S</cbc:ID>');
        expect(xml).toContain('<cbc:EndpointID schemeID="0208">0123456789</cbc:EndpointID>');
    });

    it('should handle VAT exemption (Franchise Art. 56bis)', () => {
        const mockInvoice = {
            extracted_data: {
                ...mockInvoiceBase.extracted_data,
                items: [{ description: "Exempt service", quantity: 1, unit_price: 100, tax_rate: 0 }]
            }
        };
        const xml = generateUBL(mockInvoice, mockProfile, mockClient);
        expect(xml).toContain('<cbc:ID>E</cbc:ID>');
        expect(xml).toContain('<cbc:Percent>0</cbc:Percent>');
        expect(xml).not.toContain('<cbc:Percent>21</cbc:Percent>');
    });

    it('should handle Intra-community Reverse Charge', () => {
        const xml = generateUBL(mockInvoiceBase, mockProfile, mockClient, { isIntraCommunity: true });
        expect(xml).toContain('<cbc:ID>K</cbc:ID>');
        expect(xml).toContain('<cbc:Percent>0</cbc:Percent>');
        expect(xml).toContain('VATEX-EU-IC');
    });
});
