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
    const [userProfile, setUserProfile] = useState<{ company_name?: string, address?: string, vat_number?: string, email?: string } | null>(null)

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
                                <p className="text-sm text-blue-800 font-medium">Coût du scan : 1 crédit</p>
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

                {/* STEP 2: EDIT */}
                {step === 'edit' && formData && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full w-fit border border-green-100">
                            <CheckCircle2 className="w-5 h-5" />
                            <span className="font-bold text-sm">Analyse terminée</span>
                        </div>

                        <div className="glass-card overflow-hidden">
                            <div className="bg-slate-50/50 border-b border-slate-100 px-4 py-3 flex justify-between items-center">
                                <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">Détails</h2>
                                <button
                                    onClick={() => setIsB2B(!isB2B)}
                                    className={cn(
                                        "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                                        isB2B ? "bg-blue-100 text-blue-700 ring-2 ring-blue-500 ring-offset-1" : "bg-slate-200 text-slate-500"
                                    )}
                                >
                                    <Building2 className="w-3 h-3" />
                                    Mode B2B {isB2B ? 'ON' : 'OFF'}
                                </button>
                            </div>

                            <div className="p-4 space-y-4">
                                <div className="space-y-1">
                                    <label htmlFor="supplier_name" className="text-xs font-semibold text-slate-500 uppercase">Fournisseur</label>
                                    <input
                                        type="text"
                                        id="supplier_name"
                                        name="supplier_name"
                                        value={formData.supplier_name || ''}
                                        onChange={handleInputChange}
                                        className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none font-medium text-slate-900"
                                        placeholder="Nom du fournisseur"
                                    />
                                </div>

                                {isB2B && (
                                    <div className="space-y-4 pl-3 border-l-2 border-blue-100 animate-in fade-in slide-in-from-left-2">
                                        <div className="space-y-1">
                                            <label htmlFor="supplier_address" className="text-xs font-semibold text-slate-500 uppercase">Adresse</label>
                                            <input
                                                type="text"
                                                id="supplier_address"
                                                name="supplier_address"
                                                value={formData.supplier_address || ''}
                                                onChange={handleInputChange}
                                                className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                                placeholder="Rue, Ville, CP"
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-1">
                                                <label htmlFor="supplier_vat" className="text-xs font-semibold text-slate-500 uppercase">TVA</label>
                                                <input
                                                    type="text"
                                                    id="supplier_vat"
                                                    name="supplier_vat"
                                                    value={formData.supplier_vat || ''}
                                                    onChange={handleInputChange}
                                                    className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                                    placeholder="BE0..."
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label htmlFor="supplier_phone" className="text-xs font-semibold text-slate-500 uppercase">Tél</label>
                                                <input
                                                    type="text"
                                                    id="supplier_phone"
                                                    name="supplier_phone"
                                                    value={formData.supplier_phone || ''}
                                                    onChange={handleInputChange}
                                                    className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <label htmlFor="invoice_date" className="text-xs font-semibold text-slate-500 uppercase">Date</label>
                                        <input
                                            type="date"
                                            id="invoice_date"
                                            name="invoice_date"
                                            value={formData.invoice_date || ''}
                                            onChange={handleInputChange}
                                            className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-slate-900"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label htmlFor="invoice_number" className="text-xs font-semibold text-slate-500 uppercase">N° Facture</label>
                                        <input
                                            type="text"
                                            id="invoice_number"
                                            name="invoice_number"
                                            value={formData.invoice_number || ''}
                                            onChange={handleInputChange}
                                            className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-slate-900"
                                        />
                                    </div>
                                </div>

                                {/* ITEMS EDITOR */}
                                <div className="space-y-3">
                                    <div className="flex justify-between items-center">
                                        <label className="text-xs font-semibold text-slate-500 uppercase">Articles / Services</label>
                                        <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                                            <button
                                                onClick={() => setItemsPriceMode('HT')}
                                                className={cn("px-2 py-0.5 text-[10px] font-bold rounded transition-colors", itemsPriceMode === 'HT' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400")}
                                            >
                                                Prix HT
                                            </button>
                                            <button
                                                onClick={() => setItemsPriceMode('TTC')}
                                                className={cn("px-2 py-0.5 text-[10px] font-bold rounded transition-colors", itemsPriceMode === 'TTC' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400")}
                                            >
                                                Prix TTC
                                            </button>
                                        </div>
                                        <button
                                            onClick={handleAddItem}
                                            className="text-blue-600 p-1 rounded hover:bg-blue-50 transition-colors"
                                        >
                                            <Plus className="w-5 h-5" />
                                        </button>
                                    </div>
                                    <div className="space-y-3">
                                        {formData.items?.map((item, idx) => (
                                            <div key={idx} className="bg-slate-50 p-3 rounded-xl space-y-2 border border-slate-100">
                                                <div className="flex gap-2">
                                                    <input
                                                        placeholder="Description"
                                                        value={item.description}
                                                        onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                                                        className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-sm"
                                                    />
                                                    <button
                                                        onClick={() => handleRemoveItem(idx)}
                                                        className="text-red-500 p-2 hover:bg-red-50 rounded-lg"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-4 gap-2">
                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase text-slate-400">Qté</span>
                                                        <input
                                                            type="number"
                                                            value={Number.isNaN(item.quantity) ? '' : item.quantity}
                                                            onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value))}
                                                            className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase text-slate-400">P.U. HT</span>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            value={Number.isNaN(item.unit_price) ? '' : item.unit_price}
                                                            onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value))}
                                                            className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center"
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase text-slate-400">TVA %</span>
                                                        <select
                                                            value={item.tax_rate || 21}
                                                            onChange={(e) => handleItemChange(idx, 'tax_rate', parseFloat(e.target.value))}
                                                            className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center appearance-none"
                                                        >
                                                            <option value="0">0%</option>
                                                            <option value="6">6%</option>
                                                            <option value="12">12%</option>
                                                            <option value="21">21%</option>
                                                        </select>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="text-[10px] uppercase text-slate-400">Total HT</span>
                                                        <input
                                                            type="number"
                                                            disabled
                                                            value={(item.total || 0).toFixed(2)}
                                                            className="w-full p-1.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-center font-bold text-slate-500"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                        {(!formData.items || formData.items.length === 0) && (
                                            <p className="text-center text-sm text-slate-400 py-2 italic">Aucun article détecté.</p>
                                        )}
                                    </div>
                                    <button
                                        onClick={recalculateTotalFromItems}
                                        className="w-full py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors"
                                    >
                                        Recalculer Total Facture depuis les Lignes
                                    </button>
                                </div>

                                {/* VAT Calculator */}
                                <div className="bg-slate-50 rounded-xl p-3 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2 text-slate-500">
                                            <Calculator className="w-4 h-4" />
                                            <span className="text-xs font-bold uppercase">Assistant TVA</span>
                                        </div>
                                        <div className="flex bg-white rounded-lg p-1 border border-slate-200">
                                            <button
                                                onClick={() => setVatMode('HT')}
                                                className={cn("px-2 py-1 text-[10px] font-bold rounded transition-colors", vatMode === 'HT' ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100")}
                                            >
                                                HT
                                            </button>
                                            <button
                                                onClick={() => setVatMode('TTC')}
                                                className={cn("px-2 py-1 text-[10px] font-bold rounded transition-colors", vatMode === 'TTC' ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100")}
                                            >
                                                TTC
                                            </button>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-slate-500 uppercase">Total {vatMode === 'TTC' ? '(TTC)' : '(HT Calculé)'}</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    name="total_amount"
                                                    value={formData.total_amount || ''}
                                                    onChange={handleAmountChange}
                                                    className="w-full p-2 pl-8 rounded-lg border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none font-bold text-slate-900 bg-white"
                                                />
                                                <span className="absolute left-3 top-2 text-slate-400">€</span>
                                            </div>
                                        </div>
                                        <div className="space-y-1">
                                            <label className="text-xs font-semibold text-slate-500 uppercase">TVA</label>
                                            <div className="relative">
                                                <input
                                                    type="number"
                                                    step="0.01"
                                                    name="tax_amount"
                                                    value={formData.tax_amount || ''}
                                                    onChange={handleAmountChange}
                                                    className="w-full p-2 pl-8 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-slate-900 bg-white"
                                                />
                                                <span className="absolute left-3 top-2 text-slate-400">€</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex gap-2 justify-end">
                                        {[6, 12, 21].map((rate) => (
                                            <button
                                                key={rate}
                                                onClick={() => applyVatRate(rate)}
                                                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:border-blue-400 hover:text-blue-600 transition-colors"
                                            >
                                                {rate}%
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={handleSave}
                            disabled={isSaving}
                            className="w-full bg-brand-primary text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-200/50 flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-70 active:scale-95"
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Enregistrement...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Valider & Enregistrer
                                </>
                            )}
                        </button>
                    </div>
                )}

                {/* STEP 3: PREVIEW */}
                {step === 'preview' && formData && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
                        <div className="bg-white p-8 shadow-xl border border-slate-200 text-slate-800 text-sm font-mono relative">
                            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-purple-500" />

                            {/* Invoice Header */}
                            <div className="flex justify-between items-start mb-8">
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900 uppercase tracking-widest">Facture</h2>
                                    <p className="text-slate-500 mt-1">#{formData.invoice_number}</p>
                                </div>
                                <div className="text-right">
                                    <p className="font-bold">{formData.supplier_name}</p>
                                    {formData.supplier_address && <p className="text-xs text-slate-500 max-w-[150px] ml-auto">{formData.supplier_address}</p>}
                                    {formData.supplier_vat && <p className="text-xs text-slate-500">{formData.supplier_vat}</p>}
                                    {formData.supplier_phone && <p className="text-xs text-slate-500">{formData.supplier_phone}</p>}
                                </div>
                            </div>

                            {/* Date */}
                            <div className="mb-4 p-4 bg-slate-50 rounded-lg flex justify-between">
                                <span className="text-slate-500 uppercase text-xs font-bold">Date d'émission</span>
                                <span className="font-bold">{formData.invoice_date}</span>
                            </div>

                            {/* Items Table */}
                            <div className="mb-8 overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                                            <th className="py-2">Description</th>
                                            <th className="py-2 text-right">Qté</th>
                                            <th className="py-2 text-right">P.U.</th>
                                            <th className="py-2 text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(formData.items || []).map((item, idx) => (
                                            <tr key={idx} className="border-b border-slate-100 last:border-0">
                                                <td className="py-2 pr-2">{item.description}</td>
                                                <td className="py-2 text-right">{item.quantity}</td>
                                                <td className="py-2 text-right">{(item.unit_price || 0).toFixed(2)}</td>
                                                <td className="py-2 text-right font-medium">{(item.total || 0).toFixed(2)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* VAT Breakdown */}
                            <div className="border-t border-slate-100 pt-4 mb-4">
                                <table className="w-full text-xs text-right text-slate-500">
                                    <thead>
                                        <tr>
                                            <th className="pb-1">Taux</th>
                                            <th className="pb-1">Base HT</th>
                                            <th className="pb-1">TVA</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {[6, 12, 21].map(rate => {
                                            const itemsAtRate = (formData.items || []).filter(item => (item.tax_rate || 21) === rate)
                                            if (itemsAtRate.length === 0) return null

                                            // Calculate per rate
                                            let baseHT = 0
                                            let tax = 0
                                            itemsAtRate.forEach(item => {
                                                const totalLine = item.total || 0 // This is HT as per our previous logic logic? 
                                                // Wait, item.total is HT if calc logic is correct. 
                                                // logic says: totalExclTax += lineTotalHT.
                                                // So item.total is HT.

                                                baseHT += totalLine
                                                tax += totalLine * (rate / 100)
                                            })

                                            return (
                                                <tr key={rate}>
                                                    <td>{rate}%</td>
                                                    <td>{baseHT.toFixed(2)} €</td>
                                                    <td>{tax.toFixed(2)} €</td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>

                            {/* Totals */}
                            <div className="border-t-2 border-slate-100 pt-4 space-y-2">
                                <div className="flex justify-between">
                                    <span>Montant HT</span>
                                    <span>{((formData.total_amount || 0) - (formData.tax_amount || 0)).toFixed(2)} €</span>
                                </div>
                                <div className="flex justify-between text-slate-500">
                                    <span>Total TVA</span>
                                    <span>{(formData.tax_amount || 0).toFixed(2)} €</span>
                                </div>
                                <div className="flex justify-between text-lg font-bold text-blue-600 border-t border-slate-100 pt-2 mt-2">
                                    <span>Total TTC</span>
                                    <span>{(formData.total_amount || 0).toFixed(2)} €</span>
                                </div>
                            </div>

                            {/* Customer Details */}
                            <div className="mt-8 pt-4 border-t border-dashed border-slate-300">
                                <p className="text-xs text-slate-400 uppercase font-bold mb-1">Adressé à :</p>
                                {userProfile ? (
                                    <div>
                                        <p className="font-bold text-slate-700">{userProfile.company_name || userProfile.email || 'Client'}</p>
                                        {userProfile.address && <p className="text-xs text-slate-500">{userProfile.address}</p>}
                                        {userProfile.vat_number && <p className="text-xs text-slate-500">{userProfile.vat_number}</p>}
                                    </div>
                                ) : (
                                    <p className="font-bold text-slate-700">Mon Entreprise (Chargement...)</p>
                                )}
                            </div>
                        </div>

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
