import type { InvoiceData } from '@/lib/mistral';

export interface Party {
    name?: string | null;
    vat?: string | null;
    /** Identifiant Peppol s'il diffère du numéro d'entreprise (« 0208:0123456789 » ou chiffres seuls). */
    peppolId?: string | null;
    address?: string | null;
}

export interface InvoiceXmlOptions {
    exemptionReason?: string;
    isIntraCommunity?: boolean;
    /** Catégorie des lignes à 0 % : Z (taux zéro) ou E (exonéré, avec motif). */
    zeroRate?: 'Z' | 'E';
}

type Tag = [name: string, value: unknown, attributes?: string];

/** Schémas d'adresse électronique Peppol fondés sur le numéro de TVA, par pays. */
const VAT_SCHEMES: Record<string, string> = { FR: '9957', NL: '9944', DE: '9930', LU: '9938' };

const escapeXml = (value: unknown) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

const round = (value: number) => Math.round((value + Math.sign(value) * 1e-9) * 100) / 100;

/** Balise omise quand elle serait vide : Peppol refuse les éléments vides (R008). */
const tag = (...[name, value, attributes]: Tag) => {
    const text = escapeXml(value).trim();
    return text ? `<${name}${attributes ? ` ${attributes}` : ''}>${text}</${name}>` : '';
};
const group = (name: string, ...children: string[]) => {
    const content = children.filter(Boolean).join('');
    return content ? `<${name}>${content}</${name}>` : '';
};

/** Numéro de TVA avec son préfixe de pays ; vide si ce n'en est pas un (« Exonéré »). */
function normalizeVat(value?: string | null): string {
    const vat = (value || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    if (!/\d{8,}/.test(vat)) return '';
    const belgian = vat.match(/^(?:BE)?(\d{9,10})$/);
    return belgian ? `BE${belgian[1].padStart(10, '0')}` : vat;
}

function endpoint(party: Party, vat: string): string {
    const [, scheme, id] = (party.peppolId || '').trim().match(/^(?:(\d{4}):)?(.+)$/) || [];
    if (scheme && scheme !== '0208') return tag('cbc:EndpointID', id, `schemeID="${scheme}"`);
    const digits = (id || '').replace(/\D/g, '') || (vat.startsWith('BE') ? vat.slice(2) : '');
    if (digits) return tag('cbc:EndpointID', digits, 'schemeID="0208"');
    const foreign = VAT_SCHEMES[vat.slice(0, 2)];
    return foreign ? tag('cbc:EndpointID', vat, `schemeID="${foreign}"`) : '';
}

const countryOf = (vat: string) => (/^[A-Z]{2}/.test(vat) ? vat.slice(0, 2) : 'BE');

/** « Rue X 14, 7700 Mouscron » donne la rue, la commune et le code postal. */
function address(value: string | null | undefined, vat: string): string {
    const text = (value || '').replace(/\s*\n\s*/g, ', ').trim();
    const parts = text.match(/^(.*?),?\s+(?:[A-Z]{1,2}-)?(\d{4,5})\s+([^\d,]+)/);
    return group(
        'cac:PostalAddress',
        tag('cbc:StreetName', parts ? parts[1] : text),
        tag('cbc:CityName', parts?.[3]),
        tag('cbc:PostalZone', parts?.[2]),
        group('cac:Country', tag('cbc:IdentificationCode', countryOf(vat))),
    );
}

const vatScheme = group('cac:TaxScheme', tag('cbc:ID', 'VAT'));

function party(role: string, data: Party, fallbackName: string): string {
    const vat = normalizeVat(data.vat);
    const name = data.name || fallbackName;
    return group(
        role,
        group(
            'cac:Party',
            endpoint(data, vat),
            group('cac:PartyName', tag('cbc:Name', name)),
            address(data.address, vat),
            vat ? group('cac:PartyTaxScheme', tag('cbc:CompanyID', vat), vatScheme) : '',
            group('cac:PartyLegalEntity', tag('cbc:RegistrationName', name)),
        ),
    );
}

/** Une facture sans lignes détaillées devient une ligne unique, au taux déduit des totaux. */
function linesOf(data: InvoiceData): NonNullable<InvoiceData['items']> {
    if (data.items?.length) return data.items;
    const tax = data.tax_amount || 0;
    const base = round((data.total_amount || 0) - tax);
    const exact = base ? (tax / base) * 100 : 0;
    const rate = [0, 6, 12, 21].find((r) => Math.abs(round((base * r) / 100) - tax) <= 0.02) ?? round(exact);
    return [{ description: 'Services / Marchandises (Import)', quantity: 1, unit_price: base, total: base, tax_rate: rate }];
}

/**
 * Facture UBL 2.1 au format Peppol BIS Billing 3.0.
 * L'ordre des éléments est imposé par le schéma UBL.
 */
export function buildInvoiceXml(
    data: InvoiceData,
    supplier: Party,
    customer: Party,
    options: InvoiceXmlOptions = {},
): string {
    const currency = data.currency || 'EUR';
    const money = (name: string, value: number) => tag(name, value.toFixed(2), `currencyID="${escapeXml(currency)}"`);
    const invoiceId = data.invoice_number || `INV-${Date.now()}`;
    const issueDate = data.invoice_date || new Date().toISOString().split('T')[0];
    const intra = Boolean(options.isIntraCommunity);

    const category = (rate: number) => (intra ? 'K' : rate === 0 ? options.zeroRate || 'Z' : 'S');
    const reason = (id: string) =>
        id === 'K'
            ? tag('cbc:TaxExemptionReasonCode', 'VATEX-EU-IC') + tag('cbc:TaxExemptionReason', 'Livraison intracommunautaire')
            : id === 'E'
                ? tag('cbc:TaxExemptionReason', options.exemptionReason || 'Exonéré de TVA')
                : '';

    const lines = linesOf(data).map((item) => {
        const rate = intra ? 0 : item.tax_rate ?? 21;
        // Peppol interdit un prix négatif : une remise devient une quantité négative.
        const sign = (item.unit_price || 0) < 0 ? -1 : 1;
        const quantity = (item.quantity || 1) * sign;
        const price = Number((Math.abs(item.unit_price || 0)).toFixed(6));
        const total = round(item.total ?? quantity * price);
        // Le net de la ligne doit égaler quantité × prix : l'écart est déclaré
        // comme remise ou supplément au lieu d'être passé sous silence.
        const gap = round(total - round(quantity * price));
        return { item, rate, quantity, price, total, gap };
    });

    const rates = [...new Set(lines.map((line) => line.rate))].map((rate) => {
        const base = round(lines.filter((line) => line.rate === rate).reduce((sum, line) => sum + line.total, 0));
        return { rate, base, tax: round((base * rate) / 100) };
    });
    const net = round(rates.reduce((sum, r) => sum + r.base, 0));
    const tax = round(rates.reduce((sum, r) => sum + r.tax, 0));
    const gross = round(net + tax);

    const customerVat = normalizeVat(customer.vat);
    const reference = customer.peppolId?.replace(/^\d{4}:/, '').replace(/\D/g, '') || customerVat.replace(/^BE/, '') || invoiceId;

    const body = [
        tag('cbc:CustomizationID', 'urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0'),
        tag('cbc:ProfileID', 'urn:fdc:peppol.eu:2017:poacc:billing:01:1.0'),
        tag('cbc:ID', invoiceId),
        tag('cbc:IssueDate', issueDate),
        tag('cbc:DueDate', data.due_date),
        tag('cbc:InvoiceTypeCode', '380'),
        tag('cbc:DocumentCurrencyCode', currency),
        tag('cbc:BuyerReference', reference),
        party('cac:AccountingSupplierParty', supplier, 'Fournisseur Inconnu'),
        party('cac:AccountingCustomerParty', customer, 'Client Inconnu'),
        intra
            ? group(
                'cac:Delivery',
                tag('cbc:ActualDeliveryDate', issueDate),
                group('cac:DeliveryLocation', group('cac:Address', group('cac:Country', tag('cbc:IdentificationCode', countryOf(customerVat))))),
            )
            : '',
        // Pas de PaymentMeans : un virement (code 30) exige un IBAN (BR-61),
        // que la lecture de la facture ne fournit pas.
        group(
            'cac:TaxTotal',
            money('cbc:TaxAmount', tax),
            ...rates.map((r) => {
                const id = category(r.rate);
                return group(
                    'cac:TaxSubtotal',
                    money('cbc:TaxableAmount', r.base),
                    money('cbc:TaxAmount', r.tax),
                    group('cac:TaxCategory', tag('cbc:ID', id), tag('cbc:Percent', r.rate), reason(id), vatScheme),
                );
            }),
        ),
        group(
            'cac:LegalMonetaryTotal',
            money('cbc:LineExtensionAmount', net),
            money('cbc:TaxExclusiveAmount', net),
            money('cbc:TaxInclusiveAmount', gross),
            money('cbc:PayableAmount', gross),
        ),
        ...lines.map((line, index) =>
            group(
                'cac:InvoiceLine',
                tag('cbc:ID', index + 1),
                tag('cbc:InvoicedQuantity', line.quantity, 'unitCode="C62"'),
                money('cbc:LineExtensionAmount', line.total),
                line.gap
                    ? group(
                        'cac:AllowanceCharge',
                        tag('cbc:ChargeIndicator', line.gap > 0),
                        tag('cbc:AllowanceChargeReason', line.gap > 0 ? 'Supplément' : 'Remise'),
                        money('cbc:Amount', Math.abs(line.gap)),
                    )
                    : '',
                group(
                    'cac:Item',
                    tag('cbc:Name', line.item.description || 'Article'),
                    group('cac:ClassifiedTaxCategory', tag('cbc:ID', category(line.rate)), tag('cbc:Percent', line.rate), vatScheme),
                ),
                group('cac:Price', tag('cbc:PriceAmount', line.price < 1e-6 ? 0 : line.price, `currencyID="${escapeXml(currency)}"`)),
            ),
        ),
    ];

    return `<?xml version="1.0" encoding="UTF-8"?>
<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2" xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
${body.filter(Boolean).join('\n')}
</Invoice>`;
}
