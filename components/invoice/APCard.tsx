'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { PeppolProvider } from '@/config/peppol-providers';
import { ChevronDown, ChevronUp, ExternalLink, Rocket, Building2, CheckCircle2 } from 'lucide-react';
import { clsx } from 'clsx';

interface APCardProps {
    provider: PeppolProvider;
}

export function APCard({ provider }: APCardProps) {
    const t = useTranslations('Peppol.guide');
    const [showInstructions, setShowInstructions] = useState(false);

    const badgeColors = {
        orange: 'bg-orange-50 text-orange-600 border-orange-100',
        green: 'bg-green-50 text-green-600 border-green-100',
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        purple: 'bg-purple-50 text-purple-600 border-purple-100',
        slate: 'bg-slate-50 text-slate-600 border-slate-100'
    };

    // Helper to get translated array
    const instructions = t.raw(`partners.${provider.id}.instructions`) as string[];

    return (
        <div className={clsx(
            "bg-white border rounded-[2rem] overflow-hidden transition-all duration-300",
            provider.isRecommended ? "border-blue-200 shadow-lg shadow-blue-500/5" : "border-slate-100"
        )}>
            <div className="p-6 space-y-4">
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                        <div className={clsx(
                            "w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-xl",
                            provider.isRecommended ? "bg-blue-600" : "bg-slate-200 text-slate-400"
                        )}>
                            {provider.name[0]}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-bold text-slate-900">{provider.name}</h4>
                                {provider.badge && (
                                    <span className={clsx("px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border", badgeColors[provider.badge.color])}>
                                        {t(`partners.${provider.id}.badge`)}
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-500 font-medium">{t(`partners.${provider.id}.subtitle`)}</p>
                        </div>
                    </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed">
                    {t(`partners.${provider.id}.desc`)}
                </p>

                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-3 py-1.5 rounded-lg inline-block">
                    {t('priceLabel')} {t(`partners.${provider.id}.pricing`)}
                </div>

                <div className="flex gap-2">
                    <a 
                        href={provider.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 bg-slate-900 text-white py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                    >
                        {t('importIn', { name: provider.name })}
                        <ExternalLink className="w-4 h-4" />
                    </a>
                    <button 
                        onClick={() => setShowInstructions(!showInstructions)}
                        className="px-4 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors flex items-center justify-center"
                    >
                        {showInstructions ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            {/* Instructions Dropdown */}
            {showInstructions && (
                <div className="bg-slate-50 p-6 border-t border-slate-100 animate-in slide-in-from-top-2 duration-300">
                    <h5 className="font-bold text-slate-900 text-sm mb-4">{t('stepByStep')}</h5>
                    <ul className="space-y-3">
                        {instructions.map((step, idx) => (
                            <li key={idx} className="flex gap-3 text-sm text-slate-600">
                                <span className="flex-shrink-0 w-5 h-5 bg-white border border-slate-200 rounded-full flex items-center justify-center text-[10px] font-bold text-slate-400">
                                    {idx + 1}
                                </span>
                                {step}
                            </li>
                        ))}
                    </ul>
                    {provider.signupUrl && (
                        <div className="mt-6 pt-6 border-t border-slate-200/60">
                            <p className="text-xs text-slate-500 mb-2">{t(`partners.${provider.id}.signupText`)}</p>
                            <a 
                                href={provider.signupUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                            >
                                {t('createAccount')} <ExternalLink className="w-3 h-3" />
                            </a>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
