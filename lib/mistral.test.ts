// @vitest-environment node
import { createServer, type Server } from 'http';
import type { AddressInfo } from 'net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { extractInvoiceData } from './mistral';
import { PREPARED_RESULTS } from './demo/samples';

// Faux serveur Mistral : vérifie nos requêtes et le décodage des réponses par le vrai SDK.
let server: Server;
let requests: Array<{ url: string; body: any }> = [];
let failChat = false;
let chatContent: unknown;

const invoice = { ...PREPARED_RESULTS.plombier, due_date: null };

beforeAll(async () => {
    server = createServer((req, res) => {
        let raw = '';
        req.on('data', c => (raw += c));
        req.on('end', () => {
            const body = JSON.parse(raw);
            requests.push({ url: req.url!, body });
            const send = (status: number, json: unknown) => {
                res.writeHead(status, { 'content-type': 'application/json' });
                res.end(JSON.stringify(json));
            };
            if (req.url === '/v1/ocr') {
                const text = 'Plomberie Verlinde TVA BE 0999.999.823 FACTURE N° 127 Date 9/12/2026 TVA 54,00 À payer 954,00';
                return send(200, {
                    model: body.model,
                    pages: [{
                        index: 0, markdown: text, images: [], dimensions: null,
                        blocks: [{
                            type: 'text', content: text, top_left_x: 0, top_left_y: 0, bottom_right_x: 1, bottom_right_y: 1,
                            confidence_scores: { average_content_confidence_score: 0.97 },
                        }],
                    }],
                    usage_info: { pages_processed: 1 },
                    document_annotation: body.document_annotation_format ? JSON.stringify(invoice) : null,
                });
            }
            if (failChat) return send(400, { message: 'model unavailable' });
            return send(200, {
                id: '1', object: 'chat.completion', model: body.model, created: 1,
                usage: { prompt_tokens: 900, completion_tokens: 200, total_tokens: 1100 },
                choices: [{ index: 0, finish_reason: 'stop', message: { role: 'assistant', content: chatContent } }],
            });
        });
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    vi.stubEnv('MISTRAL_API_KEY', 'test');
    vi.stubEnv('MISTRAL_SERVER_URL', `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
});
afterAll(() => { vi.unstubAllEnvs(); server.close(); });
beforeEach(() => { requests = []; failChat = false; chatContent = JSON.stringify(invoice); });

describe('extractInvoiceData', () => {
    it('reads with OCR 4.1, structures with Large 4 and checks each value', async () => {
        const { data, checks, usage } = await extractInvoiceData('data:image/jpeg;base64,AAAA');
        expect(requests.map(r => r.body.model)).toEqual(['mistral-ocr-4-1', 'mistral-large-4-0']);
        expect(requests[0].body.confidence_scores_granularity).toBe('block');
        expect(requests[1].body.response_format.json_schema.schema.required).toContain('items');
        expect(data.total_amount).toBe(954);
        expect('due_date' in data).toBe(false);
        expect(checks).toEqual({
            supplier_name: 'found', supplier_vat: 'found', invoice_number: 'found',
            invoice_date: 'found', total_amount: 'found', tax_amount: 'found',
        });
        expect(usage).toMatchObject({ ocrPages: 1, inputTokens: 900, outputTokens: 200, method: '2step' });
    });

    it('reads the answer of a reasoning model, sent as thinking and text chunks', async () => {
        chatContent = [
            { type: 'thinking', thinking: [{ type: 'text', text: 'Le total est {954}.' }], closed: true },
            { type: 'text', text: JSON.stringify(invoice) },
        ];
        const { data, usage } = await extractInvoiceData('data:image/jpeg;base64,AAAA');
        expect(requests).toHaveLength(2);
        expect(requests[1].body.reasoning_effort).toBe('low');
        expect(data.total_amount).toBe(954);
        expect(usage.method).toBe('2step');
    });

    it('sends PDF files as documents', async () => {
        await extractInvoiceData('data:application/pdf;base64,AAAA');
        expect(requests[0].body.document.type).toBe('document_url');
    });

    it('falls back to OCR annotations when the language model fails', async () => {
        failChat = true;
        const { data, usage } = await extractInvoiceData('data:image/jpeg;base64,AAAA');
        expect(data.supplier_name).toBe('Plomberie Verlinde');
        expect(usage.method).toBe('annotations');
    });
});
