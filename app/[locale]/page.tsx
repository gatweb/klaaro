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
            <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 px-6 overflow-hidden">
                <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12 items-center">
                    <div className="space-y-8 text-center lg:text-left relative z-10">
                        <div className="space-y-4">
                            {t.has('hero.trust_signal') && (
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-600 text-xs font-bold uppercase tracking-wider mb-4">
                                    <CheckCircle2 className="w-4 h-4" />
                                    {t('hero.trust_signal')}
                                </div>
                            )}
                            <h1 className="text-5xl lg:text-7xl font-black text-slate-900 tracking-tight leading-[1.1]">
                                {t('hero.title')}
                            </h1>
                            <p className="text-xl lg:text-2xl text-slate-600 leading-relaxed max-w-xl mx-auto lg:mx-0 font-medium">
                                {t('hero.subtitle')}
                            </p>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs sm:max-w-md justify-center lg:justify-start mx-auto lg:mx-0">
                            <Link
                                href="/login"
                                className="group flex items-center justify-center gap-2 bg-blue-600 text-white px-8 py-5 rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/30 hover:-translate-y-1 active:scale-[0.98]"
                            >
                                {t('hero.cta_start')}
                                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                            </Link>
                            {t.has('hero.cta_demo') && (
                                <button
                                    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                                    className="flex items-center justify-center gap-2 bg-white text-slate-700 border border-slate-200 px-8 py-5 rounded-2xl font-bold text-lg hover:bg-slate-50 transition-all shadow-sm hover:shadow-md active:scale-95"
                                >
                                    {t('hero.cta_demo')}
                                </button>
                            )}
                        </div>
                    </div>

                    <div className="relative lg:h-[600px] flex items-center justify-center">
                        {/* Dashboard Mockup with Decorative Elements */}
                        <div className="relative w-full max-w-2xl transform lg:scale-110 lg:translate-x-12 animate-in fade-in slide-in-from-right-8 duration-1000">
                            <div className="absolute -inset-4 bg-gradient-to-tr from-blue-600/20 to-indigo-600/20 blur-3xl rounded-[3rem] opacity-50" />
                            <div className="relative bg-white rounded-[2rem] shadow-2xl border border-slate-200 overflow-hidden group">
                                <img 
                                    src="/dashboard-mockup.png" 
                                    alt="Klaaro Dashboard Mockup" 
                                    className="w-full h-auto transition-transform duration-700 group-hover:scale-[1.02]"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900/10 to-transparent pointer-events-none" />
                            </div>
                            
                            {/* Floating Stats or Badges for extra polish */}
                            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-2xl shadow-xl border border-slate-100 hidden sm:flex items-center gap-3 animate-bounce-slow">
                                <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center text-green-600">
                                    <CheckCircle2 className="w-6 h-6" />
                                </div>
                                <div>
                                    <p className="text-xs text-slate-400 font-bold uppercase">Factures</p>
                                    <p className="text-lg font-black text-slate-900">En règle</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="px-6 py-24 bg-slate-900 relative">
                <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-slate-50 to-transparent" />
                
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-3xl lg:text-5xl font-black text-white">{t('hero.cta_demo')}</h2>
                        <div className="h-1.5 w-24 bg-blue-600 mx-auto rounded-full" />
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Scan Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-blue-500/50 shadow-sm hover:shadow-blue-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-blue-600 rounded-3xl flex items-center justify-center mb-6 text-white transform group-hover:rotate-6 transition-transform">
                                <Scan className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.scan.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.scan.desc')}</p>
                        </div>

                        {/* Organize Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-indigo-500/50 shadow-sm hover:shadow-indigo-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-indigo-600 rounded-3xl flex items-center justify-center mb-6 text-white transform group-hover:-rotate-6 transition-transform">
                                <FolderHeart className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.organize.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.organize.desc')}</p>
                        </div>

                        {/* Export Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-green-500/50 shadow-sm hover:shadow-green-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-green-600 rounded-3xl flex items-center justify-center mb-6 text-white transform group-hover:rotate-6 transition-transform">
                                <Share className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.export.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.export.accountant_love')}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="px-6 py-20 bg-slate-900 border-t border-white/5 relative z-10">
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row justify-between items-center gap-12">
                        <div className="space-y-4 text-center md:text-left">
                            <div className="flex items-center justify-center md:justify-start gap-2">
                                <img src="/logo-klaaro.png" alt="Klaaro" className="w-10 h-10" />
                                <span className="text-2xl font-black text-white tracking-tighter">KLAARO</span>
                            </div>
                            <p className="text-slate-500 max-w-xs">
                                {t('hero.subtitle')}
                            </p>
                        </div>

                        <div className="flex flex-col items-center md:items-end gap-6 text-slate-400 font-medium">
                            <div className="flex gap-12">
                                <Link href="/legal/terms" className="hover:text-blue-500 transition-colors">
                                    {useTranslations('Legal.footer')('terms')}
                                </Link>
                                <Link href="/legal/privacy" className="hover:text-blue-500 transition-colors">
                                    {useTranslations('Legal.footer')('privacy')}
                                </Link>
                            </div>
                            <div className="text-sm">
                                © {new Date().getFullYear()} Klaaro. {useTranslations('Legal.footer')('all_rights_reserved')}
                            </div>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
