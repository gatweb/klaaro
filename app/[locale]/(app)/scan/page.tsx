'use client'

import { useState, useRef, ChangeEvent } from 'react'
import { Camera, Upload, Loader2, CheckCircle2, AlertCircle, Save, ArrowLeft, Building2, Calculator, Mail, Download, FileText, Plus, Trash2 } from 'lucide-react'
import { saveInvoice } from '@/app/actions/invoices'
import { sendInvoiceEmail } from '@/app/actions/email'
import { InvoiceData } from '@/lib/mistral'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { createClient } from '@/utils/supabase/client'
import { useEffect } from 'react'
import { InvoiceForm } from '@/components/invoice/invoice-form'
import { InvoicePreview } from '@/components/invoice/invoice-preview'

export default function ScanPage() {
    const [step, setStep] = useState<'scan' | 'edit' | 'preview'>('scan')
    const [isScanning, setIsScanning] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [result, setResult] = useState<InvoiceData | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)

    // Form State
    const [formData, setFormData] = useState<InvoiceData | null>(null)

    // UI Features State
    const [isB2B, setIsB2B] = useState(false)
    const [vatMode, setVatMode] = useState<'TTC' | 'HT'>('TTC') // Global invoice total mode
    const [itemsPriceMode, setItemsPriceMode] = useState<'HT' | 'TTC'>('HT') // Line items unit price mode
    const [isSaving, setIsSaving] = useState(false)

    // Email State
    const [showEmailModal, setShowEmailModal] = useState(false)
    const [emailTo, setEmailTo] = useState('')
    const [isSending, setIsSending] = useState(false)
    const [userProfile, setUserProfile] = useState<{ company_name?: string, address?: string, vat_number?: string, email?: string, is_pro?: boolean } | null>(null)

    useEffect(() => {
        const loadProfile = async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
                // Merge email from auth user if profile data exists or create object
                setUserProfile(data ? { ...data, email: user.email } : { email: user.email })
            }
        }
        loadProfile()
    }, [])

    const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        setIsScanning(true)
        setError(null)
        setResult(null)
        setFormData(null)

        const formData = new FormData()
        formData.append('file', file)

        try {
            const response = await fetch('/api/scan', {
                method: 'POST',
                body: formData,
            })

            const data = await response.json()

            if (!response.ok) {
                if (data.error === 'limit_reached') {
                    setError(data.message);
                    return;
                }
                throw new Error(data.error || 'Failed to scan invoice')
            }

            setResult(data)
            // Ensure items array exists
            setFormData({ ...data, items: data.items || [] })
            setStep('edit')
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Une erreur est survenue')
        } finally {
            setIsScanning(false)
        }
    }

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (!formData) return
        const { name, value } = e.target
        setFormData(prev => prev ? ({ ...prev, [name]: value }) : null)
    }

    const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (!formData) return
        const { name, value } = e.target
        const numValue = parseFloat(value)
        setFormData(prev => prev ? ({ ...prev, [name]: isNaN(numValue) ? 0 : numValue }) : null)
    }

    // --- LINE ITEMS MANAGEMENT ---
    const handleAddItem = () => {
        setFormData(prev => {
            if (!prev) return null
            const newItems = [...(prev.items || []), {
                description: '',
                quantity: 1,
                unit_price: 0,
                total: 0,
                tax_rate: 21
            }]
            return { ...prev, items: newItems }
        })
    }

    const handleItemChange = (index: number, field: keyof NonNullable<InvoiceData['items']>[0], value: any) => {
        setFormData(prev => {
            if (!prev) return null
            const newItems = [...(prev.items || [])]
            newItems[index] = { ...newItems[index], [field]: value }

            // Auto-calc total line if quantity or price changes
            if (field === 'quantity' || field === 'unit_price') {
                newItems[index].total = newItems[index].quantity * newItems[index].unit_price
            }

            return { ...prev, items: newItems }
        })
    }

    const handleRemoveItem = (index: number) => {
        setFormData(prev => {
            if (!prev) return null
            const newItems = [...(prev.items || [])]
            newItems.splice(index, 1)
            return { ...prev, items: newItems }
        })
    }

    const recalculateTotalFromItems = () => {
        if (!formData || !formData.items) return

        let totalExclTax = 0
        let totalTax = 0

        formData.items.forEach(item => {
            const qty = item.quantity || 0
            const price = item.unit_price || 0
            const rate = item.tax_rate || 21

            let lineTotalHT = 0
            let lineTax = 0

            if (itemsPriceMode === 'HT') {
                lineTotalHT = qty * price
                lineTax = lineTotalHT * (rate / 100)
            } else {
                // Price is TTC
                const lineTotalTTC = qty * price
                lineTotalHT = lineTotalTTC / (1 + rate / 100)
                lineTax = lineTotalTTC - lineTotalHT
            }

            totalExclTax += lineTotalHT
            totalTax += lineTax
        })

        setFormData(prev => prev ? ({
            ...prev,
            total_amount: parseFloat((totalExclTax + totalTax).toFixed(2)),
            tax_amount: parseFloat(totalTax.toFixed(2))
        }) : null)
    }
    // -----------------------------

    const applyVatRate = (rate: number) => {
        if (!formData) return

        let newTotal = 0
        let newTax = 0
        const baseAmount = formData.total_amount || 0

        if (vatMode === 'TTC') {
            newTotal = baseAmount
            newTax = baseAmount - (baseAmount / (1 + rate / 100))
        } else {
            newTax = baseAmount * (rate / 100)
            newTotal = baseAmount + newTax
        }

        setFormData(prev => prev ? ({
            ...prev,
            total_amount: parseFloat(newTotal.toFixed(2)),
            tax_amount: parseFloat(newTax.toFixed(2))
        }) : null)
    }

    const handleSave = async () => {
        if (!formData) return

        if (!formData.total_amount || formData.total_amount <= 0) {
            alert("Le montant total est obligatoire.")
            return
        }

        setIsSaving(true)
        try {
            await saveInvoice(formData)
            setStep('preview')
        } catch (e) {
            console.error(e)
            alert("Erreur lors de la sauvegarde.")
        } finally {
            setIsSaving(false)
        }
    }

    const handleSendEmail = async () => {
        if (!emailTo || !formData) return

        setIsSending(true)
        try {
            await sendInvoiceEmail(emailTo, formData, userProfile ? {
                name: userProfile.company_name || 'Client',
                address: userProfile.address,
                vat: userProfile.vat_number
            } : undefined)
            alert("Email envoyé avec succès !")
            setShowEmailModal(false)
        } catch (e) {
            alert("Erreur lors de l'envoi.")
        } finally {
            setIsSending(false)
        }
    }

    const downloadXml = () => {
        alert("Le fichier XML est disponible dans votre Tableau de Bord.")
    }

    // --- RENDER ---
    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden pb-24">
            {/* Background Gradients */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-40 -left-20 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 p-4 space-y-6">
                <header className="flex items-center gap-3">
                    <Link href="/" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </Link>
                    <h1 className="text-2xl font-bold text-slate-900">
                        {step === 'scan' ? 'Scanner' : step === 'edit' ? 'Vérification' : 'Aperçu'}
                    </h1>
                </header>

                {/* STEP 1: SCAN */}
                {step === 'scan' && (
                    <div className="space-y-6">
                        <div className="bg-brand-light border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-brand-primary mt-0.5" />
                            <div>
                                <p className="text-sm text-blue-800 font-medium">
                                    {userProfile?.is_pro ? 'Scan illimité (PRO)' : 'Coût du scan : 1 crédit'}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4">
                            <button
                                onClick={(e) => {
                                    e.preventDefault();
                                    fileInputRef.current?.click();
                                }}
                                className="bg-brand-primary text-white p-8 rounded-2xl shadow-xl shadow-blue-200/50 flex flex-col items-center gap-4 hover:bg-blue-700 transition-all active:scale-95 touch-manipulation group"
                                disabled={isScanning}
                            >
                                <div className="bg-white/20 p-4 rounded-full group-hover:bg-white/30 transition-colors">
                                    <Camera className="w-10 h-10" />
                                </div>
                                <span className="font-bold text-lg">Prendre une photo</span>
                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="image/*"
                                capture="environment"
                                onChange={handleFileUpload}
                            />
                        </div>
                    </div>
                )}

                {/* STEP 2: EDIT (Using Reusable Component) */}
                {step === 'edit' && formData && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <InvoiceForm
                            initialData={formData}
                            onSave={handleSave}
                        />
                    </div>
                )}

                {/* STEP 3: PREVIEW (Using Reusable Component) */}
                {step === 'preview' && formData && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                        <InvoicePreview data={formData} userProfile={userProfile} />

                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setShowEmailModal(true)}
                                className="col-span-2 bg-slate-900 text-white p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                            >
                                <Mail className="w-5 h-5" />
                                Envoyer par Email
                            </button>
                            <Link href="/" className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors">
                                <CheckCircle2 className="w-5 h-5" />
                                Terminer
                            </Link>
                            <button
                                onClick={downloadXml}
                                className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <FileText className="w-5 h-5" />
                                XML UBL
                            </button>
                        </div>
                    </div>
                )}

                {/* Email Modal */}
                {showEmailModal && (
                    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                        <div className="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
                            <h3 className="text-lg font-bold text-slate-900">Envoyer la facture</h3>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-slate-700">Email du destinataire</label>
                                <input
                                    type="email"
                                    value={emailTo}
                                    onChange={(e) => setEmailTo(e.target.value)}
                                    placeholder="client@exemple.com"
                                    className="w-full p-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none"
                                    autoFocus
                                />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button
                                    onClick={() => setShowEmailModal(false)}
                                    className="flex-1 p-3 rounded-xl font-medium text-slate-500 hover:bg-slate-50"
                                >
                                    Annuler
                                </button>
                                <button
                                    onClick={handleSendEmail}
                                    disabled={isSending || !emailTo}
                                    className="flex-1 bg-blue-600 text-white p-3 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50"
                                >
                                    {isSending ? 'Envoi...' : 'Envoyer'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {isScanning && (
                    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-4">
                        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                        <p className="font-medium text-slate-600 animate-pulse">Analyse intelligente en cours...</p>
                    </div>
                )}

                {error && (
                    <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p className="text-sm font-medium">{error}</p>
                    </div>
                )}
            </div>
        </div>
    )
}
