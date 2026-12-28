import { describe, expect, it } from 'vitest';
import { classifyScanError, providerErrorCode } from './scanFailure';

const http = (statusCode: number) => Object.assign(new Error('API error'), { statusCode });

describe('classifyScanError', () => {
    it('reconnaît une clé absente ou refusée', () => {
        expect(classifyScanError(new Error('MISTRAL_API_KEY missing'))).toBe('key_missing');
        expect(classifyScanError(http(401))).toBe('key_refused');
    });

    it('distingue le crédit épuisé du modèle refusé', () => {
        expect(classifyScanError(http(402))).toBe('billing');
        expect(classifyScanError(http(429))).toBe('rate_limit');
        expect(classifyScanError(http(400))).toBe('model_refused');
        expect(classifyScanError(http(404))).toBe('model_refused');
    });

    it('ne devine pas le reste', () => {
        expect(classifyScanError(http(500))).toBe('other');
        expect(classifyScanError('boum')).toBe('other');
    });

    it('ne garde que le code numérique du fournisseur', () => {
        const withBody = (body: string) => Object.assign(new Error('API error'), { body });
        expect(providerErrorCode(withBody('{"code":"1300","message":"Rate limit exceeded"}'))).toBe(1300);
        expect(providerErrorCode(withBody('<html>'))).toBeUndefined();
        expect(providerErrorCode(new Error('boum'))).toBeUndefined();
    });
});
