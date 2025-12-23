import { InvoiceData } from '@/lib/mistral'
import { FileText, Mail, CheckCircle2, Download } from 'lucide-react'
import Link from 'next/link'

interface InvoicePreviewProps {
    data: InvoiceData
    userProfile?: {
        company_name?: string
        address?: string
        vat_number?: string
        email?: string
    } | null
}

export function InvoicePreview({ data, userProfile }: InvoicePreviewProps) {
    return (
        <div className="bg-white p-8 shadow-xl border border-slate-200 text-slate-800 text-sm font-mono relative">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-blue-500 to-purple-500" />

            {/* Invoice Header */}
            <div className="flex justify-between items-start mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 uppercase tracking-widest">Facture</h2>
                    <p className="text-slate-500 mt-1">#{data.invoice_number}</p>
                </div>
                <div className="text-right">
                    <p className="font-bold">{data.supplier_name}</p>
                    {data.supplier_address && <p className="text-xs text-slate-500 max-w-[150px] ml-auto">{data.supplier_address}</p>}
                    {data.supplier_vat && <p className="text-xs text-slate-500">{data.supplier_vat}</p>}
                    {data.supplier_phone && <p className="text-xs text-slate-500">{data.supplier_phone}</p>}
                </div>
            </div>

            {/* Date */}
            <div className="mb-4 p-4 bg-slate-50 rounded-lg flex justify-between">
                <span className="text-slate-500 uppercase text-xs font-bold">Date d'émission</span>
                <span className="font-bold">{data.invoice_date}</span>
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
                        {(data.items || []).map((item, idx) => (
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
                            const itemsAtRate = (data.items || []).filter(item => (item.tax_rate || 21) === rate)
                            if (itemsAtRate.length === 0) return null

                            // Calculate per rate
                            let baseHT = 0
                            let tax = 0
                            itemsAtRate.forEach(item => {
                                const totalLine = item.total || 0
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
                    <span>{((data.total_amount || 0) - (data.tax_amount || 0)).toFixed(2)} €</span>
                </div>
                <div className="flex justify-between text-slate-500">
                    <span>Total TVA</span>
                    <span>{(data.tax_amount || 0).toFixed(2)} €</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-blue-600 border-t border-slate-100 pt-2 mt-2">
                    <span>Total TTC</span>
                    <span>{(data.total_amount || 0).toFixed(2)} €</span>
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
    )
}
