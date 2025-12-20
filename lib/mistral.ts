import { Mistral } from '@mistralai/mistralai';

const apiKey = process.env.MISTRAL_API_KEY;

const client = new Mistral({
    apiKey: apiKey,
});

export interface InvoiceData {
    supplier_name: string;
    invoice_date: string;
    invoice_number: string;
    total_amount: number;
    currency: string;
    tax_amount: number;
}

export async function extractInvoiceData(base64Image: string): Promise<InvoiceData> {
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
        Format attendu:
        {
          "supplier_name": "Nom du fournisseur",
          "invoice_date": "YYYY-MM-DD",
          "invoice_number": "Numéro de facture",
          "total_amount": 0.00 (nombre),
          "currency": "EUR",
          "tax_amount": 0.00 (nombre)
        }`
            }
        ],
        responseFormat: { type: 'json_object' }
    });

    if (result?.choices?.[0]?.message?.content) {
        try {
            const content = result.choices[0].message.content;
            return JSON.parse(typeof content === 'string' ? content : JSON.stringify(content));

        } catch (e) {
            console.error("Failed to parse Mistral response", e);
            throw new Error("Failed to parse invoice data");
        }
    }

    throw new Error("No data extracted");
}
