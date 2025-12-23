import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2024-12-18.acacia' as any, // Bypass weird type mismatch forcing a future version
    typescript: true,
});

export const CREDITS_PRICING = [
    {
        id: 'pack_10',
        name: 'Pack Découverte',
        credits: 10,
        price: 500, // 5.00€
        currency: 'EUR',
    },
    {
        id: 'pack_50',
        name: 'Pack Pro',
        credits: 50,
        price: 2000, // 20.00€ (Reduced unit price)
        currency: 'EUR',
    },
    {
        id: 'pack_100',
        name: 'Pack Business',
        credits: 100,
        price: 3500, // 35.00€ (Best value)
        currency: 'EUR',
    }
];

export function getPack(id: string) {
    return CREDITS_PRICING.find(p => p.id === id);
}
