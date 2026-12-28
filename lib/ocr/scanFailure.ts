export type ScanFailure = 'key_missing' | 'key_refused' | 'quota' | 'model_refused' | 'timeout' | 'other';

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
    if (status === 402 || status === 429) return 'quota';
    if (status === 400 || status === 404 || status === 422) return 'model_refused';
    return 'other';
}
