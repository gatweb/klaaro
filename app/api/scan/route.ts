import { NextRequest, NextResponse } from 'next/server';
import { extractInvoiceData } from '@/lib/mistral';
import { createClient } from '@/utils/supabase/server';
import { getStartOfCurrentMonth, isScanAllowed } from '@/lib/peppol/subscription';

// Simple in-memory rate limiting (Note: in serverless, this is per-instance)
const rateLimitMap = new Map<string, { count: number, lastReset: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minute
const MAX_REQUESTS = 10; // 10 scans per minute 

export async function POST(request: NextRequest) {
    const supabase = await createClient();

    // 1. Authenticate User
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 1b. Rate Limiting based on User ID
    const now = Date.now();
    const userLimit = rateLimitMap.get(user.id) || { count: 0, lastReset: now };

    if (now - userLimit.lastReset > RATE_LIMIT_WINDOW) {
        userLimit.count = 0;
        userLimit.lastReset = now;
    }

    if (userLimit.count >= MAX_REQUESTS) {
        return NextResponse.json({
            error: 'too_many_requests'
        }, { status: 429 });
    }

    userLimit.count++;
    rateLimitMap.set(user.id, userLimit);

    // 2. Check Credits & Subscription
    const { data: profile } = await supabase
        .from('profiles')
        .select('credits, is_pro')
        .eq('id', user.id)
        .single();

    const isPro = profile?.is_pro ?? false;

    // Check scan limit for free users on Android
    const userAgent = request.headers.get('user-agent') || '';
    const isAndroid = /Android/i.test(userAgent);

    if (!isPro && isAndroid) {
        const { count } = await supabase
            .from('invoices')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id);

        if ((count || 0) >= 9) {
            return NextResponse.json({
                error: 'limit_reached',
                message: 'Vous avez atteint votre limite. Rendez-vous sur https://klaaro.be pour passer en illimité.'
            }, { status: 403 });
        }
    }

    if (!isPro) {
        const startOfMonth = getStartOfCurrentMonth();

        const { count, error: countError } = await supabase
            .from('peppol_logs')
            .select('*', { count: 'exact', head: true })
            .eq('user_id', user.id)
            .eq('event_type', 'ocr_scan')
            .gte('created_at', startOfMonth.toISOString());

        if (countError) {
            console.error('Failed to count scans this month:', countError);
            return NextResponse.json({ error: 'scan_failed' }, { status: 500 });
        }

        const scansDone = count ?? 0;
        if (!isScanAllowed(isPro, scansDone)) {
            return NextResponse.json({
                error: 'insufficient_credits'
            }, { status: 402 });
        }
    }

    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
        }

        // Convert file to base64
        const buffer = await file.arrayBuffer();
        const base64Default = Buffer.from(buffer).toString('base64');
        const base64Image = `data:${file.type};base64,${base64Default}`;

        // 3. Call Mistral (Costly operation)
        const extraction = await extractInvoiceData(base64Image);
        const data = extraction.data;

        // Log scan usage and cost to peppol_logs table
        if (extraction.usage) {
            let cost = 0;
            const pages = extraction.usage.ocrPages || 1;
            if (extraction.usage.method === 'annotations') {
                cost = pages * 0.005;
            } else if (extraction.usage.method === '2step') {
                const inputTokens = extraction.usage.inputTokens || 0;
                const outputTokens = extraction.usage.outputTokens || 0;
                cost = (pages * 0.004) + (inputTokens * 0.000002) + (outputTokens * 0.000006);
            } else {
                // legacy
                const inputTokens = extraction.usage.inputTokens || 0;
                const outputTokens = extraction.usage.outputTokens || 0;
                cost = (pages * 0.001) + (inputTokens * 0.000002) + (outputTokens * 0.000006);
            }

            const { error: logError } = await supabase.from('peppol_logs').insert({
                user_id: user.id,
                event_type: 'ocr_scan',
                payload: {
                    model: extraction.usage.model,
                    method: extraction.usage.method,
                    pagesProcessed: pages,
                    inputTokens: extraction.usage.inputTokens || null,
                    outputTokens: extraction.usage.outputTokens || null,
                    estimatedCostUsd: parseFloat(cost.toFixed(6))
                }
            });
            if (logError) {
                console.error('Failed to log scan cost:', logError);
            }
        }



        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Scan error:', error);

        const isProd = process.env.NODE_ENV === 'production';
        return NextResponse.json({
            error: 'scan_failed',
            // S5: Only expose details in non-production environments
            details: isProd ? 'Internal server error' : (error?.message || String(error))
        }, { status: 500 });
    }
}
