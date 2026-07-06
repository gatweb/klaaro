import { Mistral } from '@mistralai/mistralai';
import dotenv from 'dotenv';
import path from 'path';
import { InvoiceData } from '../mistral';

if (!process.env.MISTRAL_API_KEY) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
}

const INVOICE_SCHEMA = {
    type: "json_schema",
    jsonSchema: {
        name: "InvoiceData",
        strict: true,
        schemaDefinition: {
            type: "object",
            properties: {
                supplier_name: { type: "string" },
                supplier_address: { type: ["string", "null"] },
                supplier_vat: { type: ["string", "null"] },
                supplier_phone: { type: ["string", "null"] },
                invoice_date: { type: "string" },
                due_date: { type: ["string", "null"] },
                invoice_number: { type: "string" },
                total_amount: { type: "number" },
                currency: { type: "string" },
                tax_amount: { type: "number" },
                items: {
                    type: "array",
                    items: {
                        type: "object",
                        properties: {
                            description: { type: "string" },
                            quantity: { type: "number" },
                            unit_price: { type: "number" },
                            total: { type: "number" },
                            tax_rate: { type: ["number", "null"] }
                        },
                        required: ["description", "quantity", "unit_price", "total", "tax_rate"],
                        additionalProperties: false
                    }
                }
            },
            required: [
                "supplier_name",
                "supplier_address",
                "supplier_vat",
                "supplier_phone",
                "invoice_date",
                "due_date",
                "invoice_number",
                "total_amount",
                "currency",
                "tax_amount",
                "items"
            ],
            additionalProperties: false
        }
    }
};

export interface ExtractionResult {
    data: InvoiceData;
    usage: {
        ocrPages: number;
        inputTokens?: number;
        outputTokens?: number;
        model: string;
        method: '2step' | 'annotations';
    };
}

export async function processOcr3(base64Image: string) {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) throw new Error("MISTRAL_API_KEY missing");
    const client = new Mistral({ apiKey });

    // Step 1: Call v1/ocr with mistral-ocr-2512 and extra parameters
    const response = await client.ocr.process({
        model: 'mistral-ocr-2512',
        document: {
            type: 'image_url',
            imageUrl: base64Image
        },
        tableFormat: 'html',
        extractHeader: true,
        extractFooter: true
    });

    return response;
}

export async function extractInvoiceDataOcr3(base64Image: string): Promise<ExtractionResult> {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) throw new Error("MISTRAL_API_KEY missing");
    const client = new Mistral({ apiKey });

    // Step 1: OCR
    const ocrResponse = await processOcr3(base64Image);

    // Extract pages markdown, headers, footers, and tables
    const pageMarkdowns = ocrResponse.pages.map(page => {
        let content = '';
        if (page.header) content += `[Header]\n${page.header}\n\n`;
        content += page.markdown;
        if (page.footer) content += `\n\n[Footer]\n${page.footer}`;
        return content;
    }).join('\n\n--- PAGE BREAK ---\n\n');

    // Step 2: Chat Completion with mistral-large-latest
    const chatResponse = await client.chat.complete({
        model: 'mistral-large-latest',
        messages: [
            {
                role: 'user',
                content: `Tu es un assistant expert en comptabilité. Ton but est d'extraire des données structurées depuis le contenu OCR d'une facture.
        
Voici le contenu OCR (Markdown avec tables HTML, en-têtes et pieds de page isolés) de la facture :
"""
${pageMarkdowns}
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

    const choice = chatResponse.choices?.[0];
    if (!choice?.message?.content) {
        throw new Error("No data extracted in 2-step pipeline chat completion");
    }

    const content = choice.message.content;
    const parsed = JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

    return {
        data: parsed,
        usage: {
            ocrPages: ocrResponse.usageInfo.pagesProcessed,
            inputTokens: chatResponse.usage?.promptTokens,
            outputTokens: chatResponse.usage?.completionTokens,
            model: 'mistral-ocr-2512 + mistral-large-latest',
            method: '2step'
        }
    };
}

export async function extractInvoiceDataAnnotations(base64Image: string): Promise<ExtractionResult> {
    const apiKey = process.env.MISTRAL_API_KEY;
    if (!apiKey) throw new Error("MISTRAL_API_KEY missing");
    const client = new Mistral({ apiKey });

    // Call v1/ocr with model mistral-ocr-2512 and documentAnnotationFormat schema
    const ocrResponse = await client.ocr.process({
        model: 'mistral-ocr-2512',
        document: {
            type: 'image_url',
            imageUrl: base64Image
        },
        tableFormat: 'html',
        extractHeader: true,
        extractFooter: true,
        documentAnnotationFormat: INVOICE_SCHEMA as any
    });

    if (!ocrResponse.documentAnnotation) {
        throw new Error("No document annotation returned from Mistral Document AI");
    }

    const parsed = JSON.parse(ocrResponse.documentAnnotation);

    return {
        data: parsed,
        usage: {
            ocrPages: ocrResponse.usageInfo.pagesProcessed,
            model: 'mistral-ocr-2512 (Document AI Annotations)',
            method: 'annotations'
        }
    };
}
