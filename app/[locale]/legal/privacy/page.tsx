import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { ChevronLeft } from 'lucide-react';

export default function PrivacyPage() {
    const t = useTranslations('Legal.privacy');

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-6">
            <div className="max-w-3xl mx-auto space-y-6">
                <Link 
                    href="/dashboard" 
                    className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-900 font-medium transition-colors mb-4"
                >
                    <ChevronLeft className="w-5 h-5" />
                    {useTranslations('Common')('back')}
                </Link>
                <div className="bg-white p-8 sm:p-12 rounded-3xl shadow-sm border border-slate-200">
                    <h1 className="text-3xl font-black text-slate-900 mb-8">{t('title')}</h1>
                    <div className="prose prose-slate max-w-none">
                        <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {t('content')}
                        </p>
                        
                        {/* Standard Belgian Company placeholders could go here if needed */}
                        <div className="mt-12 pt-8 border-t border-slate-100 text-sm text-slate-400">
                            <p>Klaaro</p>
                            <p>Belgique</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
