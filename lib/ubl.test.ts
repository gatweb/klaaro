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

        // Un virement sans IBAN est refusé (BR-61) : pas de moyen de paiement
        expect(xml).not.toContain('PaymentMeans')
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

describe('Peppol rules on awkward invoices', () => {
    const invoice = (items: InvoiceData['items'], rest: Partial<InvoiceData> = {}): InvoiceData => ({
        invoice_number: '1', invoice_date: '2026-12-01', supplier_name: 'A', supplier_vat: '0999.999.922',
        supplier_address: 'Rue du Vieux Moulin 14, 7700 Mouscron',
        total_amount: 100, tax_amount: 0, currency: 'EUR', items, ...rest,
    })
    const customer = { company_name: 'B', vat_number: 'BE0999999625' }

    it('declares the gap between line total and quantity x price', () => {
        const xml = generateUBL(invoice([{ description: 'x', quantity: 2, unit_price: 50, total: 90, tax_rate: 21 }]), customer)
        expect(xml).toContain('<cbc:ChargeIndicator>false</cbc:ChargeIndicator>')
        expect(xml).toContain('<cbc:Amount currencyID="EUR">10.00</cbc:Amount>')
    })

    it('turns a negative price into a negative quantity', () => {
        const xml = generateUBL(invoice([{ description: 'remise', quantity: 1, unit_price: -10, total: -10, tax_rate: 21 }]), customer)
        expect(xml).toContain('<cbc:InvoicedQuantity unitCode="C62">-1</cbc:InvoicedQuantity>')
        expect(xml).toContain('<cbc:PriceAmount currencyID="EUR">10</cbc:PriceAmount>')
        expect(xml).not.toContain('AllowanceCharge')
    })

    it('makes the VAT total equal the sum of its rounded parts', () => {
        const xml = generateUBL(invoice([
            { description: 'a', quantity: 1, unit_price: 10.54, total: 10.54, tax_rate: 21 },
            { description: 'b', quantity: 1, unit_price: 10.54, total: 10.54, tax_rate: 6 },
        ]), customer)
        const amounts = [...xml.matchAll(/<cbc:TaxAmount[^>]*>([\d.]+)/g)].map((m) => Number(m[1]))
        expect(amounts[0]).toBeCloseTo(amounts[1] + amounts[2], 5)
    })

    it('deduces the rate when there are no lines', () => {
        const xml = generateUBL(invoice([], { total_amount: 106, tax_amount: 6 }), customer)
        expect(xml).toContain('<cbc:Percent>6</cbc:Percent>')
    })

    it('adds the country prefix, splits the address and leaves no empty element', () => {
        const xml = generateUBL(invoice([{ description: 'x', quantity: 1, unit_price: 100, total: 100 }]), { company_name: 'x@y.be' })
        expect(xml).toContain('<cbc:CompanyID>BE0999999922</cbc:CompanyID>')
        expect(xml).toContain('<cbc:CityName>Mouscron</cbc:CityName><cbc:PostalZone>7700</cbc:PostalZone>')
        expect(xml).not.toMatch(/<(\S+)[^>]*><\/\1>/)
    })

    it('keeps the scheme of a full Peppol identifier', () => {
        const xml = generateUBL(invoice([{ description: 'x', quantity: 1, unit_price: 100, total: 100 }]), { ...customer, peppol_id: '0208:0999999724' })
        expect(xml).toContain('<cbc:EndpointID schemeID="0208">0999999724</cbc:EndpointID>')
    })
})
