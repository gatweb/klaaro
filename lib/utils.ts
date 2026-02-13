import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

export function isAndroid() {
    if (typeof window === 'undefined') return false;
    return /Android/i.test(navigator.userAgent);
}

export function isAndroidUserAgent(userAgent: string) {
    return /Android/i.test(userAgent);
}
