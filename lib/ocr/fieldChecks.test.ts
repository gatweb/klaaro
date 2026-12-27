import { describe, expect, it } from 'vitest';
import { checkFields } from './fieldChecks';
import { PREPARED_RESULTS } from '../demo/samples';

const data = PREPARED_RESULTS.garage;

describe('checkFields', () => {
    it('finds values whatever the way they are written', () => {
        const checks = checkFields(data, [{
            text: 'GARAGE DES TROIS TILLEULS TVA BE0999999922 N° 2026-0418 du 2 décembre 2026, échéance 01-01-2027. TVA 110,88 Total 638,88 €',
        }]);
        expect(new Set(Object.values(checks))).toEqual(new Set(['found']));
    });

    it('reads thousands separators', () => {
        for (const text of ['1.234,50', '1 234,50', '1,234.50', '1234,5']) {
            expect(checkFields({ ...data, total_amount: 1234.5 }, [{ text }]).total_amount).toBe('found');
        }
    });

    it('flags a value that is not written on the invoice', () => {
        const checks = checkFields({ ...data, total_amount: 638.8 }, [{ text: 'Total 638,88 €' }]);
        expect(checks.total_amount).toBe('review');
    });

    it('flags a value read in a poorly legible area', () => {
        expect(checkFields(data, [{ text: '638,88', confidence: 0.4 }]).total_amount).toBe('review');
        expect(checkFields(data, [{ text: '638,88', confidence: 0.98 }]).total_amount).toBe('found');
    });
});
