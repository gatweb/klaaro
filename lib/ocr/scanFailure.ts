export type ScanFailure = 'key_missing' | 'key_refused' | 'billing' | 'rate_limit' | 'model_refused' | 'timeout' | 'other';

/**
 * Range une erreur de lecture dans une catégorie sans détail sensible,
 * pour savoir d'un coup d'œil quoi corriger (clé, crédit Mistral, modèle).
 */
export function classifyScanError(error: unknown): ScanFailure {
    if (!(error instanceof Error)) return 'other';
    if (error.message === 'MISTRAL_API_KEY missing') return 'key_missing';
    if (error.name === 'RequestTimeoutError' || error.name === 'TimeoutError') return 'timeout';

    const status = (error as { statusCode?: unknown }).statusCode;
    if (status === 401 || status === 403) return 'key_refused';
    if (status === 402) return 'billing';
    if (status === 429) return 'rate_limit';
    if (status === 400 || status === 404 || status === 422) return 'model_refused';
    return 'other';
}

/** Code numérique du glossaire d'erreurs de Mistral (ex. 1300, 2310), jamais le message complet. */
export function providerErrorCode(error: unknown): number | undefined {
    const body = (error as { body?: unknown } | null)?.body;
    if (typeof body !== 'string') return undefined;
    try {
        const parsed = JSON.parse(body);
        const code = Number(parsed?.code ?? parsed?.error?.code);
        return Number.isInteger(code) && code > 0 ? code : undefined;
    } catch {
        return undefined;
    }
}
