import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createAdminClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const body = await request.text();
    const sig = request.headers.get('stripe-signature');

    let event;

    try {
        if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
            console.error('Missing stripe-signature header or STRIPE_WEBHOOK_SECRET env var');
            return NextResponse.json(
                { error: 'Webhook signature verification failed: missing signature or secret' },
                { status: 400 }
            );
        }

        event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET);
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
        const packId = session.metadata?.packId;

        if (userId && type === 'subscription') {
            const { error } = await supabase
                .from('profiles')
                .update({
                    is_pro: true,
                    active_plan: packId
                })
                .eq('id', userId);

            if (error) console.error('Failed to update is_pro status:', error);
            else console.log(`✅ User ${userId} is now PRO on plan ${packId}`);
        } else if (userId && type === 'payment') {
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

    if (event.type === 'customer.subscription.updated') {
        const subscription = event.data.object as any;
        const userId = subscription.metadata?.userId;
        const packId = subscription.metadata?.packId;
        const status = subscription.status; // 'active', 'trialing', 'past_due', 'unpaid', 'canceled'

        if (userId) {
            const isPro = status === 'active' || status === 'trialing';
            const { error } = await supabase
                .from('profiles')
                .update({
                    is_pro: isPro,
                    active_plan: isPro ? packId : null
                })
                .eq('id', userId);

            if (error) console.error('Failed to update subscription status:', error);
            else console.log(`🔄 Subscription updated for user ${userId}: is_pro=${isPro}, active_plan=${isPro ? packId : null}`);
        }
    }

    if (event.type === 'customer.subscription.deleted') {
        const subscription = event.data.object as any;
        // Search for user by subscription metadata if passed during creation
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
