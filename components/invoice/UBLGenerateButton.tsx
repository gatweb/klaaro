'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { FileCode, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';

interface UBLGenerateButtonProps {
    invoiceId: string;
    status?: string;
    disabled?: boolean;
}

export function UBLGenerateButton({ invoiceId, status, disabled }: UBLGenerateButtonProps) {
    const t = useTranslations('Peppol.generator');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const isGenerated = status === 'ubl_generated' || status === 'downloaded';

    const handleGenerate = async () => {
        if (loading || isGenerated) return;

        setLoading(true);
        try {
            const response = await fetch('/api/peppol/generate-ubl', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ invoice_id: invoiceId })
            });

            const data = await response.json();

            if (response.ok) {
                toast.success(t('success'));
                router.refresh();
            } else {
                toast.error(t('error') + `: ${data.details || data.error}`);
            }
        } catch (error) {
            toast.error(t('error'));
            console.error('UBL generation error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleGenerate}
            disabled={disabled || loading || isGenerated}
            className={clsx(
                "w-full p-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]",
                isGenerated 
                    ? "bg-green-50 text-green-600 border border-green-100 cursor-default"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 disabled:opacity-50"
            )}
        >
            {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
            ) : isGenerated ? (
                <CheckCircle2 className="w-5 h-5" />
            ) : (
                <FileCode className="w-5 h-5" />
            )}
            
            {loading 
                ? t('generating') 
                : isGenerated 
                    ? t('success') 
                    : t('generate')}
        </button>
    );
}
