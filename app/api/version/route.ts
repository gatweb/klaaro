import { NextResponse } from 'next/server';

export async function GET() {
    return NextResponse.json({
        version: "1.2.0",
        message: "Alive and running via API",
        timestamp: new Date().toISOString()
    });
}
