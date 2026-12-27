import { afterEach, expect, it, vi } from 'vitest';
import { takeDemoSlot } from './limits';

afterEach(() => vi.unstubAllEnvs());

it('limits each visitor, then everyone, then starts again the next day', () => {
    vi.stubEnv('DEMO_DAILY_CAP', '20');
    const now = Date.parse('2026-12-28T10:00:00Z');
    const take = (who: string, n: number, at = now) => Array.from({ length: n }, () => takeDemoSlot(who, at)).filter(Boolean).length;
    expect(take('a', 16)).toBe(15);
    expect(take('b', 10)).toBe(5);
    expect(take('b', 1, now + 24 * 3600_000)).toBe(1);
});
