import { NextRequest, NextResponse } from 'next/server';
import { extractInvoiceData } from '@/lib/mistral';
import { createClient } from '@/utils/supabase/server';

export async function POST(request: NextRequest) {
    const supabase = await createClient();

    // 1. Authenticate User
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Check Credits
    const { data: profile } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single();

    const currentCredits = profile?.credits ?? 0;

    if (currentCredits < 1) {
        return NextResponse.json({
            error: 'Crédits insuffisants. Veuillez recharger votre compte.'
        }, { status: 402 });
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
        const data = await extractInvoiceData(base64Image);

        // 4. Deduct Credit (only if successful)
        const { error: updateError } = await supabase
            .from('profiles')
            .update({ credits: currentCredits - 1 })
            .eq('id', user.id);

        if (updateError) {
            console.error('Failed to deduct credit:', updateError);
            // We log but don't fail the user request to avoid bad UX after successful scan
        }

        return NextResponse.json(data);
    } catch (error: any) {
        console.error('Scan error:', error);
        // Expose error details for debugging (Production 500s are often Env Vars or Timeouts)
        return NextResponse.json({
            error: 'Failed to process invoice',
            details: error?.message || String(error)
        }, { status: 500 });
    }
}
