import { describe, it, expect } from 'vitest';
import { autoFixInvoiceData } from './autoFix';
import { InvoiceData } from '@/lib/mistral';

describe('autoFixInvoiceData threshold', () => {
  it('should silently auto-fix small discrepancies (<= 2%)', () => {
    // total_lu = 101, somme_lignes = 100 -> divergence = 1/101 = 0.99% <= 2%
    const invoice: InvoiceData = {
      supplier_name: 'Test Supplier',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-05-10',
      invoice_number: 'INV-001',
      currency: 'EUR',
      total_amount: 101,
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

    const result = autoFixInvoiceData(invoice);
    expect(result.conflict).toBeUndefined();
    expect(result.data.total_amount).toBe(100);
    expect(result.fixes.length).toBeGreaterThan(0);
  });

  it('should flag a conflict for large discrepancies (> 2%)', () => {
    // total_lu = 248.66, somme_lignes = 135 -> divergence = 45.7% > 2%
    const invoice: InvoiceData = {
      supplier_name: 'KLARO',
      supplier_vat: 'BE0123456789',
      invoice_date: '2026-01-13',
      invoice_number: 'KL-2026-001234',
      currency: 'EUR',
      total_amount: 248.66,
      tax_amount: 0,
      items: [
        {
          description: 'Product A',
          quantity: 1,
          unit_price: 45,
          total: 45,
          tax_rate: 0
        },
        {
          description: 'Product B',
          quantity: 2,
          unit_price: 45,
          total: 90,
          tax_rate: 0
        }
      ]
    };

    const result = autoFixInvoiceData(invoice);
    expect(result.conflict).toBeDefined();
    expect(result.conflict?.totalLu).toBe(248.66);
    expect(result.conflict?.sommeLignes).toBe(135);
    expect(result.conflict?.divergencePercent).toBe(45.71);
    expect(result.data.total_amount).toBe(248.66); // untouched
    expect(result.fixes).toHaveLength(0);
  });
});
