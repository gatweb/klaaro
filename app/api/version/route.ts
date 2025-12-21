import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        version: "1.3.2-probe",
        message: "Env Check Mode",
        env_check: {
            has_mistral_key: !!process.env.MISTRAL_API_KEY,
            key_length: process.env.MISTRAL_API_KEY?.length || 0,
            cwd: process.cwd(),
            node_env: process.env.NODE_ENV
        },
        timestamp: new Date().toISOString()
    });
}
