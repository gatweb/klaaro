import { InvoiceData } from '@/lib/mistral';

export type AutoFixType = 'LINE_TOTAL_RECOMPUTED' | 'INVOICE_TOTAL_HT_RECOMPUTED' | 'INVOICE_TAX_RECOMPUTED';

export interface AutoFix {
  type: AutoFixType;
  field: string;
  oldValue: number;
  newValue: number;
}

function round(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function autoFixInvoiceData(originalData: InvoiceData): { 
  data: InvoiceData, 
  fixes: AutoFix[] 
} {
  const data = JSON.parse(JSON.stringify(originalData)) as InvoiceData;
  const fixes: AutoFix[] = [];
  
  if (!data.items) return { data, fixes };
  
  let totalHT = 0;
  let totalTVA = 0;

  for (let idx = 0; idx < data.items.length; idx++) {
    const line = data.items[idx];
    const qty = line.quantity || 0;
    const price = line.unit_price || 0;
    const computed = round(qty * price);
    
    if (Math.abs(computed - (line.total || 0)) > 0.01) {
      fixes.push({
        type: 'LINE_TOTAL_RECOMPUTED',
        field: `items[${idx}].total`,
        oldValue: line.total || 0,
        newValue: computed,
      });
      line.total = computed;
    }
    
    totalHT += line.total;
    const rate = line.tax_rate || 0;
    totalTVA += round(line.total * (rate / 100));
  }
  
  totalHT = round(totalHT);
  totalTVA = round(totalTVA);
  
  const currentTotalHT = round((data.total_amount || 0) - (data.tax_amount || 0));
  if (Math.abs(totalHT - currentTotalHT) > 0.01) {
    fixes.push({
      type: 'INVOICE_TOTAL_HT_RECOMPUTED',
      field: 'total_amount',
      oldValue: currentTotalHT,
      newValue: totalHT,
    });
  }

  if (Math.abs(totalTVA - (data.tax_amount || 0)) > 0.01) {
    fixes.push({
      type: 'INVOICE_TAX_RECOMPUTED',
      field: 'tax_amount',
      oldValue: data.tax_amount || 0,
      newValue: totalTVA,
    });
    data.tax_amount = totalTVA;
  }

  data.total_amount = round(totalHT + data.tax_amount);
  
  return { data, fixes };
}
