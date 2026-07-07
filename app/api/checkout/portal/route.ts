import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        // Find or create customer in Stripe by email
        let customerId: string | null = null;
        const customers = await stripe.customers.list({
            email: user.email || undefined,
            limit: 10
        });

        // Scan the customers list to find one with active/trialing subscriptions
        for (const customer of customers.data) {
            const subscriptions = await stripe.subscriptions.list({
                customer: customer.id,
                status: 'all', // Fetch all statuses to see if they have any subscriptions
                limit: 5
            });
            
            // If they have any subscriptions (even trialing/active/past_due/canceled), prioritize this customer account
            if (subscriptions.data.length > 0) {
                customerId = customer.id;
                break;
            }
        }

        // Fallback to the first customer with this email if none found with subscriptions
        if (!customerId && customers.data.length > 0) {
            customerId = customers.data[0].id;
        }

        // Create new customer if absolutely none found
        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email || undefined,
                metadata: {
                    userId: user.id
                }
            });
            customerId = customer.id;
        }

        // Get referer to handle base URL
        const host = request.headers.get('host');
        const protocol = host?.includes('localhost') ? 'http' : 'https';
        const baseUrl = `${protocol}://${host}`;
        const referer = request.headers.get('referer') || '';
        const localeMatch = referer.match(/\/(fr|en|nl)\//);
        const locale = localeMatch ? localeMatch[1] : 'fr';

        const returnUrl = `${baseUrl}/${locale}/subscription`;

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: returnUrl
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error('Stripe Portal Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
