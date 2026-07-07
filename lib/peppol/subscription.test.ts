import { describe, it, expect } from 'vitest';
import { getStartOfCurrentMonth, isScanAllowed } from './subscription';

describe('Subscription Helpers', () => {
    describe('getStartOfCurrentMonth', () => {
        it('should return the first day of the month at 00:00:00', () => {
            const date = new Date('2026-07-15T12:30:00Z');
            const start = getStartOfCurrentMonth(date);
            expect(start.getDate()).toBe(1);
            expect(start.getHours()).toBe(0);
            expect(start.getMinutes()).toBe(0);
            expect(start.getSeconds()).toBe(0);
        });
    });

    describe('isScanAllowed', () => {
        it('should allow scans for PRO users regardless of scan count', () => {
            expect(isScanAllowed(true, 0)).toBe(true);
            expect(isScanAllowed(true, 3)).toBe(true);
            expect(isScanAllowed(true, 100)).toBe(true);
        });

        it('should allow scans for Free users with less than 3 scans', () => {
            expect(isScanAllowed(false, 0)).toBe(true);
            expect(isScanAllowed(false, 1)).toBe(true);
            expect(isScanAllowed(false, 2)).toBe(true);
        });

        it('should reject scans for Free users with 3 or more scans', () => {
            expect(isScanAllowed(false, 3)).toBe(false);
            expect(isScanAllowed(false, 4)).toBe(false);
            expect(isScanAllowed(false, 10)).toBe(false);
        });
    });
});
