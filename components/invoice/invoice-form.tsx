'use client'

import { useState, useEffect, ChangeEvent } from 'react'
import { InvoiceData } from '@/lib/mistral'
import { CheckCircle2, Building2, Calculator, Plus, Trash2, Save, Loader2, Info, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { autoFixInvoiceData, AutoFix } from '@/lib/peppol/autoFix'

import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { validateInvoice } from '@/lib/peppol/validators/invoiceValidator'
import { ValidationBadge } from './ValidationBadge'

interface InvoiceFormProps {
    initialData: InvoiceData
    initialIsB2B?: boolean
    onSave: (data: InvoiceData, isB2B: boolean) => Promise<void>
    onCancel?: () => void
}

export function InvoiceForm({ initialData, initialIsB2B = true, onSave, onCancel }: InvoiceFormProps) {
    const [originalData, setOriginalData] = useState<InvoiceData>(initialData)
    const [formData, setFormData] = useState<InvoiceData>(initialData)
    const [autoFixes, setAutoFixes] = useState<AutoFix[]>([])
    const [conflict, setConflict] = useState<{ totalLu: number; sommeLignes: number; divergencePercent: number } | null>(null)
    const [isB2B, setIsB2B] = useState(initialIsB2B)
    const [vatMode, setVatMode] = useState<'TTC' | 'HT'>('TTC')
    const [itemsPriceMode, setItemsPriceMode] = useState<'HT' | 'TTC'>('HT')
    const [isSaving, setIsSaving] = useState(false)
    const [showFixes, setShowFixes] = useState(false)
    const t = useTranslations('Scan.form')

    useEffect(() => {
        const { data, fixes, conflict: detectedConflict } = autoFixInvoiceData(initialData)
        setOriginalData(initialData)
        if (detectedConflict) {
            setFormData(initialData)
            setAutoFixes([])
            setConflict(detectedConflict)
        } else {
            setFormData(data)
            setAutoFixes(fixes)
            setConflict(null)
        }
    }, [initialData])

    const resolveConflictKeepTotal = () => {
        setConflict(null)
        toast.info("Total d'origine conservé")
    }

    const undoAllFixes = () => {
        setFormData(originalData)
        setAutoFixes([])
    }

    const undoFix = (index: number) => {
        const fix = autoFixes[index]
        setFormData(prev => {
            const next = { ...prev }
            if (fix.field.startsWith('items[')) {
                const match = fix.field.match(/items\[(\d+)\]\.(.+)/)
                if (match && next.items) {
                    const idx = parseInt(match[1])
                    const field = match[2]
                    next.items[idx] = { ...next.items[idx], [field]: fix.oldValue }
                }
            } else {
                (next as any)[fix.field] = fix.oldValue
            }
            return next
        })
        setAutoFixes(prev => prev.filter((_, i) => i !== index))
    }

    const isFieldFixed = (field: string) => {
        return autoFixes.some(f => f.field === field)
    }

    const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        let finalValue: any = value

        // Special handling for VAT formatting
        if (name === 'supplier_vat') {
            const clean = value.replace(/[^A-Z0-9]/gi, '').toUpperCase()
            if (clean.length <= 12) {
                if (clean.length > 2 && !clean.startsWith('BE')) {
                    finalValue = 'BE' + clean.replace(/[^0-9]/g, '')
                } else {
                    finalValue = clean
                }
                
                // Auto-format for display: BE 0XXX XXX XXX
                if (finalValue.length === 12 && finalValue.startsWith('BE')) {
                    finalValue = `BE ${finalValue.substring(2, 6)} ${finalValue.substring(6, 9)} ${finalValue.substring(9, 12)}`
                }
            }
        }

        setFormData(prev => ({ ...prev, [name]: finalValue }))
    }

    const toggleVatExemption = (isExempted: boolean) => {
        setFormData(prev => ({ 
            ...prev, 
            supplier_vat: isExempted ? 'Exonéré' : '' 
        }))
    }

    const handleAmountChange = (e: ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target
        const numValue = parseFloat(value)
        setFormData(prev => ({ ...prev, [name]: isNaN(numValue) ? 0 : numValue }))
    }

    // --- ITEM LOGIC ---
    const autoCalculateTotals = (items: any[]) => {
        let totalExclTax = 0
        let totalTax = 0
        items.forEach(i => {
            const lineTotalHT = i.total || 0
            const rate = i.tax_rate || 0
            totalExclTax += lineTotalHT
            totalTax += lineTotalHT * (rate / 100)
        })
        return {
            total_amount: parseFloat((totalExclTax + totalTax).toFixed(2)),
            tax_amount: parseFloat(totalTax.toFixed(2))
        }
    }

    const handleAddItem = () => {
        setFormData(prev => {
            const newItems = [...(prev.items || []), {
                description: '',
                quantity: 1,
                unit_price: 0,
                total: 0,
                tax_rate: 21
            }]
            const totals = autoCalculateTotals(newItems)
            return { ...prev, items: newItems, ...totals }
        })
    }

    const handleItemChange = (index: number, field: string, value: any) => {
        setFormData(prev => {
            const newItems = [...(prev.items || [])]
            let item = { ...newItems[index] }

            if (field === 'unit_price') {
                if (itemsPriceMode === 'TTC') {
                    const rate = item.tax_rate || 21
                    item.unit_price = value / (1 + rate / 100)
                } else {
                    item.unit_price = value
                }
            } else {
                (item as any)[field] = value
            }

            item.total = item.quantity * item.unit_price
            newItems[index] = item
            
            const totals = autoCalculateTotals(newItems)
            return { ...prev, items: newItems, ...totals }
        })
    }

    const handleRemoveItem = (index: number) => {
        setFormData(prev => {
            const newItems = [...(prev.items || [])]
            newItems.splice(index, 1)
            const totals = autoCalculateTotals(newItems)
            return { ...prev, items: newItems, ...totals }
        })
    }

    const [validationResult, setValidationResult] = useState<any>(null)
    const [touchedFields, setTouchedFields] = useState<Set<string>>(new Set())
    const [justRecalculated, setJustRecalculated] = useState(false)

    useEffect(() => {
        const result = validateInvoice(formData, isB2B)
        setValidationResult(result)
    }, [formData, isB2B])

    const recalculateTotalFromItems = () => {
        if (!formData.items) return

        const newItems = formData.items.map(item => {
            const qty = item.quantity || 0
            const price = item.unit_price || 0
            const lineTotalHT = qty * price
            return {
                ...item,
                total: parseFloat(lineTotalHT.toFixed(2))
            }
        })

        const totals = autoCalculateTotals(newItems)

        setFormData(prev => ({
            ...prev,
            items: newItems,
            ...totals
        }))

        setConflict(null)
        setJustRecalculated(true)
        setTimeout(() => setJustRecalculated(false), 2000)
        toast.success("Calculs mis à jour")
    }

    // --- VAT LOGIC ---


    const markAsTouched = (field: string) => {
        setTouchedFields(prev => {
            const next = new Set(prev)
            next.add(field)
            return next
        })
    }

    const hasError = (field: string) => {
        return touchedFields.has(field) && validationResult?.errors.some((e: any) => e.field === field)
    }

    const handleSubmit = async () => {
        if (conflict) {
            toast.error("Veuillez d'abord trancher le conflit entre le total et la somme des lignes.")
            return
        }
        if (!validationResult?.valid) {
            toast.error("Veuillez corriger les erreurs avant d'enregistrer")
            // Mark all error fields as touched to show them
            const errorFields = validationResult?.errors.map((e: any) => e.field)
            setTouchedFields(new Set(errorFields))
            return
        }

        setIsSaving(true)
        try {
            await onSave(formData, isB2B)
        } catch (e) {
            console.error(e)
            toast.error("Erreur lors de la sauvegarde")
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <ValidationBadge result={validationResult} />

            {/* B2B / B2C Toggle */}
            <div className="flex justify-center">
                <div className="bg-white border border-slate-200 rounded-2xl p-1.5 flex shadow-sm">
                    <button 
                        onClick={() => setIsB2B(true)}
                        className={cn(
                            "px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2",
                            isB2B ? "bg-slate-900 text-white shadow-lg" : "text-slate-500 hover:bg-slate-50"
                        )}
                    >
                        <Building2 className="w-4 h-4" />
                        Mode B2B (Peppol)
                    </button>
                    <button 
                        onClick={() => setIsB2B(false)}
                        className={cn(
                            "px-6 py-2 rounded-xl text-sm font-bold transition-all flex items-center gap-2",
                            !isB2B ? "bg-slate-900 text-white shadow-lg" : "text-slate-500 hover:bg-slate-50"
                        )}
                    >
                        <RotateCcw className="w-4 h-4" />
                        Mode B2C (Particulier)
                    </button>
                </div>
            </div>

            {conflict && (
                <div className="bg-amber-50 border border-amber-300 rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 flex items-start gap-3">
                        <Info className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 space-y-2">
                            <h3 className="font-bold text-amber-900 text-sm">{t('conflictTitle')}</h3>
                            <p className="text-sm text-amber-700 font-medium">
                                {t('conflictDesc', { totalLu: conflict.totalLu.toFixed(2), sommeLignes: conflict.sommeLignes.toFixed(2) })}
                            </p>
                            <div className="pt-2 flex flex-wrap gap-3">
                                <button 
                                    onClick={resolveConflictKeepTotal} 
                                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-colors shadow-sm"
                                >
                                    {t('conflictKeepTotal')}
                                </button>
                                <button 
                                    onClick={recalculateTotalFromItems} 
                                    className="px-4 py-2 bg-white border border-amber-300 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold transition-colors shadow-sm"
                                >
                                    {t('conflictRecalculate')}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {autoFixes.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-xl overflow-hidden animate-in fade-in slide-in-from-top-2">
                    <div className="p-4 flex items-start gap-3">
                        <Info className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 space-y-1">
                            <h3 className="font-bold text-blue-900 text-sm">{t('autoFixBannerTitle')}</h3>
                            <p className="text-sm text-blue-700">
                                {t('autoFixBannerDesc', { count: autoFixes.length })}
                            </p>
                            <div className="pt-2 flex flex-wrap gap-3">
                                <button onClick={() => setShowFixes(!showFixes)} className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors">
                                    {showFixes ? t('autoFixHideDetails') : t('autoFixViewDetails')} ▼
                                </button>
                                <button onClick={undoAllFixes} className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-700 transition-colors">
                                    <RotateCcw className="w-3 h-3" /> {t('autoFixUndoAll')}
                                </button>
                            </div>
                        </div>
                    </div>
                    {showFixes && (
                        <div className="bg-white/50 border-t border-blue-100 p-4 space-y-2">
                            {autoFixes.map((fix, idx) => (
                                <div key={idx} className="flex items-center justify-between text-xs bg-white p-2 rounded border border-blue-50 shadow-sm">
                                    <div className="flex flex-col gap-0.5">
                                        <span className="font-semibold text-slate-700">{fix.field}</span>
                                        <span className="text-slate-500">
                                            {fix.oldValue} → <span className="text-blue-600 font-bold">{fix.newValue}</span>
                                        </span>
                                    </div>
                                    <button onClick={() => undoFix(idx)} className="px-2 py-1 text-blue-600 hover:bg-blue-50 rounded font-semibold transition-colors">
                                        {t('autoFixUndo')}
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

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
                            onBlur={() => markAsTouched('supplier_name')}
                            id="supplier_name"
                            className={cn(
                                "w-full p-2 rounded-lg border focus:border-blue-500 outline-none font-medium text-slate-900 transition-all",
                                hasError('supplier_name') ? "border-rose-500 bg-rose-50 ring-2 ring-rose-200" : "border-slate-200"
                            )}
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
                                    <label className="text-xs font-semibold text-slate-500 flex items-center justify-between gap-2 uppercase">
                                        <div className="flex items-center gap-2">
                                            {t('vat')}
                                            <span className="bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded text-[10px] normal-case">{t('needsReview')}</span>
                                        </div>
                                        <label className="flex items-center gap-1.5 cursor-pointer hover:text-slate-700 transition-colors lowercase font-normal">
                                            <input 
                                                type="checkbox" 
                                                checked={formData.supplier_vat === 'Exonéré'} 
                                                onChange={(e) => toggleVatExemption(e.target.checked)}
                                                className="w-3 h-3 rounded text-blue-600"
                                            />
                                            <span>Exonéré</span>
                                        </label>
                                    </label>
                                    <input
                                        type="text"
                                        name="supplier_vat"
                                        disabled={formData.supplier_vat === 'Exonéré'}
                                        value={formData.supplier_vat === 'Exonéré' ? '' : (formData.supplier_vat || '')}
                                        onChange={handleInputChange}
                                        className={cn(
                                            "w-full p-2 rounded-lg border-2 outline-none text-sm transition-all",
                                            formData.supplier_vat === 'Exonéré' 
                                                ? "bg-slate-50 border-slate-200 text-slate-400 italic" 
                                                : "bg-orange-50/30 border-orange-300 focus:border-orange-500"
                                        )}
                                        placeholder={formData.supplier_vat === 'Exonéré' ? 'Régime de la franchise' : 'BE 0XXX XXX XXX'}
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

                    <div className="grid grid-cols-3 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('date')}</label>
                            <input
                                type="date"
                                name="invoice_date"
                                value={formData.invoice_date || ''}
                                onChange={handleInputChange}
                                onBlur={() => markAsTouched('invoice_date')}
                                id="invoice_date"
                                className={cn(
                                    "w-full p-2 rounded-lg border focus:border-blue-500 outline-none text-slate-900 transition-all",
                                    hasError('invoice_date') ? "border-rose-500 bg-rose-50" : "border-slate-200"
                                )}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('due_date')}</label>
                            <input
                                type="date"
                                name="due_date"
                                value={formData.due_date || ''}
                                onChange={handleInputChange}
                                onBlur={() => markAsTouched('due_date')}
                                id="due_date"
                                className={cn(
                                    "w-full p-2 rounded-lg border focus:border-blue-500 outline-none text-slate-900 transition-all",
                                    hasError('due_date') ? "border-rose-500 bg-rose-50" : "border-slate-200"
                                )}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">{t('invoiceNumber')}</label>
                            <input
                                type="text"
                                name="invoice_number"
                                value={formData.invoice_number || ''}
                                onChange={handleInputChange}
                                onBlur={() => markAsTouched('invoice_number')}
                                id="invoice_number"
                                className={cn(
                                    "w-full p-2 rounded-lg border focus:border-blue-500 outline-none text-slate-900 transition-all",
                                    hasError('invoice_number') ? "border-rose-500 bg-rose-50" : "border-slate-200"
                                )}
                            />
                        </div>
                    </div>

                    {/* ITEMS EDITOR */}
                    <div className={cn("space-y-3 p-3 rounded-xl transition-all", conflict ? "border-2 border-dashed border-amber-300 bg-amber-50/10" : "")}>
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-4">
                                <label className="text-xs font-semibold text-slate-500 uppercase">{t('items')}</label>
                                <button 
                                    onClick={recalculateTotalFromItems}
                                    className={cn(
                                        "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold transition-all border",
                                        justRecalculated 
                                            ? "bg-emerald-500 text-white border-emerald-500 scale-105" 
                                            : "bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100"
                                    )}
                                >
                                    <Calculator className="w-3 h-3" />
                                    🔄 Recalculer tous les totaux
                                </button>
                            </div>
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
                                            value={item.description || ''}
                                            onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                                            onBlur={() => markAsTouched(`items[${idx}].description`)}
                                            className={cn(
                                                "flex-1 p-2 bg-white border rounded-lg text-sm transition-all",
                                                hasError(`items[${idx}].description`) ? "border-rose-500 bg-rose-50" : "border-slate-200"
                                            )}
                                        />
                                        <button onClick={() => handleRemoveItem(idx)} className="text-red-500 p-2 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                                    </div>
                                    <div className="grid grid-cols-4 gap-2">
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('qty')}</span>
                                            <input 
                                                type="number" 
                                                value={(!item.quantity && item.quantity !== 0) || Number.isNaN(item.quantity) ? '' : item.quantity} 
                                                onChange={(e) => handleItemChange(idx, 'quantity', parseFloat(e.target.value))} 
                                                onBlur={() => markAsTouched(`items[${idx}].quantity`)}
                                                className={cn(
                                                    "w-full p-1.5 bg-white border rounded-lg text-sm text-center transition-all",
                                                    justRecalculated ? "border-emerald-500 ring-2 ring-emerald-100" : "border-slate-200"
                                                )} 
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('unitPrice')} {itemsPriceMode}</span>
                                            <input 
                                                type="number" 
                                                step="0.01" 
                                                value={(!item.unit_price && item.unit_price !== 0) || Number.isNaN(item.unit_price) ? '' : (itemsPriceMode === 'TTC' ? parseFloat((item.unit_price * (1 + (item.tax_rate || 21) / 100)).toFixed(2)) : item.unit_price)} 
                                                onChange={(e) => handleItemChange(idx, 'unit_price', parseFloat(e.target.value))} 
                                                onBlur={() => markAsTouched(`items[${idx}].unit_price`)}
                                                className={cn(
                                                    "w-full p-1.5 bg-white border rounded-lg text-sm text-center transition-all",
                                                    justRecalculated ? "border-emerald-500 ring-2 ring-emerald-100" : "border-slate-200"
                                                )} 
                                            />
                                        </div>
                                        <div className="space-y-1">
                                            <span className="text-[10px] uppercase text-slate-400">{t('vat')} %</span>
                                            <div className="relative group">
                                                <div className="flex items-center">
                                                    <input 
                                                        type="number" 
                                                        step="0.01" 
                                                        value={(!item.tax_rate && item.tax_rate !== 0) || Number.isNaN(item.tax_rate) ? '' : item.tax_rate} 
                                                        onChange={(e) => handleItemChange(idx, 'tax_rate', parseFloat(e.target.value))} 
                                                        onBlur={() => markAsTouched(`items[${idx}].tax_rate`)}
                                                        className={cn(
                                                            "w-full p-1.5 bg-white border rounded-lg text-sm text-center transition-all peer",
                                                            justRecalculated ? "border-emerald-500 ring-2 ring-emerald-100" : "border-slate-200",
                                                            item.tax_rate !== undefined && ![0, 6, 12, 21].includes(item.tax_rate) ? "border-amber-400 bg-amber-50" : ""
                                                        )} 
                                                    />
                                                </div>
                                                <div className="absolute hidden group-hover:flex peer-focus:flex flex-col right-0 top-full mt-1 bg-white border border-slate-200 shadow-xl rounded-xl p-1 z-50 w-56 text-sm opacity-0 group-hover:opacity-100 transition-opacity">
                                                    {[0, 6, 12, 21].map(r => (
                                                        <button 
                                                            key={r} 
                                                            onMouseDown={() => {
                                                                handleItemChange(idx, 'tax_rate', r);
                                                            }} 
                                                            className="px-3 py-2 hover:bg-blue-50 rounded-lg text-left flex items-center justify-between group/btn"
                                                        >
                                                            <span className="font-bold text-blue-900 group-hover/btn:text-blue-700">{r}%</span>
                                                            <span className="text-slate-500 text-[10px] truncate ml-2">{t(`vat${r}` as any)}</span>
                                                        </button>
                                                    ))}
                                                    <div className="border-t border-slate-100 my-1"></div>
                                                    <div className="px-3 py-1.5 text-[10px] italic text-slate-400">
                                                        {t('vatOther')}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="space-y-1 relative">
                                            <span className="text-[10px] uppercase text-slate-400 flex items-center gap-1">
                                                {t('totalExcl')}
                                                {isFieldFixed(`items[${idx}].total`) && <span title={t('autoFixRecomputed')}><Info className="w-3 h-3 text-blue-500" /></span>}
                                            </span>
                                            <input 
                                                type="number" 
                                                disabled 
                                                value={(item.total || 0).toFixed(2)} 
                                                className={cn(
                                                    "w-full p-1.5 border rounded-lg text-sm text-center font-bold transition-all",
                                                    justRecalculated ? "bg-emerald-50 border-emerald-500 text-emerald-700" : isFieldFixed(`items[${idx}].total`) ? "bg-blue-50 border-blue-400 text-blue-700 shadow-[0_0_0_2px_rgba(59,130,246,0.2)]" : "bg-slate-100 border-slate-200 text-slate-500",
                                                    hasError(`items[${idx}].total`) ? "border-rose-500 bg-rose-50 text-rose-700" : ""
                                                )} 
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <button onClick={recalculateTotalFromItems} className="w-full py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors">{t('recalculate')}</button>
                    </div>

                    {/* READ-ONLY TOTALS BLOCK */}
                    <div className={cn("bg-slate-900 rounded-xl p-4 space-y-3 text-white transition-all border-2", conflict ? "border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.3)] ring-2 ring-amber-500" : "border-slate-800")}>
                        <div className="flex items-center gap-2 border-b border-slate-700 pb-2">
                            <Calculator className="w-4 h-4 text-slate-400" />
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">{t('totalsBlockTitle')}</span>
                        </div>
                        
                        <div className="space-y-2 text-sm font-medium">
                            <div className="flex justify-between items-center text-slate-300">
                                <span>{t('totalHT')} :</span>
                                <span>{((formData.total_amount || 0) - (formData.tax_amount || 0)).toFixed(2)}€</span>
                            </div>

                            {/* VAT breakdown by rate */}
                            {(() => {
                                const vatBreakdown = (formData.items || []).reduce((acc, item) => {
                                    const rate = item.tax_rate || 0;
                                    const base = item.total || 0;
                                    const tax = base * (rate / 100);
                                    if (tax > 0) {
                                        if (!acc[rate]) acc[rate] = { base: 0, tax: 0 };
                                        acc[rate].base += base;
                                        acc[rate].tax += tax;
                                    }
                                    return acc;
                                }, {} as Record<number, { base: number, tax: number }>);

                                return Object.entries(vatBreakdown).map(([rate, data]) => (
                                    <div key={rate} className="flex justify-between items-center text-slate-400">
                                        <span>{t('vatOn', { rate, base: data.base.toFixed(2) })} :</span>
                                        <span>+{data.tax.toFixed(2)}€</span>
                                    </div>
                                ));
                            })()}

                            <div className="border-t border-slate-700 pt-2 flex justify-between items-center font-bold text-lg text-white">
                                <span>{t('totalTTC')} :</span>
                                <span>{(formData.total_amount || 0).toFixed(2)}€</span>
                            </div>
                        </div>
                    </div>

                    <button disabled={isSaving || !!conflict} onClick={handleSubmit} className="w-full bg-brand-primary text-white p-4 rounded-xl font-bold shadow-lg shadow-blue-200/50 flex items-center justify-center gap-2 hover:bg-blue-700 transition-all disabled:opacity-50 active:scale-95">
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
