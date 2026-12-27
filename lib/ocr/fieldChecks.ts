import type { InvoiceData } from '../mistral';

export type CheckedField =
    | 'supplier_name'
    | 'supplier_vat'
    | 'invoice_number'
    | 'invoice_date'
    | 'due_date'
    | 'total_amount'
    | 'tax_amount';

export type FieldStatus = 'found' | 'review';
export type FieldChecks = Partial<Record<CheckedField, FieldStatus>>;

export interface OcrTextBlock {
    text: string;
    /** Confiance moyenne du bloc, entre 0 et 1. Absente si le moteur ne la donne pas. */
    confidence?: number;
}

const MIN_CONFIDENCE = 0.85;

const compact = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Tous les nombres d'un texte, en acceptant 1.234,50 / 1 234,50 / 1,234.50 / 1234.5 */
function numbersIn(text: string): number[] {
    const matches = text.match(/\d{1,3}(?:[ \u00a0\u202f.,']\d{3})+(?:[.,]\d{1,2})?(?!\d)|\d+(?:[.,]\d{1,2})?(?!\d)/g) || [];
    return matches.map(raw => {
        const decimals = raw.match(/[.,](\d{1,2})$/);
        const whole = (decimals ? raw.slice(0, -decimals[0].length) : raw).replace(/\D/g, '');
        return parseFloat(`${whole}.${decimals ? decimals[1] : '0'}`);
    });
}

const MONTHS = [
    ['janvier', 'januari', 'january'], ['fevrier', 'februari', 'february'], ['mars', 'maart', 'march'],
    ['avril', 'april'], ['mai', 'mei', 'may'], ['juin', 'juni', 'june'], ['juillet', 'juli', 'july'],
    ['aout', 'augustus', 'august'], ['septembre', 'september'], ['octobre', 'oktober', 'october'],
    ['novembre', 'november'], ['decembre', 'december'],
];

function containsDate(text: string, iso: string): boolean {
    const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return false;
    const [, year, month, day] = match;
    const d = Number(day);
    const m = Number(month);
    const yy = `(?:${year}|${year.slice(2)})`;
    const plain = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const numeric = new RegExp(`(?<!\\d)0?${d}\\s*[/.\\-]\\s*0?${m}\\s*[/.\\-]\\s*${yy}(?!\\d)`);
    const written = new RegExp(`(?<!\\d)0?${d}(?:er)?\\s+(?:${(MONTHS[m - 1] || []).join('|')})\\s+${year}`);
    return numeric.test(plain) || written.test(plain) || plain.includes(iso);
}

/**
 * Relit chaque valeur extraite dans le texte de la facture.
 * Une valeur que l'IA donne mais qui n'est pas écrite sur le document, ou qui vient
 * d'une zone mal lisible, est signalée « à vérifier » au lieu d'être acceptée en silence.
 */
export function checkFields(data: InvoiceData, blocks: OcrTextBlock[]): FieldChecks {
    const check = (matches: (text: string) => boolean): FieldStatus => {
        const hits = blocks.filter(b => matches(b.text));
        return hits.some(b => (b.confidence ?? 1) >= MIN_CONFIDENCE) ? 'found' : 'review';
    };
    const textMatch = (value: string) => (text: string) => {
        const needle = compact(value);
        return needle.length > 0 && compact(text).includes(needle);
    };
    const amountMatch = (value: number) => (text: string) =>
        numbersIn(text).some(n => Math.abs(n - value) < 0.005);

    const result: FieldChecks = {};
    if (data.supplier_name) result.supplier_name = check(textMatch(data.supplier_name));
    if (data.supplier_vat) result.supplier_vat = check(textMatch(data.supplier_vat.replace(/^BE/i, '')));
    if (data.invoice_number) result.invoice_number = check(textMatch(data.invoice_number));
    if (data.invoice_date) result.invoice_date = check(t => containsDate(t, data.invoice_date));
    if (data.due_date) result.due_date = check(t => containsDate(t, data.due_date!));
    if (typeof data.total_amount === 'number') result.total_amount = check(amountMatch(data.total_amount));
    if (typeof data.tax_amount === 'number') result.tax_amount = check(amountMatch(data.tax_amount));
    return result;
}
