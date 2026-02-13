export const CREDITS_PRICING = [
    {
        id: 'pack_5',
        name: 'Pack Découverte',
        credits: 5,
        price: 499, // 4.99€
        currency: 'EUR',
    },
    {
        id: 'pack_50',
        name: 'Pack Pro',
        credits: 50,
        price: 2000, // 20.00€
        currency: 'EUR',
    },
    {
        id: 'pack_100',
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
        name: 'Abonnement Mensuel',
        price: 999, // 9.99€
        interval: 'month',
        currency: 'EUR',
    },
    {
        id: 'sub_pro_yearly',
        productId: 'prod_Tvfry2Jo4aCxIj',
        name: 'Abonnement Annuel',
        price: 8900, // 89.00€
        interval: 'year',
        currency: 'EUR',
    }
];

export function getPack(id: string) {
    return CREDITS_PRICING.find(p => p.id === id) || SUBSCRIPTION_PRICING.find(p => p.id === id);
}
