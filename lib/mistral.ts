import { Mistral } from '@mistralai/mistralai';
import dotenv from 'dotenv';
import path from 'path';

// Force load .env.local for production compatibility
if (!process.env.MISTRAL_API_KEY) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
}

export interface InvoiceData {
    supplier_name: string;
    invoice_date: string;
    due_date?: string;
    invoice_number: string;
    total_amount: number;
    currency: string;
    tax_amount: number;
    // B2B Fields
    supplier_address?: string;
    supplier_vat?: string;
    supplier_phone?: string;
    // Line Items
    items?: Array<{
        description: string;
        quantity: number;
        unit_price: number;
        total: number;
        tax_rate?: number; // 6, 12, 21
    }>;
}

export interface ExtractionResponse {
    data: InvoiceData;
    usage?: {
        ocrPages: number;
        inputTokens?: number;
        outputTokens?: number;
        model: string;
        method: '2step' | 'annotations' | 'legacy';
    };
}

export async function extractInvoiceData(base64Image: string): Promise<ExtractionResponse> {
    const ocrEngine = process.env.OCR_ENGINE || 'legacy';

    if (ocrEngine === 'ocr3' || ocrEngine === 'ocr4') {
        const { extractInvoiceDataOcr4 } = require('./ocr/mistralOcr4');
        return await extractInvoiceDataOcr4(base64Image);
    } else if (ocrEngine === 'annotations') {
        const { extractInvoiceDataAnnotations } = require('./ocr/mistralOcr4');
        return await extractInvoiceDataAnnotations(base64Image);
    }

    // Legacy logic (rollback option)
    let apiKey = process.env.MISTRAL_API_KEY;

    if (!apiKey) {
        const cwd = process.cwd();
        // Fallback: Try to load 'production.env' which is not ignored by git
        const prodEnvPath = path.resolve(cwd, 'production.env');
        const fs = require('fs');

        if (fs.existsSync(prodEnvPath)) {
            dotenv.config({ path: prodEnvPath });
            apiKey = process.env.MISTRAL_API_KEY;
        }

        if (!apiKey) {
            const debugInfo = {
                cwd,
                prodEnvExists: fs.existsSync(prodEnvPath),
                nodeEnv: process.env.NODE_ENV,
            };
            throw new Error(`MISTRAL_API_KEY missing even after fallback. Debug: ${JSON.stringify(debugInfo)}`);
        }
    }

    const client = new Mistral({ apiKey });

    // Step 1: OCR Processing
    const ocrResponse = await client.ocr.process({
        model: 'mistral-ocr-latest',
        document: {
            type: 'image_url',
            imageUrl: base64Image
        },
        includeImageBase64: false
    });

    // Extract markdown from all pages
    const ocrMarkdown = ocrResponse.pages.map(page => page.markdown).join('\n\n');
    console.log("--- OCR MARKDOWN PREVIEW ---")
    console.log(ocrMarkdown.substring(0, 500) + "...")
    console.log("----------------------------")

    // Step 2: Extract structured data from Markdown using LLM
    const result = await client.chat.complete({
        model: 'mistral-large-latest',
        messages: [
            {
                role: 'user',
                content: `Tu es un assistant expert en comptabilité. Ton but est d'extraire des données structurées depuis le contenu OCR d'une facture.
        
        Voici le contenu OCR (Markdown) de la facture :
        """
        ${ocrMarkdown}
        """
        
        Extrais les informations suivantes au format JSON strict (sans markdown autour).
        Si une valeur est introuvable, mets null.
        
        IMPORTANT: Extrais la liste détaillée des articles/services (lignes de facture).
        
        Format attendu:
        {
          "supplier_name": "Nom du fournisseur",
          "supplier_address": "Adresse complète du fournisseur (Rue, CP, Ville)",
          "supplier_vat": "Numéro de TVA du fournisseur (ex: BE0...)",
          "supplier_phone": "Numéro de téléphone du fournisseur",
          "invoice_date": "YYYY-MM-DD",
          "due_date": "YYYY-MM-DD",
          "invoice_number": "Numéro de facture",
          "total_amount": 0.00 (nombre),
          "currency": "EUR",
          "tax_amount": 0.00 (nombre),
          "items": [
            {
                "description": "Nom de l'article ou service",
                "quantity": 1.0,
                "unit_price": 0.00 (Prix unitaire HT),
                "total": 0.00 (Total ligne HT),
                "tax_rate": 21 (Taux TVA: 6, 12, ou 21)
            }
          ]
        }`
            }
        ],
        responseFormat: { type: 'json_object' }
    });

    if (result?.choices?.[0]?.message?.content) {
        try {
            const content = result.choices[0].message.content;
            console.log("--- LLM RAW RESPONSE ---")
            console.log(content)
            console.log("------------------------")

            const parsed = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

            // Basic validation
            if (!parsed.invoice_number && !parsed.total_amount && (!parsed.items || parsed.items.length === 0)) {
                console.warn("⚠️ Extracted data seems empty or mostly null:", parsed);
            }

            return {
                data: parsed,
                usage: {
                    ocrPages: ocrResponse.usageInfo.pagesProcessed,
                    inputTokens: result.usage?.promptTokens,
                    outputTokens: result.usage?.completionTokens,
                    model: 'mistral-ocr-latest + mistral-large-latest',
                    method: 'legacy'
                }
            };

        } catch (e) {
            console.error("Failed to parse Mistral response", e);
            throw new Error("Failed to parse invoice data");
        }
    }

    throw new Error("No data extracted");
}
