import { useTranslations } from 'next-intl';
import { CheckCircle2, Clock, XCircle, AlertCircle, Send } from 'lucide-react';
import { clsx } from 'clsx';

interface PeppolStatusBadgeProps {
    status?: 'draft' | 'sent' | 'delivered' | 'failed' | 'rejected';
}

export function PeppolStatusBadge({ status }: PeppolStatusBadgeProps) {
    const t = useTranslations('Peppol.status');

    if (!status || status === 'draft') return null;

    const config = {
        sent: {
            icon: Clock,
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            label: t('sent')
        },
        delivered: {
            icon: CheckCircle2,
            bg: 'bg-green-50',
            text: 'text-green-600',
            border: 'border-green-100',
            label: t('delivered')
        },
        failed: {
            icon: XCircle,
            bg: 'bg-red-50',
            text: 'text-red-600',
            border: 'border-red-100',
            label: t('failed')
        },
        rejected: {
            icon: AlertCircle,
            bg: 'bg-orange-50',
            text: 'text-orange-600',
            border: 'border-orange-100',
            label: t('rejected')
        }
    };

    const current = config[status as keyof typeof config];
    if (!current) return null;

    const Icon = current.icon;

    return (
        <div className={clsx(
            "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border animate-in fade-in zoom-in duration-300",
            current.bg,
            current.text,
            current.border
        )}>
            <Icon className="w-3.5 h-3.5" />
            {current.label}
        </div>
    );
}
