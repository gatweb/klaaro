'use client';
import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Wallet, Sparkles, CheckCircle, AlertCircle, Loader2, LogOut, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { CREDITS_PRICING, SUBSCRIPTION_PRICING, getPack } from '@/lib/constants';
import { useRouter, useSearchParams } from 'next/navigation';
import { isAndroid } from '@/lib/utils';

export default function CreditsPage() {
    const t = useTranslations('Credits');
    const [credits, setCredits] = useState<number | null>(null);
    const [isPro, setIsPro] = useState(false);
    const [activePlan, setActivePlan] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [isAndroidDevice, setIsAndroidDevice] = useState(false);
    const supabase = createClient();
    const router = useRouter();
    const searchParams = useSearchParams();
    const isSuccess = searchParams.get('success') === 'true';
    const isCanceled = searchParams.get('canceled') === 'true';

    useEffect(() => {
        setIsAndroidDevice(isAndroid());
        async function fetchUserData() {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data } = await supabase
                    .from('profiles')
                    .select('credits, is_pro, active_plan')
                    .eq('id', user.id)
                    .single();
                setCredits(data?.credits ?? 0);
                setIsPro(data?.is_pro ?? false);
                setActivePlan(data?.active_plan ?? null);

                // TRACKING: GA4 Purchase Event
                if (isSuccess && typeof window !== 'undefined' && (window as any).gtag) {
                    const sessionId = searchParams.get('session_id');
                    (window as any).gtag('event', 'purchase', {
                        transaction_id: sessionId || `trans_${Date.now()}`,
                        value: 0, // Should ideally be passed from API or session
                        currency: 'EUR',
                        items: [{
                            item_id: 'payment_success',
                            item_name: 'Klaaro Credits/Subscription'
                        }]
                    });
                }
            }
        }
        fetchUserData();
    }, [isSuccess]);

    const handleBuy = async (packId: string) => {
        setLoading(true);
        try {
            const response = await fetch('/api/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ packId }),
            });

            const data = await response.json();

            if (data.url) {
                window.location.href = data.url;
            } else {
                toast.error(data.error || 'Impossible de lancer le paiement');
            }
        } catch (error) {
            console.error(error);
            toast.error('Erreur de connexion');
        } finally {
            setLoading(false);
        }
    };

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.refresh();
        router.push('/login');
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            {/* Header with Glassmorphism */}
            <div className="relative pt-12 pb-6 px-4 overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
                <header className="relative z-10 flex flex-col items-center text-center space-y-2">
                    <div className="p-3 bg-white/50 backdrop-blur-md rounded-2xl shadow-sm border border-white/50 inline-flex ring-1 ring-blue-100">
                        <Wallet className="h-8 w-8 text-blue-600" />
                    </div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                        {t('myCredits') || "Mes Crédits"}
                    </h1>
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-bold text-slate-900">
                                {isPro ? 'Illimités' : (credits !== null ? credits : '...')}
                            </span>
                            {!isPro && <span className="text-sm font-medium text-slate-500">crédits</span>}
                        </div>
                        {isPro && (
                            <div className="flex flex-col items-center gap-1">
                                <span className="bg-gradient-to-r from-amber-400 to-amber-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> PRO
                                </span>
                                {activePlan && (
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                        {getPack(activePlan)?.name || activePlan}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </header>
            </div>

            {/* Content */}
            <main className="px-4 space-y-6 max-w-lg mx-auto">

                {isSuccess && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3 animate-in slide-in-from-top-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                        <div>
                            <h3 className="font-semibold text-green-900">{t('success')}</h3>
                            <p className="text-sm text-green-700">{t('success_desc')}</p>
                        </div>
                    </div>
                )}

                {isCanceled && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start gap-3 animate-in slide-in-from-top-2">
                        <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 shrink-0" />
                        <div>
                            <h3 className="font-semibold text-yellow-900">{t('canceled')}</h3>
                            <p className="text-sm text-yellow-700">{t('canceled_desc')}</p>
                        </div>
                    </div>
                )}

                {isAndroidDevice && (
                    <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl flex items-start gap-3">
                        <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                        <p className="text-sm text-blue-800 font-medium">
                            Gérez votre abonnement et vos crédits depuis votre espace web sur <strong className="text-blue-900">https://klaaro.be</strong>
                        </p>
                    </div>
                )}

                {/* Subscriptions Section */}
                {!isAndroidDevice && (
                    <section className="space-y-3">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">Abonnements Illimités</h2>
                        <div className="grid gap-3">
                            {SUBSCRIPTION_PRICING.map((sub) => (
                                <button
                                    key={sub.id}
                                    onClick={() => handleBuy(sub.id)}
                                    disabled={loading || (isPro && activePlan === sub.id)}
                                    className={`group relative flex items-center justify-between p-4 bg-white hover:bg-slate-50 border rounded-2xl shadow-sm transition-all text-left w-full
                                        ${isPro && activePlan === sub.id ? 'border-amber-200 bg-amber-50/30' : 'border-slate-200 hover:border-blue-200'}
                                    `}
                                >
                                    <div className="flex items-center gap-4">
                                        <div className={`p-3 rounded-xl ${sub.interval === 'year' ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                                            <Sparkles className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-slate-900">{sub.name}</h3>
                                            <p className="text-sm text-slate-500">Scans illimités par IA</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="font-bold text-lg text-slate-900">
                                            {(sub.price / 100).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' })}
                                            <span className="text-[10px] text-slate-400">/{sub.interval === 'year' ? 'an' : 'mois'}</span>
                                        </span>
                                        {isPro && activePlan === sub.id ? (
                                            <span className="text-[10px] font-bold text-amber-600">PLAN ACTUEL</span>
                                        ) : (
                                            <span className="text-xs font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">Choisir &rarr;</span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                {/* Credits Section */}
                <section className="space-y-3">
                    <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">Recharge de crédits</h2>
                    <div className="grid gap-3">
                        {CREDITS_PRICING.map((pack) => (
                            <button
                                key={pack.id}
                                onClick={() => handleBuy(pack.id)}
                                disabled={loading || isAndroidDevice}
                                className={`group relative flex items-center justify-between p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all text-left w-full ${isAndroidDevice ? 'opacity-50 cursor-not-allowed' : ''}`}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-xl bg-slate-100 text-slate-600">
                                        <Wallet className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                                            {pack.name}
                                        </h3>
                                        <p className="text-sm text-slate-500">
                                            +{pack.credits} crédits
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end">
                                    <span className="font-bold text-lg text-slate-900">
                                        {(pack.price / 100).toLocaleString('fr-BE', { style: 'currency', currency: 'EUR' })}
                                    </span>
                                    {!isAndroidDevice && (
                                        <span className="text-xs font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                            {t('buyPack') || "Acheter"} &rarr;
                                        </span>
                                    )}
                                </div>
                            </button>
                        ))}
                    </div>
                </section>

                <div className="pt-4 flex justify-center">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-sm font-medium"
                    >
                        <LogOut className="h-4 w-4" />
                        {t('logout')}
                    </button>
                </div>

                <div className="text-center text-xs text-slate-400 px-8">
                    <p>{t('stripe_secure')}</p>
                    <p>{t('instant')}</p>
                </div>
            </main>
        </div>
    );
}
