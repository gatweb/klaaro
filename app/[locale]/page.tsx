'use client';

import { Link } from '@/i18n/routing';
import { ArrowRight, CheckCircle2, Scan, Camera, Shield, Send, ChevronDown, Plus, FileText } from 'lucide-react';
import { useTranslations } from 'next-intl';
import LanguageSwitcher from '@/components/language-switcher';
import { clsx } from 'clsx';
import { useState, useEffect } from 'react';
import { ProPlusWaitlistModal } from '@/components/modals/ProPlusWaitlistModal';

export default function LandingPage() {
    const t = useTranslations('Landing');
    const tPrivacy = useTranslations('Legal.privacy');
    const tLegalFooter = useTranslations('Legal.footer');
    const [showWaitlist, setShowWaitlist] = useState(false);
    const [founderSeatsRemaining, setFounderSeatsRemaining] = useState<number | null>(null);

    useEffect(() => {
        async function fetchSeats() {
            try {
                const res = await fetch('/api/founder-seats');
                const data = await res.json();
                setFounderSeatsRemaining(data.remaining);
            } catch (err) {
                console.error('Failed to fetch founder seats:', err);
            }
        }
        fetchSeats();
    }, []);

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
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-slate-600 text-xs font-bold uppercase tracking-wider mb-4">
                                {t('badge')}
                            </div>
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

                        <div className="pt-8 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs font-medium text-slate-500">
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-blue-500" />
                                {t('trust.europe')}
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                                {t('trust.gdpr')}
                            </div>
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-green-500" />
                                {t('trust.peppol')}
                            </div>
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
                                    <p className="text-xs text-slate-400 font-bold uppercase">{t('hero.mockup.label')}</p>
                                    <p className="text-lg font-black text-slate-900">{t('hero.mockup.status')}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Partners Section */}
            <section className="py-20 bg-white relative border-y border-slate-100">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="text-center mb-12">
                        <h2 className="text-2xl font-bold text-slate-900 mb-4">{t('partners.title')}</h2>
                        <p className="text-slate-500 max-w-2xl mx-auto">
                            {t('partners.subtitle')}
                        </p>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-8 items-center justify-center opacity-70 hover:opacity-100 transition-opacity duration-500">
                        {Object.entries({
                            'Billit': '/partners/billit.svg',
                            'Accountable': '/partners/accountable.svg',
                            'Odoo': '/partners/odoo.png',
                            'Yuki': '/partners/yuki.svg',
                            'Horus': '/partners/horus.png'
                        }).map(([partner, logoUrl]) => (
                            <div key={partner} className="flex items-center justify-center grayscale hover:grayscale-0 transition-all duration-300 group relative cursor-help">
                                <img src={logoUrl} alt={partner} className="max-h-8 max-w-[120px] object-contain opacity-60 group-hover:opacity-100 transition-all" />
                                
                                {/* Tooltip */}
                                <div className="absolute -bottom-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 text-white text-xs px-3 py-1.5 rounded whitespace-nowrap pointer-events-none z-10">
                                    {t('partners.tooltip', { partner })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Features Grid */}
            <section id="features" className="px-6 py-24 bg-slate-900 relative">
                <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-slate-50 to-transparent" />
                
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-3xl lg:text-5xl font-black text-white">{t('features.title')}</h2>
                        <div className="h-1.5 w-24 bg-blue-600 mx-auto rounded-full" />
                    </div>

                    <div className="grid md:grid-cols-3 gap-8">
                        {/* Scan Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-blue-500/50 shadow-sm hover:shadow-blue-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-blue-600/20 text-blue-400 rounded-3xl flex items-center justify-center mb-6 transform group-hover:scale-110 transition-transform">
                                <Scan className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.scan.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.scan.desc')}</p>
                        </div>

                        {/* Organize / UBL Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-indigo-500/50 shadow-sm hover:shadow-indigo-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-indigo-600/20 text-indigo-400 rounded-3xl flex items-center justify-center mb-6 transform group-hover:scale-110 transition-transform">
                                <Shield className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.organize.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.organize.desc')}</p>
                        </div>

                        {/* Export / Send Feature */}
                        <div className="group bg-slate-800/50 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/10 hover:border-green-500/50 shadow-sm hover:shadow-green-500/10 transition-all duration-300">
                            <div className="w-16 h-16 bg-green-600/20 text-green-400 rounded-3xl flex items-center justify-center mb-6 transform group-hover:scale-110 transition-transform">
                                <Send className="w-8 h-8" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-4">{t('features.export.title')}</h3>
                            <p className="text-slate-400 leading-relaxed text-lg">{t('features.export.accountant_love')}</p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Pricing Section */}
            <section id="pricing" className="px-6 py-24 bg-slate-50 relative">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-3xl lg:text-5xl font-black text-slate-900">{useTranslations('Pricing')('title')}</h2>
                        <p className="text-slate-500 text-lg max-w-2xl mx-auto">{useTranslations('Pricing')('subtitle')}</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8 items-stretch">
                        {['free', 'pro', 'founder'].map((planKey) => {
                            const features = useTranslations('Pricing').raw(`plans.${planKey}.features`) as string[];
                            const isPro = planKey === 'pro';
                            const isFounder = planKey === 'founder';

                            return (
                                <div 
                                    key={planKey}
                                    className={clsx(
                                        "relative p-8 rounded-[2.5rem] border flex flex-col h-full transition-all duration-300",
                                        isPro 
                                            ? "bg-white border-blue-200 shadow-xl shadow-blue-500/10 scale-105 z-10" 
                                            : isFounder
                                                ? "bg-white border-purple-200 shadow-lg shadow-purple-500/5 ring-2 ring-purple-500/20"
                                                : "bg-white/50 border-slate-200"
                                    )}
                                >
                                    {isPro && (
                                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                                            {useTranslations('Pricing')('plans.pro.popular')}
                                        </div>
                                    )}
                                    {isFounder && (
                                        <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-purple-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest whitespace-nowrap shadow-md">
                                            {founderSeatsRemaining !== null && founderSeatsRemaining === 0 
                                                ? "Complet !" 
                                                : `Il reste ${founderSeatsRemaining ?? '...'} places !`}
                                        </div>
                                    )}

                                    <div className="mb-8">
                                        <h3 className="text-xl font-bold text-slate-900 mb-2">{useTranslations('Pricing')(`plans.${planKey}.name`)}</h3>
                                        <div className="flex items-baseline gap-1">
                                            <span className="text-4xl font-black text-slate-900">{useTranslations('Pricing')(`plans.${planKey}.price`)}</span>
                                            <span className="text-slate-500 font-medium">{useTranslations('Pricing')(`plans.${planKey}.period`)}</span>
                                        </div>
                                    </div>

                                    <ul className="space-y-4 mb-8 flex-1">
                                        {features.map((feature, idx) => (
                                            <li key={idx} className="flex items-start gap-3 text-slate-600 text-sm">
                                                <CheckCircle2 className={clsx("w-5 h-5 shrink-0", isFounder ? "text-purple-500" : "text-blue-500")} />
                                                {feature}
                                            </li>
                                        ))}
                                    </ul>

                                    <Link
                                        href={isFounder && founderSeatsRemaining === 0 ? '#' : '/login'}
                                        className={clsx(
                                            "w-full py-4 rounded-xl font-bold text-center transition-all block",
                                            isPro 
                                                ? "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20" 
                                                : isFounder
                                                    ? founderSeatsRemaining === 0
                                                        ? "bg-slate-300 text-slate-500 cursor-not-allowed pointer-events-none"
                                                        : "bg-purple-600 text-white hover:bg-purple-700 shadow-lg shadow-purple-500/20"
                                                    : "bg-slate-900 text-white hover:bg-slate-800"
                                        )}
                                    >
                                        {useTranslations('Pricing')(`plans.${planKey}.cta`)}
                                    </Link>
                                </div>
                            );
                        })}
                    </div>

                    <div className="text-center mt-12">
                        <p className="text-sm font-semibold text-slate-500 tracking-wide bg-slate-100 border border-slate-200 rounded-full px-6 py-2.5 inline-block">
                            💡 Abonnement déductible à 120% en Belgique (à confirmer avec votre comptable)
                        </p>
                    </div>
                </div>
            </section>

            {/* FAQ Section */}
            <section className="px-6 py-24 bg-white relative border-t border-slate-100">
                <div className="max-w-3xl mx-auto">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-3xl lg:text-4xl font-black text-slate-900">{t('faq.title')}</h2>
                    </div>

                    <div className="space-y-6">
                        {(t.raw('faq.questions') as Array<{q: string, a: string}>).map((faq, idx) => (
                            <div key={idx} className="p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:border-slate-200 transition-colors">
                                <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-start gap-3">
                                    <div className="mt-1 w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                        <Plus className="w-3 h-3" />
                                    </div>
                                    {faq.q}
                                </h3>
                                <p className="text-slate-600 leading-relaxed ml-8">{faq.a}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <ProPlusWaitlistModal 
                isOpen={showWaitlist} 
                onClose={() => setShowWaitlist(false)} 
            />

            {/* Footer */}
            <footer className="px-6 py-20 bg-slate-900 border-t border-white/5 relative z-10">
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mb-16">
                        {/* Colonne 1 — Klaaro */}
                        <div className="space-y-4">
                            <div className="flex items-center gap-2">
                                <img src="/logo-klaaro.png" alt="Klaaro" className="w-10 h-10" />
                                <span className="text-2xl font-black text-white tracking-tighter">KLAARO</span>
                            </div>
                            <p className="text-slate-400">
                                {t('footer.tagline')}
                            </p>
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-sm font-medium mt-4">
                                {t('footer.made_in')}
                            </div>
                        </div>

                        {/* Colonne 2 — Produit */}
                        <div className="space-y-4">
                            <h4 className="text-white font-bold text-lg">{t('footer.product')}</h4>
                            <ul className="space-y-3">
                                <li>
                                    <button onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth' })} className="text-slate-400 hover:text-white transition-colors">{t('footer.pricing')}</button>
                                </li>
                                <li>
                                    <button onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })} className="text-slate-400 hover:text-white transition-colors">{t('footer.demo')}</button>
                                </li>
                                <li>
                                    <button onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })} className="text-slate-400 hover:text-white transition-colors">{t('footer.faq')}</button>
                                </li>
                                <li>
                                    <button onClick={() => setShowWaitlist(true)} className="text-slate-400 hover:text-white transition-colors">{t('footer.waitlist')}</button>
                                </li>
                            </ul>
                        </div>

                        {/* Colonne 3 — Légal */}
                        <div className="space-y-4">
                            <h4 className="text-white font-bold text-lg">{t('footer.legal_contact')}</h4>
                            <ul className="space-y-3 text-slate-400">
                                <li><Link href="/legal/terms" className="hover:text-white transition-colors">{t('footer.tos')}</Link></li>
                                <li><Link href="/legal/terms" className="hover:text-white transition-colors">{t('footer.sales_terms')}</Link></li>
                                <li><Link href="/legal/privacy" className="hover:text-white transition-colors">{tPrivacy('title')}</Link></li>
                                <li><Link href="/legal/terms" className="hover:text-white transition-colors">{t('footer.mentions')}</Link></li>
                                <li className="pt-2"><a href="mailto:hello@klaaro.be" className="text-blue-400 hover:text-blue-300 transition-colors">hello@klaaro.be</a></li>
                            </ul>
                        </div>
                    </div>

                    <div className="pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-slate-500">
                        <div>
                            {t('footer.copyright', { year: new Date().getFullYear() })}
                        </div>
                        <div>
                            {tLegalFooter('all_rights_reserved')}
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
