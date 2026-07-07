/**
 * Calculates the start of the current month.
 */
export function getStartOfCurrentMonth(now: Date = new Date()): Date {
    const startOfMonth = new Date(now);
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    return startOfMonth;
}

/**
 * Validates if the user is allowed to scan based on their pro status and scan count.
 */
export function isScanAllowed(isPro: boolean, monthlyScanCount: number): boolean {
    if (isPro) return true;
    return monthlyScanCount < 3;
}
