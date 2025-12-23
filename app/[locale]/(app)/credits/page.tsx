'use client';

import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';
import { BottomNav } from '@/components/bottom-nav';
import { useTranslations } from 'next-intl';
import { Wallet, Sparkles, CheckCircle, AlertCircle, Loader2, LogOut } from 'lucide-react';
import { CREDITS_PRICING, getPack } from '@/lib/constants';
import { useRouter, useSearchParams } from 'next/navigation';

export default function CreditsPage() {
    const t = useTranslations('Credits');
    const [credits, setCredits] = useState<number | null>(null);
    const [loading, setLoading] = useState(false);
    const supabase = createClient();
    const router = useRouter();
    const searchParams = useSearchParams();
    const isSuccess = searchParams.get('success') === 'true';
    const isCanceled = searchParams.get('canceled') === 'true';

    useEffect(() => {
        async function fetchCredits() {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                const { data } = await supabase
                    .from('profiles')
                    .select('credits')
                    .eq('id', user.id)
                    .single();
                setCredits(data?.credits ?? 0);
            }
        }
        fetchCredits();
    }, []);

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
                alert('Erreur: ' + (data.error || 'Impossible de lancer le paiement'));
            }
        } catch (error) {
            console.error(error);
            alert('Erreur de connexion');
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
                    <div className="flex items-baseline gap-1">
                        <span className="text-4xl font-bold text-slate-900">
                            {credits !== null ? credits : '...'}
                        </span>
                        <span className="text-sm font-medium text-slate-500">disponibles</span>
                    </div>
                </header>
            </div>

            {/* Content */}
            <main className="px-4 space-y-6 max-w-lg mx-auto">

                {isSuccess && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-xl flex items-start gap-3 animate-in slide-in-from-top-2">
                        <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                        <div>
                            <h3 className="font-semibold text-green-900">Paiement réussi !</h3>
                            <p className="text-sm text-green-700">Vos crédits ont été ajoutés à votre compte.</p>
                        </div>
                    </div>
                )}

                {isCanceled && (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-xl flex items-start gap-3 animate-in slide-in-from-top-2">
                        <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5 shrink-0" />
                        <div>
                            <h3 className="font-semibold text-yellow-900">Paiement annulé</h3>
                            <p className="text-sm text-yellow-700">Aucun montant n'a été débité.</p>
                        </div>
                    </div>
                )}

                <div className="grid gap-4">
                    {CREDITS_PRICING.map((pack) => (
                        <button
                            key={pack.id}
                            onClick={() => handleBuy(pack.id)}
                            disabled={loading}
                            className="group relative flex items-center justify-between p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl shadow-sm hover:shadow-md hover:border-blue-200 transition-all text-left w-full"
                        >
                            {/* Popular Badge for middle pack */}
                            {pack.id === 'pack_50' && (
                                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-[10px] uppercase font-bold px-3 py-0.5 rounded-full shadow-sm">
                                    Populaire
                                </div>
                            )}

                            <div className="flex items-center gap-4">
                                <div className={`p-3 rounded-xl ${pack.id === 'pack_100' ? 'bg-indigo-50 text-indigo-600' :
                                    pack.id === 'pack_50' ? 'bg-blue-50 text-blue-600' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                    <Sparkles className="h-6 w-6" />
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
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
                                ) : (
                                    <span className="text-xs font-medium text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity">
                                        Acheter &rarr;
                                    </span>
                                )}
                            </div>
                        </button>
                    ))}
                </div>

                <div className="pt-4 flex justify-center">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-2 text-slate-400 hover:text-red-500 transition-colors text-sm font-medium"
                    >
                        <LogOut className="h-4 w-4" />
                        Se déconnecter
                    </button>
                </div>

                <div className="text-center text-xs text-slate-400 px-8">
                    <p>Paiement sécurisé par Stripe.</p>
                    <p>Les crédits sont ajoutés instantanément après validation.</p>
                </div>
            </main>

            <BottomNav />
        </div>
    );
}
