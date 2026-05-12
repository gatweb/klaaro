export const CREDITS_PRICING = [
    {
        id: 'pack_5',
        nameKey: 'discovery',
        name: 'Pack Découverte',
        credits: 10,
        price: 500, // 5.00€
        currency: 'EUR',
    },
    {
        id: 'pack_50',
        nameKey: 'pro',
        name: 'Pack Pro',
        credits: 50,
        price: 2000, // 20.00€
        currency: 'EUR',
    },
    {
        id: 'pack_100',
        nameKey: 'business',
        name: 'Pack Business',
        credits: 100,
        price: 3500, // 35.00€
        currency: 'EUR',
    }
];

export const SUBSCRIPTION_PRICING = [
    {
        id: 'sub_pro_monthly',
        productId: 'prod_TvfmNG2o8oRoU6',
        nameKey: 'monthly',
        name: 'Abonnement Mensuel',
        price: 999, // 9.99€
        interval: 'month',
        currency: 'EUR',
    },
    {
        id: 'sub_pro_yearly',
        productId: 'prod_Tvfry2Jo4aCxIj',
        nameKey: 'yearly',
        name: 'Abonnement Annuel',
        price: 8900, // 89.00€
        interval: 'year',
        currency: 'EUR',
    }
];

export function getPack(id: string) {
    return [...CREDITS_PRICING, ...SUBSCRIPTION_PRICING].find(p => p.id === id);
}
