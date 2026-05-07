import { createClient } from '@/utils/supabase/server';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ChevronLeft, FileText, ExternalLink, History } from 'lucide-react';
import { PeppolStatusBadge } from '@/components/invoice/PeppolStatusBadge';

export default async function PeppolHistoryPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const t = useTranslations('Peppol.history');
    const tCommon = useTranslations('Common');

    const { data: invoices } = await supabase
        .from('invoices')
        .select('*')
        .neq('ubl_status', 'draft')
        .eq('user_id', user?.id)
        .order('ubl_generated_at', { ascending: false });

    return (
        <main className="min-h-screen bg-slate-50 p-4">
            <div className="mx-auto max-w-2xl space-y-6">
                <header className="flex items-center gap-4">
                    <Link
                        href="/dashboard"
                        className="p-2 bg-white rounded-full shadow-sm border border-slate-100 text-slate-600"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            <History className="h-6 w-6 text-blue-600" />
                            {t('title')}
                        </h1>
                    </div>
                </header>

                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    {invoices && invoices.length > 0 ? (
                        <div className="divide-y divide-slate-100">
                            {invoices.map((invoice) => (
                                <Link
                                    key={invoice.id}
                                    href={`/invoices/${invoice.id}`}
                                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="p-3 bg-blue-50 rounded-xl group-hover:bg-blue-100 transition-colors">
                                            <FileText className="h-5 w-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="font-bold text-slate-900">
                                                {t('invoice')} #{invoice.extracted_data?.invoice_number || '...'}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {invoice.ubl_generated_at 
                                                    ? new Intl.DateTimeFormat('fr-BE', { 
                                                        day: '2-digit', month: '2-digit', year: 'numeric',
                                                        hour: '2-digit', minute: '2-digit'
                                                      }).format(new Date(invoice.ubl_generated_at))
                                                    : '...'}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <PeppolStatusBadge status={invoice.ubl_status} />
                                        <ExternalLink className="h-4 w-4 text-slate-300 group-hover:text-slate-400" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="p-12 text-center space-y-2">
                            <History className="h-12 w-12 text-slate-200 mx-auto" />
                            <p className="text-slate-500">{t('empty')}</p>
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}
