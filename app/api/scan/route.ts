import { NextRequest, NextResponse } from 'next/server';
import { extractInvoiceData } from '@/lib/mistral';

export async function POST(request: NextRequest) {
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

        // Call Mistral
        const data = await extractInvoiceData(base64Image);

        return NextResponse.json(data);
    } catch (error) {
        console.error('Scan error:', error);
        return NextResponse.json({ error: 'Failed to process invoice' }, { status: 500 });
    }
}
