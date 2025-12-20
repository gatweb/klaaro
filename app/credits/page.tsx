import { Coins, CreditCard } from 'lucide-react'

export default function CreditsPage() {
    return (
        <div className="p-4">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Crédits</h1>

            <div className="bg-gradient-to-br from-blue-600 to-blue-800 rounded-2xl p-6 text-white shadow-lg mb-8">
                <div className="flex items-start justify-between mb-8">
                    <div>
                        <p className="text-blue-100 text-sm font-medium mb-1">Solde actuel</p>
                        <p className="text-4xl font-bold">5</p>
                    </div>
                    <div className="bg-white/20 p-2 rounded-lg">
                        <Coins className="w-6 h-6 text-white" />
                    </div>
                </div>
                <p className="text-sm text-blue-100">
                    Utilisez vos crédits pour transformer vos factures papier en format digital légal.
                </p>
            </div>

            <h2 className="font-bold text-slate-900 mb-4">Recharger</h2>

            <div className="space-y-3">
                {[10, 50, 100].map((amount) => (
                    <button key={amount} className="w-full bg-white border border-slate-200 p-4 rounded-xl flex items-center justify-between hover:border-blue-500 hover:ring-1 hover:ring-blue-500 transition-all">
                        <div className="flex items-center gap-3">
                            <div className="bg-blue-50 p-2 rounded-full">
                                <Coins className="w-5 h-5 text-blue-600" />
                            </div>
                            <div className="text-left">
                                <p className="font-bold text-slate-900">{amount} Crédits</p>
                                <p className="text-xs text-slate-500">Pack standard</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900">€{amount * 0.5}</span>
                            <CreditCard className="w-4 h-4 text-slate-400" />
                        </div>
                    </button>
                ))}
            </div>
        </div>
    )
}
