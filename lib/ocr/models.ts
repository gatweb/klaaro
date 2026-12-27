/**
 * Un seul endroit pour les modèles d'IA de Klaaro.
 * Les versions sont figées : une mise à jour se décide et se teste, elle n'arrive pas toute seule.
 */
export const OCR_MODEL = process.env.OCR_MODEL || 'mistral-ocr-4-1';
export const EXTRACTION_MODEL = process.env.EXTRACTION_MODEL || 'mistral-large-4-0';

/** Tarifs publics Mistral (USD), relevés le 27/12/2026. */
const PRICES = {
    ocrPage: 4 / 1000,
    annotatedPage: 5 / 1000,
    inputToken: 0.7 / 1_000_000,
    outputToken: 2.1 / 1_000_000,
};

export interface ScanUsage {
    ocrPages: number;
    inputTokens?: number;
    outputTokens?: number;
    model: string;
    method: '2step' | 'annotations';
}

export function estimateCostUsd(usage: ScanUsage): number {
    const pages = usage.ocrPages || 1;
    if (usage.method === 'annotations') return pages * PRICES.annotatedPage;
    return (
        pages * PRICES.ocrPage +
        (usage.inputTokens || 0) * PRICES.inputToken +
        (usage.outputTokens || 0) * PRICES.outputToken
    );
}
