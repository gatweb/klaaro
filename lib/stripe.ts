import 'server-only';
import Stripe from 'stripe';
import path from 'path';
import dotenv from 'dotenv';
import fs from 'fs';

// Helper to load env securely
function getStripeKey() {
    let key = process.env.STRIPE_SECRET_KEY;
    if (!key) {
        // Fallback for production build or missing env
        try {
            const cwd = process.cwd();
            const prodEnvPath = path.resolve(cwd, 'production.env');
            if (fs.existsSync(prodEnvPath)) {
                dotenv.config({ path: prodEnvPath });
                key = process.env.STRIPE_SECRET_KEY;
            }
        } catch (e) {
            // Ignore fs errors in edge/browser contexts (though server-only prevents this)
        }
    }
    return key || 'sk_test_dummy_key_for_build';
}

const stripeSecretKey = getStripeKey();

export const stripe = new Stripe(stripeSecretKey, {
    apiVersion: '2024-12-18.acacia' as any, // Bypass weird type mismatch forcing a future version
    typescript: true,
});
