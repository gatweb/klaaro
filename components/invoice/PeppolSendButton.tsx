import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Send, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { clsx } from 'clsx';

interface PeppolSendButtonProps {
    invoiceId: string;
    status?: string;
    disabled?: boolean;
}

export function PeppolSendButton({ invoiceId, status, disabled }: PeppolSendButtonProps) {
    const t = useTranslations('Peppol.button');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const isAlreadySent = status && status !== 'draft' && status !== 'failed';

    const handleSend = async () => {
        if (loading || isAlreadySent) return;

        setLoading(true);
        try {
            const response = await fetch('/api/peppol/send', {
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
            console.error('Peppol send error:', error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <button
            onClick={handleSend}
            disabled={disabled || loading || isAlreadySent}
            className={clsx(
                "w-full p-4 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.98]",
                isAlreadySent 
                    ? "bg-green-50 text-green-600 border border-green-100 cursor-default"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 disabled:opacity-50"
            )}
        >
            {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
            ) : isAlreadySent ? (
                <CheckCircle2 className="w-5 h-5" />
            ) : (
                <Send className="w-5 h-5" />
            )}
            
            {loading 
                ? t('sending') 
                : isAlreadySent 
                    ? t('alreadySent') 
                    : t('send')}
        </button>
    );
}
