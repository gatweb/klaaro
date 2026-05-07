'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { FileCode, Download, Copy, Check, ExternalLink, HelpCircle, Building2, Rocket } from 'lucide-react';
import { toast } from 'sonner';
import { clsx } from 'clsx';

import { PEPPOL_PROVIDERS } from '@/config/peppol-providers';
import { APCard } from './APCard';
import { updateUBLStatus } from '@/app/actions/invoices';

interface UBLGeneratedViewProps {
    invoice: any;
}

export function UBLGeneratedView({ invoice }: UBLGeneratedViewProps) {
    const t = useTranslations('Peppol');
    const [copied, setCopied] = useState(false);

    const handleDownload = async () => {
        const blob = new Blob([invoice.ubl_xml], { type: 'text/xml' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `invoice-${invoice.extracted_data?.invoice_number || 'export'}.xml`;
        a.click();
        
        // Update status to 'downloaded' in DB
        try {
            await updateUBLStatus(invoice.id, 'downloaded');
        } catch (e) {
            console.error('Failed to update status:', e);
        }
        
        toast.success(t('generator.download'));
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(invoice.ubl_xml);
        setCopied(true);
        toast.success(t('generator.copied'));
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* XML Preview & Actions */}
            <div className="bg-slate-900 rounded-2xl overflow-hidden shadow-xl">
                <div className="flex items-center justify-between px-4 py-3 bg-slate-800 border-b border-slate-700">
                    <div className="flex items-center gap-2 text-slate-300">
                        <FileCode className="w-4 h-4" />
                        <span className="text-xs font-mono">{t('generator.preview')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={handleCopy}
                            className="p-1.5 hover:bg-slate-700 rounded-md transition-colors text-slate-400"
                            title={t('generator.copy')}
                        >
                            {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                </div>
                <div className="p-4 max-h-60 overflow-y-auto">
                    <pre className="text-[10px] text-blue-300 font-mono leading-relaxed whitespace-pre-wrap">
                        {invoice.ubl_xml}
                    </pre>
                </div>
                <div className="p-4 bg-slate-800/50 flex gap-3">
                    <button 
                        onClick={handleDownload}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
                    >
                        <Download className="w-5 h-5" />
                        {t('generator.download')}
                    </button>
                </div>
            </div>

            {/* Guide Section */}
            <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                    <Building2 className="w-5 h-5 text-slate-400" />
                    <h3 className="font-bold text-slate-900">{t('guide.title')}</h3>
                </div>
                <p className="text-sm text-slate-500 px-1">{t('guide.subtitle')}</p>

                <div className="grid grid-cols-1 gap-6">
                    {PEPPOL_PROVIDERS.map((provider) => (
                        <APCard key={provider.id} provider={provider} />
                    ))}
                </div>

                <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100/50 flex items-start gap-4">
                    <HelpCircle className="w-6 h-6 text-blue-500 shrink-0" />
                    <div className="space-y-1">
                        <h4 className="font-bold text-blue-900 text-sm">{t('guide.noAp')}</h4>
                        <p className="text-xs text-blue-700 leading-relaxed">
                            {t('guide.recommendation')}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
