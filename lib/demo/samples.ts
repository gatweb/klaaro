import type { InvoiceData } from '@/lib/mistral';

export const SAMPLE_IDS = ['garage', 'plombier', 'imprimeur'] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

/** Client fictif : c'est à lui que les trois factures d'exemple sont adressées. */
export const DEMO_CUSTOMER = {
    company_name: 'Votre entreprise SRL',
    vat_number: 'BE 0999.999.625',
    address: 'Grand-Place 1, 7700 Mouscron',
};

/**
 * Contenu exact des factures d'exemple. Il ne sert que si la lecture en direct est
 * indisponible, et la page l'annonce alors comme un résultat préparé.
 */
export const PREPARED_RESULTS: Record<SampleId, InvoiceData> = {
    garage: {
        supplier_name: 'Garage des Trois Tilleuls',
        supplier_address: 'Rue du Vieux Moulin 14, 7700 Mouscron',
        supplier_vat: 'BE 0999.999.922',
        supplier_phone: '056 55 01 42',
        invoice_date: '2026-12-02',
        due_date: '2027-01-01',
        invoice_number: '2026-0418',
        currency: 'EUR',
        tax_amount: 110.88,
        total_amount: 638.88,
        items: [
            { description: 'Entretien complet utilitaire', quantity: 1, unit_price: 245, total: 245, tax_rate: 21 },
            { description: 'Plaquettes de frein avant', quantity: 2, unit_price: 48.5, total: 97, tax_rate: 21 },
            { description: "Main-d'œuvre (heures)", quantity: 3, unit_price: 62, total: 186, tax_rate: 21 },
        ],
    },
    plombier: {
        supplier_name: 'Plomberie Verlinde',
        supplier_address: 'Chaussée de Lille 208, 7500 Tournai',
        supplier_vat: 'BE 0999.999.823',
        supplier_phone: '069 55 01 87',
        invoice_date: '2026-12-09',
        invoice_number: '127',
        currency: 'EUR',
        tax_amount: 54,
        total_amount: 954,
        items: [
            { description: 'Remplacement chauffe-eau', quantity: 1, unit_price: 780, total: 780, tax_rate: 6 },
            { description: 'Raccords cuivre', quantity: 6, unit_price: 12.5, total: 75, tax_rate: 6 },
            { description: 'Déplacement', quantity: 1, unit_price: 45, total: 45, tax_rate: 6 },
        ],
    },
    // Le total imprimé (582,40) est faux : les lignes donnent 532,40.
    imprimeur: {
        supplier_name: 'Drukkerij De Linde BV',
        supplier_address: 'Kortrijksesteenweg 88, 9000 Gent',
        supplier_vat: 'BE 0999.999.724',
        supplier_phone: '09 555 01 63',
        invoice_date: '2026-12-15',
        due_date: '2027-01-14',
        invoice_number: '26/1093',
        currency: 'EUR',
        tax_amount: 92.4,
        total_amount: 582.4,
        items: [
            { description: 'Flyers A5, 5000 st.', quantity: 1, unit_price: 310, total: 310, tax_rate: 21 },
            { description: 'Visitekaartjes, 500 st.', quantity: 2, unit_price: 65, total: 130, tax_rate: 21 },
        ],
    },
};
