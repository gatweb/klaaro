import { InvoiceData } from '@/lib/mistral';

export type ValidationResult = {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
};

export type ValidationError = {
  field: string;          // ex: "items[0].total"
  code: string;           // ex: "AMOUNT_MISMATCH"
  message_fr: string;
  message_nl: string;
  message_en: string;
  expected?: number;
  actual?: number;
};

export type ValidationWarning = {
  field: string;
  code: string;
  message_fr: string;
  message_nl: string;
  message_en: string;
};

const VAT_RATES_BE = [0, 6, 12, 21];

const MESSAGES: Record<string, { fr: string; nl: string; en: string }> = {
  LINE_TOTAL_MISMATCH: {
    fr: "Le total HT de cette ligne ({actual}€) ne correspond pas à quantité × prix unitaire ({expected}€)",
    nl: "Het HT-totaal van deze lijn ({actual}€) komt niet overeen met aantal × eenheidsprijs ({expected}€)",
    en: "Line HT total ({actual}€) doesn't match quantity × unit price ({expected}€)"
  },
  LINE_VAT_MISMATCH: {
    fr: "Le montant TVA de la ligne est incorrect",
    nl: "Btw-bedrag van de lijn is onjuist",
    en: "Line VAT amount is incorrect"
  },
  INVOICE_TOTAL_HT_MISMATCH: {
    fr: "Le total HT facture ({actual}€) ne correspond pas à la somme des lignes HT ({expected}€)",
    nl: "Het totaalbedrag van de factuur ({actual}€) komt niet overeen met de som van de lijnen HT ({expected}€)",
    en: "Invoice HT total ({actual}€) doesn't match the sum of lines HT ({expected}€)"
  },
  INVOICE_VAT_MISMATCH: {
    fr: "Le total TVA ({actual}€) ne correspond pas à la somme de la TVA des lignes ({expected}€)",
    nl: "Het totale btw-bedrag ({actual}€) komt niet overeen met de som van de btw op de lijnen ({expected}€)",
    en: "Total VAT ({actual}€) doesn't match the sum of line VAT amounts ({expected}€)"
  },
  INVOICE_TOTAL_TTC_MISMATCH: {
    fr: "Le total TTC ({actual}€) ne correspond pas à HT + TVA ({expected}€)",
    nl: "Het totaalbedrag incl. btw ({actual}€) komt niet overeen met HT + btw ({expected}€)",
    en: "Invoice TTC total ({actual}€) doesn't match HT + VAT ({expected}€)"
  },
  NEGATIVE_AMOUNT: {
    fr: "Un montant négatif a été détecté",
    nl: "Een negatief bedrag gedetecteerd",
    en: "A negative amount has been detected"
  },
  INVALID_VAT_RATE: {
    fr: "Taux TVA invalide pour la Belgique (attendu: 0, 6, 12, ou 21)",
    nl: "Ongeldig btw-tarief voor België (verwacht: 0, 6, 12 of 21)",
    en: "Invalid VAT rate for Belgium (expected: 0, 6, 12, or 21)"
  },
  INVALID_VAT_NUMBER: {
    fr: "Format du numéro de TVA invalide",
    nl: "Ongeldig btw-nummerformaat",
    en: "Invalid VAT number format"
  },
  INVALID_DATE: {
    fr: "La date de la facture est invalide (dans le futur ou après l'échéance)",
    nl: "De factuurdatum is ongeldig (in de toekomst of na de vervaldatum)",
    en: "Invoice date is invalid (in the future or after due date)"
  },
  MIXED_CURRENCY: {
    fr: "Plusieurs devises détectées sur la facture",
    nl: "Meerdere valuta gedetecteerd op de factuur",
    en: "Multiple currencies detected on the invoice"
  },
  MISSING_REQUIRED_FIELD: {
    fr: "Champ obligatoire manquant : {field}",
    nl: "Ontbrekend verplicht veld: {field}",
    en: "Missing required field: {field}"
  }
};

function formatMessage(code: string, lang: 'fr' | 'nl' | 'en', params: Record<string, any> = {}): string {
  let msg = MESSAGES[code]?.[lang] || code;
  Object.entries(params).forEach(([key, val]) => {
    msg = msg.replace(`{${key}}`, val);
  });
  return msg;
}

function round(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function validateInvoice(invoice: InvoiceData, isB2B: boolean = true, profile?: any, client?: any): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationWarning[] = [];

  // 1. Missing Required Fields (Root)
  const requiredRoot = {
    'supplier_name': invoice.supplier_name,
    'invoice_date': invoice.invoice_date,
    'invoice_number': invoice.invoice_number,
    'total_amount': invoice.total_amount,
    'currency': invoice.currency
  };

  Object.entries(requiredRoot).forEach(([field, value]) => {
    if (!value && value !== 0) {
      errors.push({
        field,
        code: 'MISSING_REQUIRED_FIELD',
        message_fr: formatMessage('MISSING_REQUIRED_FIELD', 'fr', { field }),
        message_nl: formatMessage('MISSING_REQUIRED_FIELD', 'nl', { field }),
        message_en: formatMessage('MISSING_REQUIRED_FIELD', 'en', { field })
      });
    }
  });

  if (!invoice.items || invoice.items.length === 0) {
    errors.push({
      field: 'items',
      code: 'MISSING_REQUIRED_FIELD',
      message_fr: formatMessage('MISSING_REQUIRED_FIELD', 'fr', { field: 'items' }),
      message_nl: formatMessage('MISSING_REQUIRED_FIELD', 'nl', { field: 'items' }),
      message_en: formatMessage('MISSING_REQUIRED_FIELD', 'en', { field: 'items' })
    });
  }

  // 2. Dates
  if (invoice.invoice_date) {
    const invDate = new Date(invoice.invoice_date);
    const today = new Date();
    today.setHours(23, 59, 59, 999); // End of today

    if (invDate > today) {
      errors.push({
        field: 'invoice_date',
        code: 'INVALID_DATE',
        message_fr: MESSAGES.INVALID_DATE.fr,
        message_nl: MESSAGES.INVALID_DATE.nl,
        message_en: MESSAGES.INVALID_DATE.en
      });
    }

    if (invoice.due_date) {
      const dueDate = new Date(invoice.due_date);
      if (dueDate < invDate) {
        errors.push({
          field: 'due_date',
          code: 'INVALID_DATE',
          message_fr: "La date d'échéance ne peut pas être antérieure à la date de facture",
          message_nl: "De vervaldatum kan niet vóór de factuurdatum liggen",
          message_en: "Due date cannot be before invoice date"
        });
      }
    }
  }

  // 3. Line-level validation
  let sumLinesHT = 0;
  let sumLinesVAT = 0;

  (invoice.items || []).forEach((item, idx) => {
    const fieldPrefix = `items[${idx}]`;

    // Required fields per line
    if (!item.description) {
      errors.push({
        field: `${fieldPrefix}.description`,
        code: 'MISSING_REQUIRED_FIELD',
        message_fr: formatMessage('MISSING_REQUIRED_FIELD', 'fr', { field: 'description' }),
        message_nl: formatMessage('MISSING_REQUIRED_FIELD', 'nl', { field: 'description' }),
        message_en: formatMessage('MISSING_REQUIRED_FIELD', 'en', { field: 'description' })
      });
    }

    // Mathematical consistency: total_ht = quantity * unit_price
    const expectedHT = round((item.quantity || 0) * (item.unit_price || 0));
    const actualHT = round(item.total || 0);

    if (Math.abs(expectedHT - actualHT) > 0.01) {
      warnings.push({
        field: `${fieldPrefix}.total`,
        code: 'LINE_TOTAL_MISMATCH',
        message_fr: formatMessage('LINE_TOTAL_MISMATCH', 'fr', { expected: expectedHT, actual: actualHT }),
        message_nl: formatMessage('LINE_TOTAL_MISMATCH', 'nl', { expected: expectedHT, actual: actualHT }),
        message_en: formatMessage('LINE_TOTAL_MISMATCH', 'en', { expected: expectedHT, actual: actualHT }),
      });
    }

    // VAT Rate
    if (item.tax_rate !== undefined && !VAT_RATES_BE.includes(item.tax_rate)) {
      warnings.push({
        field: `${fieldPrefix}.tax_rate`,
        code: 'INVALID_VAT_RATE',
        message_fr: MESSAGES.INVALID_VAT_RATE.fr,
        message_nl: MESSAGES.INVALID_VAT_RATE.nl,
        message_en: MESSAGES.INVALID_VAT_RATE.en
      });
    }

    // Accumulate
    sumLinesHT += actualHT;
    const lineVAT = round(actualHT * ((item.tax_rate || 0) / 100));
    sumLinesVAT += lineVAT;

    // Check for negative amounts
    if (actualHT < 0 || (item.unit_price || 0) < 0) {
      errors.push({
        field: `${fieldPrefix}.total`,
        code: 'NEGATIVE_AMOUNT',
        message_fr: MESSAGES.NEGATIVE_AMOUNT.fr,
        message_nl: MESSAGES.NEGATIVE_AMOUNT.nl,
        message_en: MESSAGES.NEGATIVE_AMOUNT.en
      });
    }
  });

  // 4. Invoice-level validation
  sumLinesHT = round(sumLinesHT);
  sumLinesVAT = round(sumLinesVAT);
  const expectedTTC = round(sumLinesHT + sumLinesVAT);

  // total_ht comparison (Klaaro doesn't have a root total_ht field, it calculates it.
  // Actually, wait, let's check InvoiceData again. It has total_amount and tax_amount.
  // So HT = total_amount - tax_amount.
  const actualHTRoot = round((invoice.total_amount || 0) - (invoice.tax_amount || 0));

  if (Math.abs(sumLinesHT - actualHTRoot) > 0.01) {
    warnings.push({
      field: 'total_amount',
      code: 'INVOICE_TOTAL_HT_MISMATCH',
      message_fr: formatMessage('INVOICE_TOTAL_HT_MISMATCH', 'fr', { expected: sumLinesHT, actual: actualHTRoot }),
      message_nl: formatMessage('INVOICE_TOTAL_HT_MISMATCH', 'nl', { expected: sumLinesHT, actual: actualHTRoot }),
      message_en: formatMessage('INVOICE_TOTAL_HT_MISMATCH', 'en', { expected: sumLinesHT, actual: actualHTRoot }),
    });
  }

  // total_vta comparison
  const actualVATRoot = round(invoice.tax_amount || 0);
  if (Math.abs(sumLinesVAT - actualVATRoot) > 0.01) {
    warnings.push({
      field: 'tax_amount',
      code: 'INVOICE_VAT_MISMATCH',
      message_fr: formatMessage('INVOICE_VAT_MISMATCH', 'fr', { expected: sumLinesVAT, actual: actualVATRoot }),
      message_nl: formatMessage('INVOICE_VAT_MISMATCH', 'nl', { expected: sumLinesVAT, actual: actualVATRoot }),
      message_en: formatMessage('INVOICE_VAT_MISMATCH', 'en', { expected: sumLinesVAT, actual: actualVATRoot }),
    });
  }

  // total_ttc comparison
  const actualTTCRoot = round(invoice.total_amount || 0);
  if (Math.abs(expectedTTC - actualTTCRoot) > 0.01) {
    warnings.push({
      field: 'total_amount',
      code: 'INVOICE_TOTAL_TTC_MISMATCH',
      message_fr: formatMessage('INVOICE_TOTAL_TTC_MISMATCH', 'fr', { expected: expectedTTC, actual: actualTTCRoot }),
      message_nl: formatMessage('INVOICE_TOTAL_TTC_MISMATCH', 'nl', { expected: expectedTTC, actual: actualTTCRoot }),
      message_en: formatMessage('INVOICE_TOTAL_TTC_MISMATCH', 'en', { expected: expectedTTC, actual: actualTTCRoot }),
    });
  }

  // 5. VAT Number validation (Belgium example)
  const validateVAT = (vat?: string) => {
    if (!vat) return true;
    const cleanVAT = vat.replace(/\s+/g, '').toUpperCase();
    if (cleanVAT.startsWith('BE')) {
        return /^BE[01]\d{9}$/.test(cleanVAT);
    }
    return cleanVAT.length >= 8; // Generic fallback
  };

  if (isB2B) {
    if (!invoice.supplier_vat) {
      errors.push({
        field: 'supplier_vat',
        code: 'MISSING_REQUIRED_FIELD',
        message_fr: formatMessage('MISSING_REQUIRED_FIELD', 'fr', { field: 'Numéro de TVA' }),
        message_nl: formatMessage('MISSING_REQUIRED_FIELD', 'nl', { field: 'Btw-nummer' }),
        message_en: formatMessage('MISSING_REQUIRED_FIELD', 'en', { field: 'VAT number' })
      });
    } else if (invoice.supplier_vat !== 'Exonéré' && !validateVAT(invoice.supplier_vat)) {
      warnings.push({
          field: 'supplier_vat',
          code: 'INVALID_VAT_NUMBER',
          message_fr: MESSAGES.INVALID_VAT_NUMBER.fr,
          message_nl: MESSAGES.INVALID_VAT_NUMBER.nl,
          message_en: MESSAGES.INVALID_VAT_NUMBER.en
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings
  };
}
