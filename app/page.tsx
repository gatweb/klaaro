import { createClient } from '@/utils/supabase/server'
import { FileText, Plus } from 'lucide-react'
import Link from 'next/link'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: invoices } = await supabase
    .from('invoices')
    .select('*')
    .order('created_at', { ascending: false })

  return (
    <div className="p-4 space-y-6">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-900">Tableau de bord</h1>
        <Link
          href="/scan"
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouveau
        </Link>
      </header>

      <section>
        <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
          Factures récentes
        </h2>

        {!invoices || invoices.length === 0 ? (
          <div className="bg-white rounded-xl p-8 text-center border border-slate-100 shadow-sm">
            <div className="bg-slate-50 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">Aucune facture</p>
            <p className="text-slate-400 text-sm mt-1">Commencez par scanner une facture</p>
          </div>
        ) : (
          <div className="space-y-3">
            {invoices.map((invoice: any) => {
              const data = invoice.extracted_data || {}
              return (
                <div key={invoice.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-blue-50 p-2 rounded-lg">
                      <FileText className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">
                        {data.supplier_name || 'Inconnu'}
                      </p>
                      <p className="text-xs text-slate-500">
                        #{data.invoice_number || invoice.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-slate-400">
                        {new Date(invoice.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="font-bold text-slate-900">
                      {data.total_amount ? `€${Number(data.total_amount).toFixed(2)}` : '-'}
                    </p>
                    <div className="flex gap-1">
                      <span className="inline-block px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded-full">
                        {invoice.status || 'TRAITÉ'}
                      </span>
                      {invoice.ubl_xml && (
                        <a href={`data:text/xml;charset=utf-8,${encodeURIComponent(invoice.ubl_xml)}`} download={`invoice-${invoice.invoice_number || 'export'}.xml`} className="flex items-center justify-center px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded hover:bg-slate-200 transition-colors">
                          XML
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
