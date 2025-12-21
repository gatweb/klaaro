import { createClient } from '@/utils/supabase/server'
import { Coins, LogOut, CreditCard } from 'lucide-react'
import { redirect } from 'next/navigation'

export default async function CreditsPage() {
    const supabase = await createClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        redirect('/login')
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('credits')
        .eq('id', user.id)
        .single()

    const credits = profile?.credits ?? 0

    return (
        <div className="p-4 space-y-6">
            <h1 className="text-2xl font-extrabold text-brand-dark tracking-tight">Mes Crédits</h1>

            <div className="bg-gradient-to-br from-brand-primary to-brand-dark rounded-3xl p-8 text-white text-center shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full -mr-16 -mt-16 blur-2xl"></div>

                <div className="bg-white/10 w-20 h-20 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-md shadow-inner border border-white/10">
                    <Coins className="w-10 h-10 text-yellow-300 drop-shadow-md" />
                </div>
                <p className="text-blue-100 text-sm font-medium mb-2 uppercase tracking-wide">Solde actuel</p>
                <div className="flex items-baseline justify-center gap-1">
                    <span className="text-6xl font-black tracking-tighter">{credits}</span>
                    <span className="text-xl font-medium text-blue-200">crédits</span>
                </div>
            </div>

            <div className="space-y-3">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest pl-1">
                    Recharger
                </h2>

                <button className="glass-card w-full p-4 flex items-center gap-4 hover:border-brand-primary/30 transition-all group text-left active:scale-[0.99]">
                    <div className="bg-brand-light p-3 rounded-xl group-hover:bg-blue-100 transition-colors">
                        <Coins className="w-6 h-6 text-brand-primary" />
                    </div>
                    <div className="flex-1">
                        <p className="font-bold text-slate-900 group-hover:text-brand-primary transition-colors">Pack Découverte</p>
                        <p className="text-sm text-slate-500">10 crédits pour 5€</p>
                    </div>
                    <div className="bg-slate-50 px-4 py-1.5 rounded-full text-sm font-bold text-slate-700 group-hover:bg-brand-primary group-hover:text-white transition-all shadow-sm">
                        5 €
                    </div>
                </button>

                <button className="glass-card w-full p-4 flex items-center gap-4 hover:border-brand-primary/30 transition-all group text-left active:scale-[0.99]">
                    <div className="bg-brand-light p-3 rounded-xl group-hover:bg-blue-100 transition-colors">
                        <CreditCard className="w-6 h-6 text-brand-primary" />
                    </div>
                    <div className="flex-1">
                        <p className="font-bold text-slate-900 group-hover:text-brand-primary transition-colors">Pack Pro</p>
                        <p className="text-sm text-slate-500">50 crédits pour 20€</p>
                    </div>
                    <div className="bg-slate-50 px-4 py-1.5 rounded-full text-sm font-bold text-slate-700 group-hover:bg-brand-primary group-hover:text-white transition-all shadow-sm">
                        20 €
                    </div>
                </button>
            </div>

            <form action="/auth/signout" method="post" className="pt-8">
                <button className="w-full flex items-center justify-center gap-2 text-red-600 bg-red-50 py-3 rounded-xl font-medium hover:bg-red-100 transition-colors">
                    <LogOut className="w-5 h-5" />
                    Se déconnecter
                </button>
            </form>
        </div>
    )
}
