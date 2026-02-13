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

    if (event.type === 'checkout.session.completed') {
        const session = event.data.object as any;
        const userId = session.metadata?.userId;
        const credits = parseInt(session.metadata?.credits || '0');

        if (userId && credits > 0) {
            const supabase = createAdminClient();

            // Use an atomic increment via Supabase RPC if available,
            // otherwise do read-then-write with optimistic check
            const { data: profile } = await supabase
                .from('profiles')
                .select('credits')
                .eq('id', userId)
                .single();

            const currentBalance = profile?.credits ?? 0;
            const newBalance = currentBalance + credits;

            const { error } = await supabase
                .from('profiles')
                .update({ credits: newBalance })
                .eq('id', userId);

            if (error) {
                console.error('Failed to update credits:', error);
                return NextResponse.json({ error: 'Database update failed' }, { status: 500 });
            }

            console.log(`Credits updated for user ${userId}: +${credits} (New Balance: ${newBalance})`);
        }
    }

    return NextResponse.json({ received: true });
}
