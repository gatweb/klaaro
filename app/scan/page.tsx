'use client'

import { useState, useRef } from 'react'
import { Camera, Upload, Loader2, CheckCircle, AlertCircle } from 'lucide-react'
import { InvoiceData } from '@/lib/mistral'
import { saveInvoice } from '@/app/actions/invoices'

export default function ScanPage() {
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [result, setResult] = useState<InvoiceData | null>(null)
    const [error, setError] = useState<string | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return

        setLoading(true)
        setError(null)
        setResult(null)

        const formData = new FormData()
        formData.append('file', file)

        try {
            const response = await fetch('/api/scan', {
                method: 'POST',
                body: formData,
            })

            if (!response.ok) throw new Error('Erreur lors de l\'analyse')

            const data = await response.json()
            setResult(data)
        } catch (err) {
            setError('Impossible d\'analyser la facture. Veuillez réessayer.')
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        if (!result) return
        setSaving(true)
        try {
            await saveInvoice(result)
            // Redirect happens in action
        } catch (err) {
            console.error(err)
            setError('Erreur lors de l\'enregistrement.')
            setSaving(false)
        }
    }

    return (
        <div className="p-4 h-full flex flex-col">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">Scanner</h1>

            {!result && !loading && (
                <div className="flex-1 flex flex-col gap-4">
                    <div className="flex-1 bg-slate-900 rounded-2xl flex flex-col items-center justify-center relative overflow-hidden group cursor-pointer"
                        onClick={() => fileInputRef.current?.click()}>
                        <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />
                        <Camera className="w-16 h-16 text-white mb-4 relative z-10 opacity-80" />
                        <p className="text-white font-medium relative z-10">Prendre une photo</p>
                    </div>

                    <button
                        onClick={() => fileInputRef.current?.click()}
                        className="bg-white border-2 border-dashed border-slate-300 rounded-xl p-6 flex flex-col items-center justify-center hover:bg-slate-50 hover:border-blue-400 transition-colors"
                    >
                        <Upload className="w-8 h-8 text-slate-400 mb-2" />
                        <span className="text-slate-600 font-medium">Importer un fichier</span>
                        <span className="text-slate-400 text-xs mt-1">PDF, JPG, PNG (Max 5MB)</span>
                    </button>

                    <input
                        type="file"
                        ref={fileInputRef}
                        className="hidden"
                        accept="image/*,.pdf"
                        onChange={handleFileSelect}
                    />
                </div>
            )}

            {loading && (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
                    <h3 className="text-lg font-semibold text-slate-900">Analyse en cours...</h3>
                    <p className="text-slate-500 max-w-xs mt-2">Notre IA extrait les données de votre facture. Cela peut prendre quelques secondes.</p>
                </div>
            )}

            {error && (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                    <div className="bg-red-50 p-4 rounded-full mb-4">
                        <AlertCircle className="w-12 h-12 text-red-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-slate-900">Erreur</h3>
                    <p className="text-slate-500 max-w-xs mt-2 mb-6">{error}</p>
                    <button
                        onClick={() => { setError(null); setResult(null); }}
                        className="bg-slate-900 text-white px-6 py-3 rounded-xl font-medium"
                    >
                        Réessayer
                    </button>
                </div>
            )}

            {result && (
                <div className="flex-1 overflow-y-auto">
                    <div className="bg-green-50 border border-green-100 p-4 rounded-xl mb-6 flex items-center gap-3">
                        <CheckCircle className="w-6 h-6 text-green-600" />
                        <div>
                            <p className="font-semibold text-green-900">Analyse terminée</p>
                            <p className="text-sm text-green-700">Vérifiez les données ci-dessous</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Fournisseur</label>
                            <p className="text-lg font-medium text-slate-900">{result.supplier_name || 'Non détecté'}</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Date</label>
                                <p className="font-medium text-slate-900">{result.invoice_date || '-'}</p>
                            </div>
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Monnaie</label>
                                <p className="font-medium text-slate-900">{result.currency || 'EUR'}</p>
                            </div>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total TTC</label>
                            <p className="text-3xl font-bold text-blue-600">{result.total_amount?.toFixed(2) || '0.00'}</p>
                        </div>

                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">TVA</label>
                            <p className="text-xl font-medium text-slate-900">{result.tax_amount?.toFixed(2) || '0.00'}</p>
                        </div>
                    </div>

                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="w-full mt-6 bg-blue-600 text-white py-4 rounded-xl font-bold text-lg shadow-lg shadow-blue-200 hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {saving && <Loader2 className="w-5 h-5 animate-spin" />}
                        {saving ? 'Enregistrement...' : 'Valider & Enregistrer'}
                    </button>
                    <button
                        onClick={() => { setResult(null); }}
                        className="w-full mt-2 text-slate-500 py-3 font-medium hover:text-slate-900"
                    >
                        Annuler
                    </button>
                </div>
            )}
        </div>
    )
}
