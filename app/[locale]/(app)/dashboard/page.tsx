import { createClient } from '@/utils/supabase/server'
import { FileText, Plus, ScanLine, ArrowUpRight, Gift } from 'lucide-react'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export default async function Dashboard() {
  const supabase = await createClient()
  const { data: invoices } = await supabase
    .from('invoices')
    .select('*')
    .order('created_at', { ascending: false })

  const t = await getTranslations('Dashboard')

  return (
    <div className="p-4 space-y-6 pb-24">
      <header className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark tracking-tight">{t('title')}</h1>
          <p className="text-xs text-slate-400">{t('subtitle')}</p>
        </div>
        <Link
          href="/scan"
          className="flex items-center gap-2 bg-brand-primary text-white px-5 py-2.5 rounded-full text-sm font-bold hover:bg-blue-700 transition-all shadow-lg hover:shadow-blue-200"
        >
          <Plus className="w-5 h-5" />
          {t('scanButton')}
        </Link>
      </header>

      <section>
        <h2 className="text-sm font-semibold text-slate-500 mb-3 uppercase tracking-wider">
          {t('recentInvoices')}
        </h2>

        {!invoices || invoices.length === 0 ? (
          <div className="glass-card p-8 text-center flex flex-col items-center justify-center space-y-6 py-16">
            <div className="bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mb-2 animate-pulse">
              <ScanLine className="w-10 h-10 text-brand-primary" />
            </div>

            <div className="space-y-2 max-w-xs mx-auto">
              <h3 className="text-xl font-bold text-slate-900">{t('empty.title')}</h3>
              <p className="text-slate-500 font-medium">{t('empty.desc')}</p>
            </div>

            <div className="bg-green-50 border border-green-100 p-4 rounded-xl flex items-center gap-3 text-green-700 max-w-sm mx-auto">
              <Gift className="w-6 h-6 flex-shrink-0 animate-bounce" />
              <p className="text-sm font-bold text-left">{t('empty.offer')}</p>
            </div>

            <div className="pt-4">
              <Link
                href="/scan"
                className="flex items-center gap-2 bg-brand-primary text-white px-8 py-4 rounded-2xl text-lg font-bold hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 hover:-translate-y-1"
              >
                {t('empty.cta')}
                <ArrowUpRight className="w-5 h-5" />
              </Link>
            </div>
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
