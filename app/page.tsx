
import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export const dynamic = 'force-static'

export default function LandingPage() {
    return (
        <div className="flex flex-col min-h-screen">
            {/* Hero Section */}
            <section className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-8 pt-20 pb-12">
                <div className="space-y-4 max-w-lg mx-auto">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold uppercase tracking-wide border border-blue-100">
                        <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse"></span>
                        Nouveau en Belgique
                    </div>
                    <h1 className="text-4xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
                        La comptabilité <br />
                        <span className="text-blue-600">tient dans votre poche.</span>
                    </h1>
                    <p className="text-lg text-slate-600 leading-relaxed max-w-md mx-auto">
                        Scannez vos factures, générez des fichiers UBL/Peppol et envoyez-les à votre comptable en 1 clic.
                        Spécialement conçu pour les indépendants belges.
                    </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 w-full max-w-xs sm:max-w-md justify-center">
                    <Link
                        href="/login"
                        className="flex items-center justify-center gap-2 bg-blue-600 text-white px-6 py-3.5 rounded-full font-bold text-lg hover:bg-blue-700 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                    >
                        Commencer
                        <ArrowRight className="w-5 h-5" />
                    </Link>
                    <Link
                        href="/login"
                        className="flex items-center justify-center gap-2 bg-white text-slate-700 border border-slate-200 px-6 py-3.5 rounded-full font-bold text-lg hover:bg-slate-50 transition-all"
                    >
                        Se connecter
                    </Link>
                </div>
            </section>

            {/* Features Preview */}
            <section className="bg-slate-50 py-16 px-6">
                <div className="max-w-md mx-auto space-y-8">
                    <h3 className="text-center font-bold text-slate-900 text-xl">Pourquoi choisir Klaaro ?</h3>
                    <div className="space-y-4">
                        {[
                            "Scan IA instantané (Mistral AI)",
                            "Compatible Peppol & UBL 2.1",
                            "Gestion facile des dépenses",
                            "Export comptable automatisé",
                        ].map((feature, i) => (
                            <div key={i} className="flex items-center gap-3 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                                <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0" />
                                <span className="font-medium text-slate-700">{feature}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </section>
        </div>
    )
}
