import { describe, it, expect } from 'vitest'
import { generateUBL } from './ubl'
import { InvoiceData } from './mistral'

describe('UBL Generation', () => {
    const mockInvoice: InvoiceData = {
        invoice_number: 'INV-2026-001',
        invoice_date: '2026-02-13',
        supplier_name: 'Tech Belgian SA',
        supplier_vat: 'BE0888777666',
        supplier_address: 'Rue de la Loi 16, 1000 Bruxelles',
        total_amount: 121.00,
        tax_amount: 21.00,
        currency: 'EUR',
        items: [
            {
                description: 'Consulting services',
                quantity: 1,
                unit_price: 100,
                total: 100,
                tax_rate: 21
            }
        ]
    }

    const mockProfile = {
        company_name: 'Client Business BV',
        vat_number: 'BE0111222333',
        address: 'Grasmarkt 1, 9000 Gent',
        email: 'test@client.be'
    }

    it('should generate a valid XML string', () => {
        const xml = generateUBL(mockInvoice, mockProfile)
        expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
        expect(xml).toContain('<Invoice')
        expect(xml).toContain('INV-2026-001')
    })

    it('should include mandatory Peppol BIS 3.0 fields', () => {
        const xml = generateUBL(mockInvoice, mockProfile)

        // BT-10 BuyerReference - Cleaned Enterprise Number
        expect(xml).toContain('<cbc:BuyerReference>0111222333</cbc:BuyerReference>')

        // BT-34/BT-49 EndpointIDs
        expect(xml).toContain('schemeID="0208">0888777666</cbc:EndpointID>')
        expect(xml).toContain('schemeID="0208">0111222333</cbc:EndpointID>')

        // PartyLegalEntity
        expect(xml).toContain('<cac:PartyLegalEntity>')
        expect(xml).toContain('<cbc:RegistrationName>Tech Belgian SA</cbc:RegistrationName>')
        expect(xml).toContain('<cbc:RegistrationName>Client Business BV</cbc:RegistrationName>')

        // BG-16 PaymentMeans
        expect(xml).toContain('<cac:PaymentMeans>')
        expect(xml).toContain('<cbc:PaymentMeansCode>30</cbc:PaymentMeansCode>')
    })

    it('should compute tax subtotals correctly', () => {
        const xml = generateUBL(mockInvoice, mockProfile)
        expect(xml).toContain('<cbc:Percent>21</cbc:Percent>')
        expect(xml).toContain('<cbc:TaxableAmount currencyID="EUR">100.00</cbc:TaxableAmount>')
        expect(xml).toContain('<cbc:TaxAmount currencyID="EUR">21.00</cbc:TaxAmount>')
    })

    it('should handle multi-rate invoices correctly', () => {
        const multiRateInvoice: InvoiceData = {
            ...mockInvoice,
            total_amount: 127.00,
            tax_amount: 27.00,
            items: [
                { description: 'Item 21%', quantity: 1, unit_price: 100, total: 100, tax_rate: 21 },
                { description: 'Item 6%', quantity: 1, unit_price: 100, total: 100, tax_rate: 6 }
            ]
        }
        const xml = generateUBL(multiRateInvoice, mockProfile)

        expect(xml).toContain('<cbc:Percent>21</cbc:Percent>')
        expect(xml).toContain('<cbc:Percent>6</cbc:Percent>')

        // Check both tax amounts are present
        expect(xml).toContain('<cbc:TaxAmount currencyID="EUR">21.00</cbc:TaxAmount>')
        expect(xml).toContain('<cbc:TaxAmount currencyID="EUR">6.00</cbc:TaxAmount>')
    })

    it('should escape XML special characters', () => {
        const unsafeInvoice: InvoiceData = {
            ...mockInvoice,
            supplier_name: 'A & B <Corp>',
        }
        const xml = generateUBL(unsafeInvoice, mockProfile)
        expect(xml).toContain('A &amp; B &lt;Corp&gt;')
    })

    it('should use peppol_id if provided', () => {
        const profileWithPeppol = {
            ...mockProfile,
            peppol_id: '0123.456.789'
        }
        const xml = generateUBL(mockInvoice, profileWithPeppol)
        expect(xml).toContain('<cbc:EndpointID schemeID="0208">0123456789</cbc:EndpointID>')
        expect(xml).toContain('<cbc:BuyerReference>0123456789</cbc:BuyerReference>')
    })
})

describe('UBL and zero-rated lines', () => {
    it('keeps a 0% line at 0% and writes the due date', () => {
        const xml = generateUBL({
            invoice_number: '1', invoice_date: '2026-12-01', due_date: '2026-12-31', supplier_name: 'A', supplier_vat: 'BE 0888.777.666',
            total_amount: 100, tax_amount: 0, currency: 'EUR',
            items: [{ description: 'x', quantity: 1, unit_price: 100, total: 100, tax_rate: 0 }],
        }, { company_name: 'B' })
        expect(xml).not.toContain('<cbc:Percent>21</cbc:Percent>')
        expect(xml).toContain('<cbc:ID>Z</cbc:ID>')
        expect(xml).toContain('<cbc:DueDate>2026-12-31</cbc:DueDate>')
        expect(xml).toContain('<cbc:CompanyID>BE0888777666</cbc:CompanyID>')
    })
})
