export const CREDITS_PRICING: any[] = [];

export const SUBSCRIPTION_PRICING = [
    {
        id: 'sub_pro_monthly',
        productId: 'klaaro_pro_monthly',
        nameKey: 'pro_monthly',
        name: 'Klaaro Pro Mensuel',
        price: 999, // 9.99€
        interval: 'month',
        currency: 'EUR',
    },
    {
        id: 'sub_pro_yearly',
        productId: 'klaaro_pro_annual',
        nameKey: 'pro_yearly',
        name: 'Klaaro Pro Annuel',
        price: 8900, // 89.00€
        interval: 'year',
        currency: 'EUR',
    },
    {
        id: 'sub_founder_monthly',
        productId: 'klaaro_founder_monthly',
        nameKey: 'founder_monthly',
        name: 'Klaaro Fondateur Mensuel',
        price: 799, // 7.99€
        interval: 'month',
        currency: 'EUR',
    }
];

export function getPack(id: string) {
    return SUBSCRIPTION_PRICING.find(p => p.id === id);
}
