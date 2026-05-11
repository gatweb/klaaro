'use client';

import { AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function InvoiceReviewBanner() {
    const t = useTranslations('Scan.form');

    return (
        <div className="mb-6 p-4 rounded-xl bg-yellow-50 border border-yellow-200 shadow-sm flex gap-4 items-start">
            <div className="mt-0.5 shrink-0">
                <AlertTriangle className="w-5 h-5 text-yellow-600" />
            </div>
            <div className="space-y-2">
                <h3 className="font-bold text-yellow-800">
                    {t('reviewWarningTitle')}
                </h3>
                <div className="text-sm text-yellow-700 whitespace-pre-line leading-relaxed">
                    {t('reviewWarningDesc')}
                </div>
            </div>
        </div>
    );
}
