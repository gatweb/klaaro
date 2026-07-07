export const CREDITS_PRICING: any[] = [];

export const SUBSCRIPTION_PRICING = [
    {
        id: 'sub_pro_monthly',
        priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_MONTHLY || 'price_1TqT6XBWuRR4lJksTxIvwu1a',
        nameKey: 'pro_monthly',
        name: 'Klaaro Pro Mensuel',
        price: 999, // 9.99€
        interval: 'month',
        currency: 'EUR',
    },
    {
        id: 'sub_pro_yearly',
        priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL || 'price_1TqT99BWuRR4lJksUBuYshga',
        nameKey: 'pro_yearly',
        name: 'Klaaro Pro Annuel',
        price: 8900, // 89.00€
        interval: 'year',
        currency: 'EUR',
    },
    {
        id: 'sub_founder_monthly',
        priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_FOUNDER_MONTHLY || 'price_1TqTBoBWuRR4lJks2tfWBb2Y',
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
