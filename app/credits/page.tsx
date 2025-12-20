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
            <h1 className="text-2xl font-bold text-slate-900">Mes Crédits</h1>

            <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-6 text-white text-center shadow-lg">
                <div className="bg-white/10 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 backdrop-blur-sm">
                    <Coins className="w-8 h-8 text-yellow-300" />
                </div>
                <p className="text-blue-100 text-sm font-medium mb-1">Solde actuel</p>
                <p className="text-5xl font-bold mb-2">{credits}</p>
                <p className="text-blue-200 text-xs">crédits disponibles</p>
            </div>

            <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">
                    Recharger
                </h2>

                <button className="w-full bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-blue-200 transition-colors group text-left">
                    <div className="bg-blue-50 p-3 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <Coins className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                        <p className="font-semibold text-slate-900">Pack Découverte</p>
                        <p className="text-sm text-slate-500">10 crédits pour 5€</p>
                    </div>
                    <div className="bg-slate-50 px-3 py-1 rounded-full text-sm font-bold text-slate-600 group-hover:bg-slate-100">
                        5€
                    </div>
                </button>

                <button className="w-full bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center gap-4 hover:border-blue-200 transition-colors group text-left">
                    <div className="bg-blue-50 p-3 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <CreditCard className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="flex-1">
                        <p className="font-semibold text-slate-900">Pack Pro</p>
                        <p className="text-sm text-slate-500">50 crédits pour 20€</p>
                    </div>
                    <div className="bg-slate-50 px-3 py-1 rounded-full text-sm font-bold text-slate-600 group-hover:bg-slate-100">
                        20€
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
