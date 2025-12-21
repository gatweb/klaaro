import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        version: "1.3.3",
        message: "Production Stable (Passenger Mode)",
        timestamp: new Date().toISOString()
    });
}
