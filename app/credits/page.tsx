import { Coins, LogOut } from 'lucide-react'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function CreditsPage() {
    const supabase = await createClient()

    const signOut = async () => {
        'use server'
        const supabase = await createClient()
        await supabase.auth.signOut()
        return redirect('/login')
    }

    return (
        <div className="p-4 space-y-6">
            <header className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-slate-900">Crédits</h1>
            </header>

            <section className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-6 text-white shadow-xl shadow-blue-200">
                <div className="flex items-center gap-3 opacity-90 mb-2">
                    <Coins className="w-5 h-5" />
                    <span className="font-medium text-sm tracking-wide">Solde actuel</span>
                </div>
                <p className="text-4xl font-bold">3 <span className="text-lg opacity-80 font-normal">crédits</span></p>
            </section>

            <section className="space-y-4">
                <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
                    Recharger
                </h2>

                <div className="grid grid-cols-2 gap-4">
                    <button className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center transition-colors">
                        <span className="text-2xl font-bold text-slate-900 mb-1">10</span>
                        <span className="text-xs text-slate-500 font-medium">crédits</span>
                        <span className="mt-2 bg-slate-100 text-slate-900 text-xs font-bold px-2 py-1 rounded-md">9.99€</span>
                    </button>
                    <button className="bg-white hover:bg-slate-50 border border-slate-200 p-4 rounded-xl flex flex-col items-center justify-center transition-colors">
                        <span className="text-2xl font-bold text-slate-900 mb-1">50</span>
                        <span className="text-xs text-slate-500 font-medium">crédits</span>
                        <span className="mt-2 bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-md">39.99€</span>
                    </button>
                </div>
            </section>

            <form action={signOut}>
                <button className="w-full mt-4 flex items-center justify-center gap-2 text-red-600 font-medium p-4 hover:bg-red-50 rounded-xl transition-colors">
                    <LogOut className="w-5 h-5" />
                    Se déconnecter
                </button>
            </form>
        </div>
    )
}
