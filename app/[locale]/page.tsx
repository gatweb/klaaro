'use client';

import { Link } from '@/i18n/routing';
import { ArrowRight, CheckCircle2, Scan, FolderHeart, Share } from 'lucide-react';
import { useTranslations } from 'next-intl';
import LanguageSwitcher from '@/components/language-switcher';

export default function LandingPage() {
    const t = useTranslations('Landing');

    return (
        <div className="flex flex-col min-h-screen bg-slate-50 relative overflow-hidden">
            {/* Background Gradients from Credits Page */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-40 -left-20 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

            {/* Header / Language Switcher */}
            <div className="absolute top-6 right-6 z-50">
                <LanguageSwitcher />
            </div>

            {/* Hero Section */}
            <section className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-8 pt-32 pb-12 relative z-10">
                <div className="space-y-4 max-w-2xl mx-auto">
                    <h1 className="text-4xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight">
                        {t('hero.title')}
                    </h1>
                    <p className="text-xl sm:text-2xl text-slate-600 leading-relaxed max-w-xl mx-auto font-medium">
                        {t('hero.subtitle')}
                    </p>
                    {t.has('hero.trust_signal') && (
                        <p className="text-sm font-bold text-blue-600/80 uppercase tracking-widest pt-2">
                            {t('hero.trust_signal')}
                        </p>
                    )}
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs sm:max-w-md justify-center pt-4">
                    <Link
                        href="/login"
                        className="group flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-500/30 hover:-translate-y-0.5 active:scale-[0.98]"
                    >
                        {t('hero.cta_start')}
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                    {t.has('hero.cta_demo') && (
                        <button
                            onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                            className="flex items-center justify-center gap-2 bg-white/80 backdrop-blur-sm text-slate-700 border border-slate-200 px-8 py-4 rounded-2xl font-bold text-lg hover:bg-white transition-all shadow-sm hover:shadow-md active:scale-95"
                        >
                            {t('hero.cta_demo')}
                        </button>
                    )}
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="px-6 pb-24 relative z-10">
                <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
                    {/* Scan Feature */}
                    <div className="bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-white/50 shadow-sm hover:shadow-md transition-all">
                        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center mb-4 text-blue-600">
                            <Scan className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">{t('features.scan.title')}</h3>
                        <p className="text-slate-600">{t('features.scan.desc')}</p>
                    </div>

                    {/* Organize Feature */}
                    <div className="bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-white/50 shadow-sm hover:shadow-md transition-all">
                        <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center mb-4 text-indigo-600">
                            <FolderHeart className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">{t('features.organize.title')}</h3>
                        <p className="text-slate-600">{t('features.organize.desc')}</p>
                    </div>

                    {/* Export Feature */}
                    <div className="bg-white/60 backdrop-blur-md p-6 rounded-3xl border border-white/50 shadow-sm hover:shadow-md transition-all">
                        <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mb-4 text-green-600">
                            <Share className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-bold text-slate-900 mb-2">{t('features.export.title')}</h3>
                        <p className="text-slate-600">{t('features.export.accountant_love')}</p>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="px-6 py-12 border-t border-slate-200 bg-white/30 backdrop-blur-sm relative z-10">
                <div className="max-w-5xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 text-sm text-slate-500 font-medium">
                    <div>
                        © {new Date().getFullYear()} Klaaro. {useTranslations('Legal.footer')('all_rights_reserved')}
                    </div>
                    <div className="flex gap-8">
                        <Link href="/legal/terms" className="hover:text-blue-600 transition-colors">
                            {useTranslations('Legal.footer')('terms')}
                        </Link>
                        <Link href="/legal/privacy" className="hover:text-blue-600 transition-colors">
                            {useTranslations('Legal.footer')('privacy')}
                        </Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
