/**
 * Validates a Belgian VAT number.
 * Format: BE0XXXXXXXXX (10 digits starting with 0 after BE)
 */
export function validateBelgianVAT(vat: string): boolean {
    if (!vat) return false;
    const cleanVAT = vat.replace(/\s/g, '').toUpperCase();

    // Check basic format: BE followed by 10 digits starting with 0
    const regex = /^BE0\d{9}$/;
    if (!regex.test(cleanVAT)) return false;

    // Modulo 97 check: last 2 digits must be 97 - (first 8 digits % 97)
    // Actually, Belgian VAT check is: first 8 digits % 97, then 97 - result == last 2 digits
    const firstPart = parseInt(cleanVAT.substring(2, 10));
    const lastPart = parseInt(cleanVAT.substring(10, 12));

    // Some sources say: (100 - (first 8 % 97)) % 100
    // But official Belgian VAT is 97 - (digits % 97)
    // Let's use the standard one:
    const digits = cleanVAT.substring(2, 10); // First 8 digits
    const check = cleanVAT.substring(10, 12); // Last 2 digits

    const remainder = parseInt(digits) % 97;
    return (97 - remainder) === parseInt(check);
}

export function formatVAT(vat: string): string {
    const clean = vat.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (clean.startsWith('BE') && clean.length === 12) {
        return `${clean.substring(0, 2)} ${clean.substring(2, 6)} ${clean.substring(6, 9)} ${clean.substring(9, 12)}`;
    }
    return clean;
}
