import Stripe from 'stripe';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';

// Helper to load env securely
function getStripeKey() {
    let key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        const cwd = process.cwd();
        const prodEnvPath = path.resolve(cwd, 'production.env');
        if (fs.existsSync(prodEnvPath)) {
            dotenv.config({ path: prodEnvPath });
            key = process.env.STRIPE_SECRET_KEY;
        }
    }
    return key || 'sk_test_dummy_key_for_build';
}

const stripeSecretKey = getStripeKey();

export const stripe = new Stripe(stripeSecretKey, {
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
