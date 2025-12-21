import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
    return NextResponse.json({
        version: "2.0.0",
        message: "Production Stable (Passenger Mode)",
        timestamp: new Date().toISOString(),
        env_check: {
            url_len: process.env.NEXT_PUBLIC_SUPABASE_URL?.length ?? 0,
            key_len: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.length ?? 0,
            mistral_len: process.env.MISTRAL_API_KEY?.length ?? 0,
            node_env: process.env.NODE_ENV
        }
    });
}
