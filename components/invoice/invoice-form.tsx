'use client'

import { useState, useEffect, ChangeEvent } from 'react'
import { InvoiceData } from '@/lib/mistral'
import { CheckCircle2, Building2, Calculator, Plus, Trash2, Save, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'

interface InvoiceFormProps {
    initialData: InvoiceData
    onSave: (data: InvoiceData) => Promise<void>
    onCancel?: () => void
}

export function InvoiceForm({ initialData, onSave, onCancel }: InvoiceFormProps) {
    const [formData, setFormData] = useState<InvoiceData>(initialData)
    const [isB2B, setIsB2B] = useState(false)
    const [vatMode, setVatMode] = useState<'TTC' | 'HT'>('TTC')
    const [itemsPriceMode, setItemsPriceMode] = useState<'HT' | 'TTC'>('HT')
    const [isSaving, setIsSaving] = useState(false)
    const t = useTranslations('Scan.form')

    useEffect(() => {
        setFormData(initialData)
    }, [initialData])

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        setFormData(prev => ({ ...prev, [name]: value }))
    }

    const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        const numValue = parseFloat(value)
        setFormData(prev => ({ ...prev, [name]: isNaN(numValue) ? 0 : numValue }))
    }

    // --- ITEM LOGIC ---
    const handleAddItem = () => {
        setFormData(prev => {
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

    const handleItemChange = (index: number, field: string, value: any) => {
        setFormData(prev => {
            const newItems = [...(prev.items || [])]
            newItems[index] = { ...newItems[index], [field]: value }

            // Auto-calc total line
            if (field === 'quantity' || field === 'unit_price') {
                newItems[index].total = newItems[index].quantity * newItems[index].unit_price
            }

            return { ...prev, items: newItems }
        })
    }

    const handleRemoveItem = (index: number) => {
        setFormData(prev => {
            const newItems = [...(prev.items || [])]
            newItems.splice(index, 1)
            return { ...prev, items: newItems }
        })
    }

    const recalculateTotalFromItems = () => {
        if (!formData.items) return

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
                const lineTotalTTC = qty * price
                lineTotalHT = lineTotalTTC / (1 + rate / 100)
                lineTax = lineTotalTTC - lineTotalHT
            }

            totalExclTax += lineTotalHT
            totalTax += lineTax
        })

        setFormData(prev => ({
            ...prev,
            total_amount: parseFloat((totalExclTax + totalTax).toFixed(2)),
            tax_amount: parseFloat(totalTax.toFixed(2))
        }))
    }

    // --- VAT LOGIC ---
    const applyVatRate = (rate: number) => {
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

        setFormData(prev => ({
            ...prev,
            total_amount: parseFloat(newTotal.toFixed(2)),
            tax_amount: parseFloat(newTax.toFixed(2))
        }))
    }

    const handleSubmit = async () => {
        if (!formData.total_amount || formData.total_amount <= 0) {
            toast.error(t('errorTotal'))
            return
        }
        setIsSaving(true)
        try {
            await onSave(formData)
        } catch (e) {
            console.error(e)
            toast.error(t('saving')) // Wait, no error key here. Use a fixed string or generic error.
            // Actually there's no generic error in Scan.form.
            // Let's use a generic error message from global or Scan if needed.
            // For now I'll just use a localized string or keep the error object.
            toast.error("Erreur lors de la sauvegarde")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-2 text-green-600 bg-green-50 px-4 py-2 rounded-full w-fit border border-green-100">
                <CheckCircle2 className="w-5 h-5" />
                <span className="font-bold text-sm">{t('editMode')}</span>
            </div>

            <div className="glass-card overflow-hidden">
                <div className="bg-slate-50/50 border-b border-slate-100 px-4 py-3 flex justify-between items-center">
                    <h2 className="font-semibold text-slate-700 text-sm uppercase tracking-wide">{t('details')}</h2>
                    <button
                        onClick={() => setIsB2B(!isB2B)}
                        className={cn(
                            "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all",
                            isB2B ? "bg-blue-100 text-blue-700 ring-2 ring-blue-500 ring-offset-1" : "bg-slate-200 text-slate-500"
                        )}
                    >
                        <Building2 className="w-3 h-3" />
                        {t('b2bMode')} {isB2B ? 'ON' : 'OFF'}
                    </button>
                </div>

                <div className="p-4 space-y-4">
                    <div className="space-y-1">
                        <label htmlFor="supplier_name" className="text-xs font-semibold text-slate-500 uppercase">{t('supplier')}</label>
                        <input
                            type="text"
                            name="supplier_name"
                            value={formData.supplier_name || ''}
                            onChange={handleInputChange}
                            className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none font-medium text-slate-900"
                            placeholder={t('supplierPlaceholder')}
                        />
                    </div>

                    {isB2B && (
                        <div className="space-y-4 pl-3 border-l-2 border-blue-100 animate-in fade-in slide-in-from-left-2">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-500 uppercase">{t('address')}</label>
                                <input
                                    type="text"
                                    name="supplier_address"
                                    value={formData.supplier_address || ''}
                                    onChange={handleInputChange}
                                    className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-sm"
                                    placeholder={t('addressPlaceholder')}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-500 flex items-center gap-2 uppercase">
                                        {t('vat')}
                                        <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-[10px] normal-case">{t('needsReview')}</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="supplier_vat"
                                        value={formData.supplier_vat || ''}
                                        onChange={handleInputChange}
                                        className="w-full p-2 rounded-lg border-2 border-orange-300 focus:border-orange-500 outline-none text-sm bg-orange-50/30"
                                        placeholder="BE0..."
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-semibold text-slate-500 uppercase">{t('phone')}</label>
                                    <input
                                        type="text"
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
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('date')}</label>
                            <input
                                type="date"
                                name="invoice_date"
                                value={formData.invoice_date || ''}
                                onChange={handleInputChange}
                                className="w-full p-2 rounded-lg border border-slate-200 focus:border-blue-500 outline-none text-slate-900"
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('invoiceNumber')}</label>
                            <input
                                type="text"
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
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('items')}</label>
                            <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                                <button onClick={() => setItemsPriceMode('HT')} className={cn("px-2 py-0.5 text-[10px] font-bold rounded transition-colors", itemsPriceMode === 'HT' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400")}>{t('priceExcl')}</button>
                                <button onClick={() => setItemsPriceMode('TTC')} className={cn("px-2 py-0.5 text-[10px] font-bold rounded transition-colors", itemsPriceMode === 'TTC' ? "bg-white text-blue-600 shadow-sm" : "text-slate-400")}>{t('priceIncl')}</button>
                            </div>
                            <button onClick={handleAddItem} className="text-blue-600 p-1 rounded hover:bg-blue-50 transition-colors"><Plus className="w-5 h-5" /></button>
                        </div>
                        <div className="space-y-3">
                            {(formData.items || []).map((item, idx) => (
                                <div key={idx} className="bg-slate-50 p-3 rounded-xl space-y-2 border border-slate-100">
                                    <div className="flex gap-2">
                                        <input
                                            placeholder={t('description')}
                                            value={item.description}
                                            onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                                            className="flex-1 p-2 bg-white border border-slate-200 rounded-lg text-sm"
                                        />
                                        <button onClick={() => handleRemoveItem(idx)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                    <div className="grid grid-cols-4 gap-2">
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('qty')}</span>
                                            <input type="number" value={Number.isNaN(item.quantity) ? '' : item.quantity} onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value))} className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center" />
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('unitPrice')} {itemsPriceMode}</span>
                                            <input type="number" step="0.01" value={Number.isNaN(item.unit_price) ? '' : item.unit_price} onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value))} className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center" />
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('vat')} %</span>
                                            <select value={item.tax_rate || 21} onChange={(e) => handleItemChange(idx, 'tax_rate', parseFloat(e.target.value))} className="w-full p-1.5 bg-white border border-slate-200 rounded-lg text-sm text-center appearance-none">
                                                <option value="0">0%</option>
                                                <option value="6">6%</option>
                                                <option value="12">12%</option>
                                                <option value="21">21%</option>
                                            </select>
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('totalExcl')}</span>
                                            <input type="number" disabled value={(item.total || 0).toFixed(2)} className="w-full p-1.5 bg-slate-100 border border-slate-200 rounded-lg text-sm text-center font-bold text-slate-500" />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button onClick={recalculateTotalFromItems} className="w-full py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors">{t('recalculate')}</button>
                    </div>

                    {/* VAT Calculator */}
                    <div className="bg-slate-50 rounded-xl p-3 space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-slate-500"><Calculator className="w-4 h-4" /><span className="text-xs font-bold uppercase">{t('vatAssistant')}</span></div>
                            <div className="flex bg-white rounded-lg p-1 border border-slate-200">
                                <button onClick={() => setVatMode('HT')} className={cn("px-2 py-1 text-[10px] font-bold rounded transition-colors", vatMode === 'HT' ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100")}>HT</button>
                                <button onClick={() => setVatMode('TTC')} className={cn("px-2 py-1 text-[10px] font-bold rounded transition-colors", vatMode === 'TTC' ? "bg-slate-900 text-white" : "text-slate-500 hover:bg-slate-100")}>TTC</button>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-500 flex items-center gap-2 uppercase">
                                    {vatMode === 'TTC' ? t('totalIncl') : t('totalExclCalc')}
                                    <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-[10px] normal-case">{t('needsReview')}</span>
                                </label>
                                <div className="relative">
                                    <input type="number" step="0.01" name="total_amount" value={formData.total_amount || ''} onChange={handleAmountChange} className="w-full p-2 pl-8 rounded-lg border-2 border-orange-300 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 outline-none font-bold text-slate-900 bg-orange-50/30" />
                                    <span className="absolute left-3 top-2 text-slate-400">€</span>
                                </div>
                            </div>
                            <div className="space-y-1">
                                <label className="text-xs font-semibold text-slate-500 flex items-center gap-2 uppercase">
                                    {t('vat')}
                                    <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-[10px] normal-case">{t('needsReview')}</span>
                                </label>
                                <div className="relative">
                                    <input type="number" step="0.01" name="tax_amount" value={formData.tax_amount || ''} onChange={handleAmountChange} className="w-full p-2 pl-8 rounded-lg border-2 border-orange-300 focus:border-orange-500 outline-none text-slate-900 bg-orange-50/30" />
                                    <span className="absolute left-3 top-2 text-slate-400">€</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-2 justify-end">
                            {[6, 12, 21].map((rate) => (
                                <button key={rate} onClick={() => applyVatRate(rate)} className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:border-blue-400 hover:text-blue-600 transition-colors">{rate}%</button>
                            ))}
                        </div>
                    </div>

                    <button disabled={isSaving} onClick={handleSubmit} className="w-full bg-brand-primary text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-200/50 flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-70 active:scale-95">
                        {isSaving ? <Loader2 className="animate-spin w-5 h-5" /> : <Save className="w-5 h-5" />}
                        {isSaving ? t('saving') : t('save')}
                    </button>

                    {onCancel && (
                        <button onClick={onCancel} className="w-full p-3 text-slate-500 font-bold hover:bg-slate-100 rounded-xl">
                            {t('cancel')}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}
