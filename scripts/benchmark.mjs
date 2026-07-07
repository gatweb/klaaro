import dns from 'dns';
try {
    dns.setServers(['1.1.1.1', '8.8.8.8']);
} catch (e) {}

import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { Mistral } from '@mistralai/mistralai';
import { extractInvoiceDataOcr4, extractInvoiceDataAnnotations } from '../lib/ocr/mistralOcr4.js';
import { validateInvoice } from '../lib/peppol/validators/invoiceValidator.js';
import { autoFixInvoiceData } from '../lib/peppol/autoFix.js';

// Load environment variables
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const apiKey = process.env.MISTRAL_API_KEY;
if (!apiKey) {
    console.error('❌ MISTRAL_API_KEY is missing in env');
    process.exit(1);
}

function getFileAsBase64(filePath) {
    const fileBuffer = fs.readFileSync(filePath);
    const mimeType = filePath.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg'; // simple fallback
    return `data:${mimeType};base64,${fileBuffer.toString('base64')}`;
}

async function runBenchmark() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        console.log('Usage: node scripts/benchmark.mjs <path_to_invoice1> <path_to_invoice2> ...');
        console.log('\nExample: node scripts/benchmark.mjs ./visuels/unnamed.jpg ./visuels/unnamed\\ \\(1\\).jpg');
        process.exit(0);
    }

    console.log(`\n🚀 Starting benchmark on ${args.length} invoices...\n`);
    const results = [];

    for (const filePath of args) {
        const fileName = path.basename(filePath);
        console.log(`Processing [${fileName}]...`);

        if (!fs.existsSync(filePath)) {
            console.error(`❌ File not found: ${filePath}`);
            continue;
        }

        const base64Image = getFileAsBase64(filePath);

        // --- METHOD 1: 2-Stage Pipeline ---
        console.log(`  -> Running 2-Stage Pipeline (OCR4 + Large)...`);
        const start2Step = Date.now();
        let result2Step = null;
        let error2Step = null;
        try {
            result2Step = await extractInvoiceDataOcr4(base64Image);
        } catch (e) {
            error2Step = e.message;
        }
        const duration2Step = Date.now() - start2Step;

        // --- METHOD 2: Document AI Annotations ---
        console.log(`  -> Running Document AI Annotations...`);
        const startAnnotations = Date.now();
        let resultAnnotations = null;
        let errorAnnotations = null;
        try {
            resultAnnotations = await extractInvoiceDataAnnotations(base64Image);
        } catch (e) {
            errorAnnotations = e.message;
        }
        const durationAnnotations = Date.now() - startAnnotations;

        // Evaluate 2-Stage
        let autoFixes2Step = [];
        let validation2Step = null;
        if (result2Step) {
            const validation = validateInvoice(result2Step.data);
            validation2Step = `${validation.errors.length} err, ${validation.warnings.length} warn`;
            const autofix = autoFixInvoiceData(result2Step.data);
            autoFixes2Step = autofix.fixes;
        }

        // Evaluate Annotations
        let autoFixesAnnotations = [];
        let validationAnnotations = null;
        if (resultAnnotations) {
            const validation = validateInvoice(resultAnnotations.data);
            validationAnnotations = `${validation.errors.length} err, ${validation.warnings.length} warn`;
            const autofix = autoFixInvoiceData(resultAnnotations.data);
            autoFixesAnnotations = autofix.fixes;
        }

        // Compute cost estimates
        const pages = 1; // assuming single page for benchmark
        const cost2Step = result2Step?.usage
            ? (pages * 0.004) + ((result2Step.usage.inputTokens || 0) * 0.000002) + ((result2Step.usage.outputTokens || 0) * 0.000006)
            : 0;
        const costAnnotations = resultAnnotations?.usage ? pages * 0.005 : 0;

        results.push({
            fileName,
            '2-Step': {
                success: !error2Step,
                error: error2Step,
                latencyMs: duration2Step,
                validation: validation2Step,
                autoFixes: autoFixes2Step.length,
                costUsd: parseFloat(cost2Step.toFixed(6)),
                data: result2Step?.data
            },
            'Annotations': {
                success: !errorAnnotations,
                error: errorAnnotations,
                latencyMs: durationAnnotations,
                validation: validationAnnotations,
                autoFixes: autoFixesAnnotations.length,
                costUsd: parseFloat(costAnnotations.toFixed(6)),
                data: resultAnnotations?.data
            }
        });
    }

    // Print Comparative Markdown Table
    console.log('\n================================================================================');
    console.log('📊 BENCHMARK COMPARATIVE RESULTS');
    console.log('================================================================================\n');

    console.log('| Invoice | Engine/Method | Status | Latency | Validation | Auto-Fixes | Cost (USD) |');
    console.log('| --- | --- | --- | --- | --- | --- | --- |');

    for (const r of results) {
        const step2 = r['2-Step'];
        const annot = r['Annotations'];

        console.log(`| **${r.fileName}** | 2-Stage (OCR4 + Large) | ${step2.success ? '✅ Success' : '❌ Error: ' + step2.error} | ${(step2.latencyMs / 1000).toFixed(2)}s | ${step2.validation || '-'} | ${step2.autoFixes ?? '-'} | $${step2.costUsd} |`);
        console.log(`| | Annotations API | ${annot.success ? '✅ Success' : '❌ Error: ' + annot.error} | ${(annot.latencyMs / 1000).toFixed(2)}s | ${annot.validation || '-'} | ${annot.autoFixes ?? '-'} | $${annot.costUsd} |`);
        console.log('| --- | --- | --- | --- | --- | --- | --- |');
    }
}

runBenchmark().catch(console.error);
