/**
 * Compare la lecture sur vos propres factures.
 * Usage : npx tsx scripts/benchmark.mts facture1.jpg facture2.pdf
 * Pour tester un autre modèle : EXTRACTION_MODEL=mistral-5-flash npx tsx scripts/benchmark.mts ...
 */
import fs from 'fs';
import path from 'path';
import { extractInvoiceData } from '../lib/mistral';
import { estimateCostUsd } from '../lib/ocr/models';

const TYPES: Record<string, string> = { '.pdf': 'application/pdf', '.png': 'image/png', '.webp': 'image/webp' };

for (const file of process.argv.slice(2)) {
    const type = TYPES[path.extname(file).toLowerCase()] || 'image/jpeg';
    const started = Date.now();
    try {
        const { data, checks, usage } = await extractInvoiceData(`data:${type};base64,${fs.readFileSync(file).toString('base64')}`);
        console.log(`\n${path.basename(file)} : ${((Date.now() - started) / 1000).toFixed(1)} s, ${estimateCostUsd(usage).toFixed(4)} $, ${usage.model}`);
        console.log(JSON.stringify({ data, checks }, null, 2));
    } catch (error) {
        console.error(`\n${path.basename(file)} : échec`, error);
    }
}
