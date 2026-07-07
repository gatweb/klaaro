import { NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    try {
        const supabase = createAdminClient();
        const { count, error } = await supabase
            .from('profiles')
            .select('*', { count: 'exact', head: true })
            .eq('active_plan', 'sub_founder_monthly');

        if (error) {
            console.error('Failed to count active founder plans:', error);
            return NextResponse.json({ error: 'Database error' }, { status: 500 });
        }

        const used = count || 0;
        const total = 100;
        const remaining = Math.max(0, total - used);

        return NextResponse.json({
            total,
            used,
            remaining
        });
    } catch (err: any) {
        console.error('Founder seats endpoint error:', err);
        return NextResponse.json({ error: err.message }, { status: 500 });
    }
}
