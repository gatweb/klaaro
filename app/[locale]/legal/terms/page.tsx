import { useTranslations } from 'next-intl';

export default function TermsPage() {
    const t = useTranslations('Legal.terms');

    return (
        <div className="min-h-screen bg-slate-50 py-20 px-6">
            <div className="max-w-3xl mx-auto bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-slate-200">
                <h1 className="text-3xl font-black text-slate-900 mb-8">{t('title')}</h1>
                <div className="prose prose-slate max-w-none">
                    <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                        {t('content')}
                    </p>
                    
                    {/* Standard Belgian Company placeholders could go here if needed */}
                    <div className="mt-12 pt-8 border-t border-slate-100 text-sm text-slate-400">
                        <p>Klaaro - D-klic</p>
                        <p>Belgique</p>
                    </div>
                </div>
            </div>
        </div>
    );
}
