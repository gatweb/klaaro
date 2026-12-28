import { describe, expect, it } from 'vitest';
import { fitInside, preparePhoto, readScanResponse, TARGET_BYTES } from './upload';

describe('envoi de facture', () => {
    it('réduit sans déformer et n\'agrandit jamais', () => {
        expect(fitInside(4000, 3000)).toEqual({ width: 2400, height: 1800 });
        expect(fitInside(3000, 4000)).toEqual({ width: 1800, height: 2400 });
        expect(fitInside(800, 600)).toEqual({ width: 800, height: 600 });
    });

    it('laisse passer un PDF ou une petite photo tels quels', async () => {
        const pdf = new File([new Uint8Array(TARGET_BYTES + 1)], 'f.pdf', { type: 'application/pdf' });
        const small = new File(['x'], 'f.jpg', { type: 'image/jpeg' });
        expect(await preparePhoto(pdf)).toBe(pdf);
        expect(await preparePhoto(small)).toBe(small);
    });

    it('traduit une page HTML de l\'hébergeur en code d\'erreur', async () => {
        const html = '<html> <head><title>Error</title></head></html>';
        expect(await readScanResponse(new Response(html, { status: 413 }))).toEqual({ error: 'file_too_large' });
        expect(await readScanResponse(new Response(html, { status: 504 }))).toEqual({ error: 'server_unavailable' });
        expect(await readScanResponse(new Response('{"error":"demo_limit"}', { status: 429 }))).toEqual({ error: 'demo_limit' });
    });
});
