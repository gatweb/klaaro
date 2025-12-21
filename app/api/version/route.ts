import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        version: "1.3.0-final",
        message: "Alive and running (Auto-Build Enabled)",
        timestamp: new Date().toISOString()
    });
}
