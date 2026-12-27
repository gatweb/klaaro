'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import LanguageSwitcher from '@/components/language-switcher';
import { ProPlusWaitlistModal } from '@/components/modals/ProPlusWaitlistModal';

export function SiteHeader() {
    const t = useTranslations('Landing.nav');
    return (
        <header className="border-b border-slate-200 bg-white">
            <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-5 sm:gap-7">
                <Link href="/" className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/logo-klaaro.png" alt="" className="h-8 w-auto" /> Klaaro
                </Link>
                <Link href="/demo" className="hidden text-sm font-medium text-slate-700 hover:text-slate-950 sm:block">{t('demo')}</Link>
                <Link href="/#pricing" className="hidden text-sm font-medium text-slate-700 hover:text-slate-950 sm:block">{t('pricing')}</Link>
                <Link href="/login" className="text-sm font-medium text-slate-700 hover:text-slate-950">{t('login')}</Link>
                <LanguageSwitcher />
            </div>
        </header>
    );
}

export function SiteFooter() {
    const t = useTranslations('Landing.footer');
    const tPrivacy = useTranslations('Legal.privacy');
    const [showWaitlist, setShowWaitlist] = useState(false);
    const link = 'hover:text-white';
    return (
        <footer className="bg-slate-900 text-slate-300">
            <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[2fr_1fr_1.4fr]">
                <div>
                    <p className="text-lg font-semibold text-white">Klaaro</p>
                    <p className="mt-2 max-w-xs">{t('tagline')}</p>
                    <a href="mailto:hello@klaaro.be" className="mt-4 inline-block text-white underline underline-offset-4">hello@klaaro.be</a>
                </div>
                <ul className="space-y-2.5">
                    <li><Link href="/demo" className={link}>{t('demo')}</Link></li>
                    <li><Link href="/#pricing" className={link}>{t('pricing')}</Link></li>
                    <li><Link href="/#faq" className={link}>{t('faq')}</Link></li>
                    <li><button type="button" onClick={() => setShowWaitlist(true)} className={link}>{t('waitlist')}</button></li>
                </ul>
                <ul className="space-y-2.5">
                    <li><Link href="/legal/terms" className={link}>{t('tos')}</Link></li>
                    <li><Link href="/legal/privacy" className={link}>{tPrivacy('title')}</Link></li>
                </ul>
            </div>
            <p className="mx-auto max-w-6xl border-t border-slate-700 px-5 py-6 text-sm text-slate-400">
                {t('copyright', { year: new Date().getFullYear() })}
            </p>
            <ProPlusWaitlistModal isOpen={showWaitlist} onClose={() => setShowWaitlist(false)} />
        </footer>
    );
}
