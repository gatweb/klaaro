import { NextRequest, NextResponse } from 'next/server';
import { readFile } from 'fs/promises';
import path from 'path';
import { extractInvoiceData } from '@/lib/mistral';
import { SAMPLE_IDS, type SampleId } from '@/lib/demo/samples';
import { classifyScanError, providerErrorCode } from '@/lib/ocr/scanFailure';
import { takeDemoSlot } from '@/lib/demo/limits';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_BYTES = 8 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

/** Lecture en direct pour la démo publique. Rien n'est enregistré. */
export async function POST(request: NextRequest) {
    if (Number(request.headers.get('content-length') || 0) > MAX_BYTES + 100_000) {
        return NextResponse.json({ error: 'file_too_large' }, { status: 413 });
    }

    let buffer: Buffer;
    let type: string;
    try {
        const form = await request.formData();
        const sample = form.get('sample');
        const file = form.get('file');
        if (typeof sample === 'string') {
            if (!SAMPLE_IDS.includes(sample as SampleId)) {
                return NextResponse.json({ error: 'unknown_sample' }, { status: 400 });
            }
            buffer = await readFile(path.join(process.cwd(), 'public', 'demo', `${sample}.jpg`));
            type = 'image/jpeg';
        } else if (file instanceof File) {
            if (!TYPES.includes(file.type)) return NextResponse.json({ error: 'file_type' }, { status: 415 });
            if (file.size > MAX_BYTES) return NextResponse.json({ error: 'file_too_large' }, { status: 413 });
            buffer = Buffer.from(await file.arrayBuffer());
            type = file.type;
        } else {
            return NextResponse.json({ error: 'no_file' }, { status: 400 });
        }
    } catch (error) {
        console.error('Demo upload error:', error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'bad_request' }, { status: 400 });
    }

    const visitor = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
    if (!takeDemoSlot(visitor)) {
        return NextResponse.json({ error: 'demo_limit' }, { status: 429 });
    }

    try {
        const started = Date.now();
        const { data, checks, usage } = await extractInvoiceData(`data:${type};base64,${buffer.toString('base64')}`);
        return NextResponse.json({ data, checks, model: usage.model, durationMs: Date.now() - started });
    } catch (error) {
        const reason = classifyScanError(error);
        console.error(`Demo scan error (${reason}):`, error instanceof Error ? error.message : error);
        return NextResponse.json({ error: 'scan_failed', reason, code: providerErrorCode(error) }, { status: 502 });
    }
}
