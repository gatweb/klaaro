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

        // Check founder seats limit if purchasing founder plan
        if (packId === 'sub_founder_monthly') {
            const { count, error: countError } = await supabase
                .from('profiles')
                .select('*', { count: 'exact', head: true })
                .eq('active_plan', 'sub_founder_monthly');

            if (countError) {
                console.error('Failed to query founder plan active seats count:', countError);
                return NextResponse.json({ error: 'Database query failed' }, { status: 500 });
            }

            const used = count || 0;
            if (used >= 100) {
                return NextResponse.json(
                    { error: 'Le plan fondateur est complet (limite de 100 places atteinte).' },
                    { status: 400 }
                );
            }
        }

        const isSubscription = packId.startsWith('sub_');
        const mode = isSubscription ? 'subscription' : 'payment';

        // Get the host from the request headers to handle localhost vs production correctly
        const host = request.headers.get('host');
        const protocol = host?.includes('localhost') ? 'http' : 'https';
        const baseUrl = `${protocol}://${host}`;
        // Extract locale from referer header, default to 'fr'
        const referer = request.headers.get('referer') || '';
        const localeMatch = referer.match(/\/(fr|en|nl)\//);
        const locale = localeMatch ? localeMatch[1] : 'fr';

        const successUrl = `${baseUrl}/${locale}/subscription?success=true&session_id={CHECKOUT_SESSION_ID}`;
        const cancelUrl = `${baseUrl}/${locale}/subscription?canceled=true`;

        const sessionOptions: any = {
            payment_method_types: ['card'],
            line_items: [
                {
                    price_data: {
                        currency: pack.currency.toLowerCase(),
                        product_data: {
                            name: `Klaaro - ${pack.name}`,
                            description: isSubscription ? 'Accès illimité aux scans d\'IA' : `${(pack as any).credits} crédits de scan`,
                        },
                        unit_amount: pack.price, // Amount in cents
                        ...(isSubscription ? {
                            recurring: {
                                interval: (pack as any).interval
                            }
                        } : {}),
                    },
                    quantity: 1,
                },
            ],
            mode: mode,
            success_url: successUrl,
            cancel_url: cancelUrl,
            metadata: {
                userId: user.id,
                packId: pack.id,
                credits: ('credits' in pack ? pack.credits : 0).toString(),
                type: mode
            },
            ...(isSubscription ? {
                subscription_data: {
                    metadata: {
                        userId: user.id,
                        packId: pack.id,
                    }
                }
            } : {})
        };

        const session = await stripe.checkout.sessions.create(sessionOptions);

        return NextResponse.json({ url: session.url });
    } catch (error: any) {
        console.error('Stripe Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
