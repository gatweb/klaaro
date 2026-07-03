import { describe, it, expect } from 'vitest';
import { validateInvoice } from './invoiceValidator';
import { InvoiceData } from '@/lib/mistral';

describe('invoiceValidator', () => {
  it('should validate a perfect invoice', () => {
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 217.80,
      tax_amount: 37.80,
      items: [
        {
          description: 'Product 1',
          quantity: 2,
          unit_price: 90,
          total: 180,
          tax_rate: 21
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.warnings).toHaveLength(0);
  });

  it('should detect total HT mismatch', () => {
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 300, // HT 300, but line is 180
      tax_amount: 0,
      items: [
        {
          description: 'Product 1',
          quantity: 2,
          unit_price: 90,
          total: 180,
          tax_rate: 0
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(true); // Warnings don't block validity
    expect(result.warnings.some(e => e.code === 'INVOICE_TOTAL_HT_MISMATCH')).toBe(true);
  });

  it('should detect line total mismatch', () => {
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 300,
      tax_amount: 0,
      items: [
        {
          description: 'Product 1',
          quantity: 2,
          unit_price: 90,
          total: 300, // 2 * 90 = 180
          tax_rate: 0
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(true); // Warnings don't block validity
    expect(result.warnings.some(e => e.code === 'LINE_TOTAL_MISMATCH')).toBe(true);
  });

  it('should detect invalid VAT rate', () => {
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 107,
      tax_amount: 7,
      items: [
        {
          description: 'Product 1',
          quantity: 1,
          unit_price: 100,
          total: 100,
          tax_rate: 7 // Invalid for BE
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(true); // Warnings don't block validity
    expect(result.warnings.some(e => e.code === 'INVALID_VAT_RATE')).toBe(true);
  });

  it('should detect future date', () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 1);
    
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: futureDate.toISOString().split('T')[0],
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 100,
      tax_amount: 0,
      items: [
        {
          description: 'Product 1',
          quantity: 1,
          unit_price: 100,
          total: 100,
          tax_rate: 0
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.code === 'INVALID_DATE')).toBe(true);
  });

  it('should handle rounding correctly (tolerance 0.01)', () => {
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 99.99,
      tax_amount: 0,
      items: [
        {
          description: 'Product 1',
          quantity: 3,
          unit_price: 33.33,
          total: 99.99, // 3 * 33.33 = 99.99
          tax_rate: 0
        }
      ]
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(true);
  });

  it('should detect missing required fields', () => {
    const invoice: any = {
      supplier_name: '',
      items: []
    };

    const result = validateInvoice(invoice);
    expect(result.valid).toBe(false);
    expect(result.errors.some(e => e.code === 'MISSING_REQUIRED_FIELD')).toBe(true);
  });
});
