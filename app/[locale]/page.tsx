'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Check } from 'lucide-react';
import { clsx } from 'clsx';
import { Link } from '@/i18n/routing';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';

const PARTNERS = {
    Billit: '/partners/billit.svg',
    Accountable: '/partners/accountable.svg',
    Odoo: '/partners/odoo.png',
    Yuki: '/partners/yuki.svg',
    Horus: '/partners/horus.png',
};
const PLANS = ['free', 'pro', 'founder'] as const;
const STEPS = ['scan', 'check', 'export'] as const;

export default function LandingPage() {
    const t = useTranslations('Landing');
    const tPricing = useTranslations('Pricing');
    const [founderSeats, setFounderSeats] = useState<number | null>(null);

    useEffect(() => {
        fetch('/api/founder-seats')
            .then(res => (res.ok ? res.json() : null))
            .then(data => { if (typeof data?.remaining === 'number') setFounderSeats(data.remaining); })
            .catch(() => { /* le compteur est facultatif */ });
    }, []);

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <SiteHeader />

            <section className="border-b border-slate-200 bg-slate-50">
                <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-14 lg:grid-cols-2 lg:py-20">
                    <div>
                        <h1 className="font-serif text-[2.75rem] leading-[1.06] font-normal tracking-tight text-balance lg:text-6xl">{t('hero.title')}</h1>
                        <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">{t('hero.subtitle')}</p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link href="/demo" className="inline-flex min-h-12 items-center rounded-md bg-blue-700 px-6 font-semibold text-white transition-colors hover:bg-blue-800">
                                {t('hero.cta_demo')}
                            </Link>
                            <Link href="/login" className="inline-flex min-h-12 items-center rounded-md border border-slate-300 bg-white px-6 font-semibold transition-colors hover:border-slate-500">
                                {t('hero.cta_start')}
                            </Link>
                        </div>
                        <p className="mt-5 text-sm text-slate-500">{t('hero.note')}</p>
                    </div>
                    <HeroExample />
                </div>
            </section>

            <section className="mx-auto max-w-6xl px-5 py-16 lg:py-20">
                <h2 className="font-serif text-4xl font-normal tracking-tight">{t('features.title')}</h2>
                <ol className="mt-10 grid gap-10 md:grid-cols-3">
                    {STEPS.map(step => (
                        <li key={step} className="border-t-2 border-slate-900 pt-5">
                            <h3 className="text-xl font-semibold">{t(`features.${step}.title`)}</h3>
                            <p className="mt-2 leading-relaxed text-slate-600">{t(`features.${step}.desc`)}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="border-y border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-10 lg:flex-row lg:items-center lg:justify-between">
                    <p className="max-w-sm text-slate-600">{t('partners.title')}</p>
                    <ul className="flex flex-wrap items-center gap-x-10 gap-y-6">
                        {Object.entries(PARTNERS).map(([name, logo]) => (
                            <li key={name}>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img src={logo} alt={name} className="h-7 max-w-[110px] object-contain grayscale" />
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <section id="pricing" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-16 lg:py-20">
                <h2 className="font-serif text-4xl font-normal tracking-tight">{tPricing('title')}</h2>
                <p className="mt-3 text-lg text-slate-600">{tPricing('subtitle')}</p>
                <div className="mt-10 grid gap-px overflow-hidden rounded-lg border border-slate-300 bg-slate-300 md:grid-cols-3">
                    {PLANS.map(plan => {
                        const full = plan === 'founder' && founderSeats === 0;
                        return (
                            <div key={plan} className="flex flex-col bg-white p-7">
                                <h3 className="font-semibold">{tPricing(`plans.${plan}.name`)}</h3>
                                <p className="mt-3">
                                    <span className="font-serif text-4xl tracking-tight">{tPricing(`plans.${plan}.price`)}</span>
                                    <span className="text-slate-500">{tPricing(`plans.${plan}.period`)}</span>
                                </p>
                                <p className="mt-2 min-h-6 text-sm text-slate-500">
                                    {plan === 'founder' && founderSeats !== null &&
                                        (full ? t('founder.full') : t('founder.remaining', { count: founderSeats }))}
                                </p>
                                <ul className="mt-5 flex-1 space-y-3 text-slate-700">
                                    {(tPricing.raw(`plans.${plan}.features`) as string[]).map(feature => (
                                        <li key={feature} className="flex gap-3">
                                            <Check className="mt-1 h-4 w-4 shrink-0 text-blue-700" aria-hidden /> {feature}
                                        </li>
                                    ))}
                                </ul>
                                {full ? (
                                    <span className="mt-8 inline-flex min-h-11 items-center justify-center rounded-md bg-slate-200 px-5 font-semibold text-slate-600">{t('founder.full')}</span>
                                ) : (
                                    <Link
                                        href="/login"
                                        className={clsx(
                                            'mt-8 inline-flex min-h-11 items-center justify-center rounded-md px-5 font-semibold transition-colors',
                                            plan === 'pro' ? 'bg-blue-700 text-white hover:bg-blue-800' : 'border border-slate-300 hover:border-slate-500'
                                        )}
                                    >
                                        {tPricing(`plans.${plan}.cta`)}
                                    </Link>
                                )}
                            </div>
                        );
                    })}
                </div>
                <p className="mt-5 text-sm text-slate-500">{t('deduction')}</p>
            </section>

            <section id="faq" className="scroll-mt-6 border-t border-slate-200 bg-white">
                <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 lg:grid-cols-[1fr_2fr] lg:py-20">
                    <h2 className="font-serif text-4xl font-normal tracking-tight">{t('faq.title')}</h2>
                    <div className="border-t border-slate-300">
                        {(t.raw('faq.questions') as Array<{ q: string; a: string }>).map(({ q, a }) => (
                            <details key={q} className="border-b border-slate-300 py-5">
                                <summary className="cursor-pointer text-lg font-medium">{q}</summary>
                                <p className="mt-3 leading-relaxed text-slate-600">{a}</p>
                            </details>
                        ))}
                    </div>
                </div>
            </section>

            <SiteFooter />
        </div>
    );
}

/** La facture manuscrite de la démo, et ce que Klaaro en tire. */
function HeroExample() {
    const t = useTranslations('Landing.hero.example');
    const rows = ['supplier', 'number', 'vat', 'total'] as const;
    return (
        <div>
            <div className="mr-6 h-[300px] overflow-hidden bg-blue-700 p-4 sm:mr-20 sm:h-[340px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/demo/plombier.jpg" alt={t('alt')} width={900} height={1200} className="h-full w-full object-cover object-top" />
            </div>
            <div className="mt-4 ml-6 border-[3px] border-blue-700 bg-white px-5 pt-4 pb-3 sm:ml-20">
                <p className="font-semibold text-blue-700">{t('title')}</p>
                <dl className="mt-3 text-sm">
                    {rows.map(row => (
                        <div key={row} className="flex justify-between gap-4 border-t border-slate-200 py-2">
                            <dt className="text-slate-500">{t(`${row}.label`)}</dt>
                            <dd className="text-right font-medium">{t(`${row}.value`)}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </div>
    );
}
