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
      <header className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark tracking-tight">Tableau de bord</h1>
          <p className="text-xs text-slate-400">Gérez vos factures et exports</p>
        </div>
        <Link
          href="/scan"
          className="flex items-center gap-2 bg-brand-primary text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-200"
        >
          <Plus className="w-5 h-5" />
          Scanner
        </Link>
      </header>

      <section>
        <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
          Factures récentes
        </h2>

        {!invoices || invoices.length === 0 ? (
          <div className="glass-card p-8 text-center border-dashed border-2 border-slate-200">
            <div className="bg-brand-light w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <FileText className="w-8 h-8 text-brand-primary" />
            </div>
            <p className="text-slate-700 font-semibold text-lg">Aucune facture</p>
            <p className="text-slate-400 text-sm mt-2">Votre comptabilité commence ici. Scannez votre première facture !</p>
          </div>
        ) : (
          <div className="space-y-3">
            {invoices.map((invoice: any) => {
              const data = invoice.extracted_data || {}
              return (
                <div key={invoice.id} className="glass-card p-4 flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div className="bg-brand-light p-3 rounded-xl group-hover:bg-blue-100 transition-colors">
                      <FileText className="w-5 h-5 text-brand-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 line-clamp-1">
                        {data.supplier_name || 'Inconnu'}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                          #{data.invoice_number || invoice.id.slice(0, 4)}
                        </span>
                        <span className="text-xs text-slate-400">
                          {new Date(invoice.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <p className="font-bold text-slate-900 text-lg">
                      {data.total_amount ? `€${Number(data.total_amount).toFixed(2)}` : '-'}
                    </p>
                    <div className="flex gap-2">
                      <span className="inline-flex items-center px-2 py-0.5 bg-green-50 text-green-700 text-[10px] font-bold rounded-full border border-green-100">
                        {invoice.status || 'OK'}
                      </span>
                      {invoice.ubl_xml && (
                        <a href={`data:text/xml;charset=utf-8,${encodeURIComponent(invoice.ubl_xml)}`} download={`invoice-${invoice.invoice_number || 'export'}.xml`} className="flex items-center justify-center px-2 py-0.5 bg-brand-primary text-white text-[10px] font-bold rounded-full hover:bg-blue-700 transition-colors shadow-sm">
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
