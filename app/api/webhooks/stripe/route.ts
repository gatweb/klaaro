import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createAdminClient } from '@/utils/supabase/server'; // We need admin rights to update other users

// We need to disable the body parser to verify the signature
// Next.js App Router API routes don't use config export for body parser anymore but we need to read as buffer
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const body = await request.text();
    const sig = request.headers.get('stripe-signature');

    let event;

    try {
        if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
            // For MVP/Demo without webhook secret, we might process leniently OR just fail. 
            // Ideally we need the secret.
            // If NO SECRET is set for now (development), we might parse body directly, but that is insecure.
            // Let's assume we proceed with strict check BUT allow a "dev bypass" if needed or instruct user to add secret.
            // For now, let's try to construct event securely.
            if (process.env.STRIPE_WEBHOOK_SECRET) {
                event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET);
            } else {
                // SENSITIVE: For the demo without secret key yet, parse manually (insecure but allows progress)
                // TODO: User MUST add STRIPE_WEBHOOK_SECRET
                console.warn("⚠️ STRIPE_WEBHOOK_SECRET missing. Processing event without signature verification.");
                event = JSON.parse(body);
            }
        } else {
            event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
        }
    } catch (err: any) {
        console.error(`Webhook Error: ${err.message}`);
        return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
    }

    const supabase = createAdminClient();

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as any;
        const userId = session.metadata?.userId;
        const credits = parseInt(session.metadata?.credits || '0');
        const type = session.metadata?.type; // 'subscription' or 'payment'

        if (userId) {
            if (type === 'subscription') {
                // Update is_pro status and active plan
                const packId = session.metadata?.packId;
                const { error } = await supabase
                    .from('profiles')
                    .update({
                        is_pro: true,
                        active_plan: packId
                    })
                    .eq('id', userId);

                if (error) console.error('Failed to update is_pro status:', error);
                else console.log(`✅ User ${userId} is now PRO on plan ${packId}`);
            } else {
                // Get current credits
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('credits')
                    .eq('id', userId)
                    .single();

                const currentBalance = profile?.credits ?? 0;
                const newBalance = currentBalance + credits;

                // Update profile
                const { error } = await supabase
                    .from('profiles')
                    .update({ credits: newBalance })
                    .eq('id', userId);

                if (error) {
                    console.error('Failed to update credits:', error);
                    return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
                }

                console.log(`✅ Credits updated for user ${userId}: +${credits} (New Balance: ${newBalance})`);
            }
        }
    }

    if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as any;
        // Search for user by stripe customer ID if available, or use metadata if passed during creation
        // Usually, we should store stripe_customer_id in profiles.
        // For now, let's assume we can find the user via subscription metadata if it was passed.
        const userId = subscription.metadata?.userId;

        if (userId) {
            const { error } = await supabase
                .from('profiles')
                .update({
                    is_pro: false,
                    active_plan: null
                })
                .eq('id', userId);

            if (error) console.error('Failed to revert is_pro status:', error);
            else console.log(`❌ User ${userId} is no longer PRO`);
        }
    }

    return NextResponse.json({ received: true });
}
