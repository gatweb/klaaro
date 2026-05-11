import { useTranslations } from 'next-intl';
import { CheckCircle2, Clock, XCircle, AlertCircle, Send, FileCode } from 'lucide-react';
import { clsx } from 'clsx';

interface PeppolStatusBadgeProps {
    status?: 'draft' | 'ubl_generated' | 'downloaded' | 'archived' | 'sent';
}

export function PeppolStatusBadge({ status }: PeppolStatusBadgeProps) {
    const t = useTranslations('Peppol.status');

    if (!status || status === 'draft') return null;

    const config = {
        ubl_generated: {
            icon: FileCode,
            bg: 'bg-blue-50',
            text: 'text-blue-600',
            border: 'border-blue-100',
            label: t('ubl_generated')
        },
        downloaded: {
            icon: CheckCircle2,
            bg: 'bg-green-50',
            text: 'text-green-600',
            border: 'border-green-100',
            label: t('downloaded')
        },
        archived: {
            icon: XCircle,
            bg: 'bg-slate-50',
            text: 'text-slate-600',
            border: 'border-slate-100',
            label: t('archived')
        },
        sent: {
            icon: Send,
            bg: 'bg-emerald-50',
            text: 'text-emerald-700',
            border: 'border-emerald-200',
            label: 'Envoyée'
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
