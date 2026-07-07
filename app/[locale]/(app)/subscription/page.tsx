'use client';
import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Wallet, Sparkles, CheckCircle, AlertCircle, Loader2, LogOut, ShieldCheck, ArrowRight, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { SUBSCRIPTION_PRICING, getPack } from '@/lib/constants';
import { useRouter, useSearchParams } from 'next/navigation';
import { isAndroid } from '@/lib/utils';

export default function SubscriptionPage() {
    const t = useTranslations('Credits');
    const [scansCount, setScansCount] = useState<number>(0);
    const [isPro, setIsPro] = useState(false);
    const [activePlan, setActivePlan] = useState<string | null>(null);
    const [founderSeatsRemaining, setFounderSeatsRemaining] = useState<number | null>(null);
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
                    .select('is_pro, active_plan')
                    .eq('id', user.id)
                    .single();
                setIsPro(data?.is_pro ?? false);
                setActivePlan(data?.active_plan ?? null);

                // Count scans this month
                const startOfMonth = new Date();
                startOfMonth.setDate(1);
                startOfMonth.setHours(0, 0, 0, 0);

                const { count: currentMonthScans } = await supabase
                    .from('peppol_logs')
                    .select('*', { count: 'exact', head: true })
                    .eq('user_id', user.id)
                    .eq('event_type', 'ocr_scan')
                    .gte('created_at', startOfMonth.toISOString());
                setScansCount(currentMonthScans || 0);

                // Fetch founder seats
                try {
                    const res = await fetch('/api/founder-seats');
                    const seatsData = await res.json();
                    setFounderSeatsRemaining(seatsData.remaining);
                } catch (err) {
                    console.error('Failed to fetch founder seats:', err);
                }

                // TRACKING: GA4 Purchase Event
                if (isSuccess && typeof window !== 'undefined' && (window as any).gtag) {
                    const sessionId = searchParams.get('session_id');
                    (window as any).gtag('event', 'purchase', {
                        transaction_id: sessionId || `trans_${Date.now()}`,
                        value: 0,
                        currency: 'EUR',
                        items: [{
                            item_id: 'payment_success',
                            item_name: 'Klaaro Subscription'
                        }]
                    });
                }
            }
        }
        fetchUserData();
    }, [isSuccess]);

    const handleBuy = async (packId: string) => {
        if (isAndroidDevice) return;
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

    const handlePortal = async () => {
        setLoading(true);
        try {
            const response = await fetch('/api/checkout/portal', {
                method: 'POST',
            });
            const data = await response.json();
            if (data.url) {
                window.location.href = data.url;
            } else {
                toast.error(data.error || 'Impossible d\'ouvrir le portail client');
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

    // Filter standard pricing plans
    const standardPlans = SUBSCRIPTION_PRICING.filter(sub => sub.id !== 'sub_founder_monthly');
    const founderPlan = SUBSCRIPTION_PRICING.find(sub => sub.id === 'sub_founder_monthly');

    return (
        <div className="min-h-screen bg-slate-50 pb-24">
            {/* Header */}
            <div className="relative pt-12 pb-6 px-4 overflow-hidden">
                <div className="absolute top-0 inset-x-0 h-40 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
                <header className="relative z-10 flex flex-col items-center text-center space-y-2">
                    <div className="p-3 bg-white/50 backdrop-blur-md rounded-2xl shadow-sm border border-white/50 inline-flex ring-1 ring-blue-100">
                        <Wallet className="h-8 w-8 text-blue-600" />
                    </div>
                    <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">
                        {t('myCredits')}
                    </h1>
                    <div className="flex flex-col items-center gap-2">
                        <div className="flex flex-col items-center gap-1">
                            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t('usageThisMonth')}</span>
                            <span className="text-3xl font-extrabold text-slate-900">
                                {isPro ? t('unlimitedScans') : t('scanCount', { count: scansCount })}
                            </span>
                            {!isPro && (
                                <div className="w-48 bg-slate-200 rounded-full h-2 mt-2">
                                    <div 
                                        className="bg-blue-600 h-2 rounded-full transition-all duration-500" 
                                        style={{ width: `${Math.min(100, (scansCount / 3) * 100)}%` }}
                                    />
                                </div>
                            )}
                        </div>
                        {isPro && (
                            <div className="flex flex-col items-center gap-1 mt-2">
                                <span className="bg-gradient-to-r from-amber-400 to-amber-600 text-white text-[10px] font-bold px-3 py-1 rounded-full shadow-sm flex items-center gap-1">
                                    <ShieldCheck className="w-3 h-3" /> {t('pro_badge')}
                                </span>
                                {activePlan && (
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                                        {t(`packs.${getPack(activePlan)?.nameKey}`) || activePlan}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </header>
            </div>

            <main className="px-4 space-y-6 max-w-lg mx-auto">
                {isSuccess && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3">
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
                    <div className="p-6 bg-blue-600 rounded-[2rem] shadow-xl shadow-blue-500/20 text-white space-y-4">
                        <div className="flex items-start gap-4">
                            <div className="p-3 bg-white/20 rounded-2xl">
                                <AlertCircle className="h-6 w-6 text-white" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-bold text-lg">Google Play Policy</h3>
                                <p className="text-sm text-blue-50 font-medium">
                                    {t('android.message', { url: 'https://klaaro.be' })}
                                </p>
                            </div>
                        </div>
                        <a 
                            href="https://klaaro.be" 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center justify-center gap-2 w-full py-4 bg-white text-blue-600 rounded-2xl font-black shadow-lg hover:bg-blue-50 transition-all active:scale-[0.98]"
                        >
                            {t('android.cta')}
                        </a>
                    </div>
                )}

                {/* Subscriptions Section */}
                {!isAndroidDevice && (
                    <section className="space-y-3">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">{t('subscriptions_title')}</h2>
                        <div className="grid gap-3">
                            {standardPlans.map((sub) => (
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
                                            <h3 className="font-semibold text-slate-900">{t(`packs.${sub.nameKey}`)}</h3>
                                            <p className="text-xs text-slate-400 font-medium">
                                                {sub.interval === 'year' ? t('pricingAnnualDesc') : t('unlimited_scans')}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="font-bold text-lg text-slate-900">
                                            {(sub.price / 100).toLocaleString(undefined, { style: 'currency', currency: 'EUR' })}
                                            <span className="text-[10px] text-slate-400">/{t(`periods.${sub.interval}`)}</span>
                                        </span>
                                        {isPro && activePlan === sub.id ? (
                                            <span className="text-[10px] font-bold text-amber-600">{t('current_plan')}</span>
                                        ) : (
                                            <span className="text-xs font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-0.5">
                                                {t('buyPack')} <ArrowRight className="w-3 h-3" />
                                            </span>
                                        )}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </section>
                )}

                {/* Founder Plan Section */}
                {!isAndroidDevice && founderPlan && (
                    <section className="space-y-3">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">{t('topup_title')}</h2>
                        <div className="grid gap-3">
                            <button
                                onClick={() => handleBuy(founderPlan.id)}
                                disabled={loading || (isPro && activePlan === founderPlan.id) || founderSeatsRemaining === 0}
                                className={`group relative flex items-center justify-between p-4 bg-white hover:bg-slate-50 border rounded-2xl shadow-sm transition-all text-left w-full
                                    ${isPro && activePlan === founderPlan.id ? 'border-amber-200 bg-amber-50/30' : 'border-slate-200 hover:border-blue-200'}
                                    ${founderSeatsRemaining === 0 ? 'opacity-65 cursor-not-allowed' : ''}
                                `}
                            >
                                <div className="flex items-center gap-4">
                                    <div className="p-3 rounded-xl bg-purple-100 text-purple-600">
                                        <Sparkles className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-slate-900">{t(`packs.${founderPlan.nameKey}`)}</h3>
                                        <div className="text-xs font-bold text-purple-600">
                                            {founderSeatsRemaining === null ? (
                                                'Chargement...'
                                            ) : founderSeatsRemaining === 0 ? (
                                                t('founderLimitBadgeFull')
                                            ) : (
                                                t('founderLimitBadge', { remaining: founderSeatsRemaining })
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col items-end">
                                    <span className="font-bold text-lg text-slate-900">
                                        {(founderPlan.price / 100).toLocaleString(undefined, { style: 'currency', currency: 'EUR' })}
                                        <span className="text-[10px] text-slate-400">/{t(`periods.${founderPlan.interval}`)}</span>
                                    </span>
                                    {isPro && activePlan === founderPlan.id ? (
                                        <span className="text-[10px] font-bold text-amber-600">{t('current_plan')}</span>
                                    ) : founderSeatsRemaining !== 0 ? (
                                        <span className="text-xs font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-all flex items-center gap-0.5">
                                            {t('buyPack')} <ArrowRight className="w-3 h-3" />
                                        </span>
                                    ) : null}
                                </div>
                            </button>
                        </div>
                    </section>
                )}

                {/* Billing Portal access */}
                {isPro && !isAndroidDevice && (
                    <button
                        onClick={handlePortal}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 p-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-2xl shadow-sm transition-all active:scale-[0.98]"
                    >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin text-slate-500" /> : <ExternalLink className="w-5 h-5 text-slate-500" />}
                        {t('billingPortalBtn')}
                    </button>
                )}

                <div className="pt-4 flex justify-center">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-xs font-medium"
                    >
                        <LogOut className="h-4 w-4" />
                        {t('logout')}
                    </button>
                </div>

                <div className="text-center text-xs text-slate-400 px-8 space-y-1">
                    <p>{t('stripe_secure')}</p>
                    <p>{t('instant')}</p>
                    <p className="font-semibold text-slate-500 pt-2">{t('deductibleDisclaimer')}</p>
                </div>
            </main>
        </div>
    );
}
