import { NextRequest, NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getPack } from '@/lib/constants';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const body = await request.json();
        const { packId } = body;
        const pack = getPack(packId);

        if (!pack) {
            return NextResponse.json({ error: 'Invalid pack' }, { status: 400 });
        }

        // Get the host from the request headers to handle localhost vs production correctly
        const host = request.headers.get('host');
        const protocol = host?.includes('localhost') ? 'http' : 'https';
        const baseUrl = `${protocol}://${host}`;
        // Extract locale from referer header, default to 'fr'
        const referer = request.headers.get('referer') || '';
        const localeMatch = referer.match(/\/(fr|en|nl)\//);
        const locale = localeMatch ? localeMatch[1] : 'fr';
        const successUrl = `${baseUrl}/${locale}/credits?success=true`;
        const cancelUrl = `${baseUrl}/${locale}/credits?canceled=true`;

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: pack.currency.toLowerCase(),
                        product_data: {
                            name: `Klaaro - ${pack.name}`,
                            description: `${pack.credits} crédits de scan`,
                        },
                        unit_amount: pack.price, // Amount in cents
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            success_url: successUrl,
            cancel_url: cancelUrl,
            metadata: {
                userId: user.id,
                packId: pack.id,
                credits: pack.credits.toString()
            },
        });

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error('Stripe Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
