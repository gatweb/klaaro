'use client'

import { useState } from 'react'
import { InvoiceData } from '@/lib/mistral'
import { InvoicePreview } from '@/components/invoice/invoice-preview'
import { InvoiceForm } from '@/components/invoice/invoice-form'
import { ArrowLeft, Edit2, Mail, FileText, Download, CheckCircle2, Send } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { updateInvoice as updateInvoiceAction } from '@/app/actions/invoices'
import { EmailModal } from '@/components/invoice/email-modal'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { pdf } from '@react-pdf/renderer'
import { InvoicePDF } from '@/components/invoice/InvoicePDF'
import { UBLGenerateButton } from '@/components/invoice/UBLGenerateButton'
import { UBLGeneratedView } from '@/components/invoice/UBLGeneratedView'
import { PeppolStatusBadge } from '@/components/invoice/PeppolStatusBadge'
import { InvoiceReviewBanner } from '@/components/invoice/InvoiceReviewBanner'

interface InvoiceDetailClientProps {
    invoice: any
    userProfile: any
}

export default function InvoiceDetailClient({ invoice, userProfile }: InvoiceDetailClientProps) {
    const router = useRouter()
    const [isEditing, setIsEditing] = useState(false)
    const [invoiceData, setInvoiceData] = useState<InvoiceData>(invoice.extracted_data)
    const t = useTranslations('InvoiceDetail')
    const tScan = useTranslations('Scan')
    const tForm = useTranslations('Scan.form')
    const [isSubmittingPeppol, setIsSubmittingPeppol] = useState(false)
    const [dataConfirmed, setDataConfirmed] = useState(false)

    // Email State
    const [showEmailModal, setShowEmailModal] = useState(false)

    const handleSave = async (newData: InvoiceData, isB2B: boolean) => {
        try {
            await updateInvoiceAction(invoice.id, newData, isB2B)
            setInvoiceData(newData)
            setIsEditing(false)
            toast.success(t('success')) // Wait, need to add success key or reuse another
            router.refresh()
        } catch (e) {
            toast.error(t('errorSave') + e)
        }
    }

    const downloadXml = () => {
        const xml = invoice.ubl_xml; // This might be old if we updated data?
        // Ideally we regenerate XML on update.
        if (xml) {
            const blob = new Blob([xml], { type: 'text/xml' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `invoice-${invoiceData.invoice_number || 'export'}.xml`;
            a.click();
        } else {
            toast.error(t('errorXml'))
        }
    }

    const downloadPdf = async () => {
        try {
            const labels = t.raw('pdfLabels');
            const blob = await pdf(<InvoicePDF invoiceData={invoiceData} userProfile={userProfile} labels={labels} />).toBlob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `invoice-${invoiceData.invoice_number || 'export'}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
            toast.success(t('successPdf'))
        } catch (e) {
            console.error(e);
            toast.error(t('errorPdf'))
        }
    }

    const handleSendEmail = () => {
        // Handled by EmailModal
    }


    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden pb-24">
            {/* Background Gradients */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 p-4 space-y-6">
                <header className="flex items-center justify-between">
                    <Link href="/dashboard" className="p-2 hover:bg-slate-100 rounded-full transition-colors bg-white/50 backdrop-blur-md">
                        <ArrowLeft className="w-5 h-5 text-slate-700" />
                    </Link>
                    <h1 className="text-lg font-bold text-slate-900">
                        {isEditing ? t('editTitle') : `${t('invoiceLabel')} #${invoiceData.invoice_number || '...'}`}
                    </h1>
                    {!isEditing && (
                        <div className="flex items-center gap-2">
                            <PeppolStatusBadge status={invoice.ubl_status as any} />
                            <PeppolStatusBadge status={(invoice.payment_status || 'unpaid') as any} />
                            <button onClick={() => setIsEditing(true)} className="p-2 hover:bg-slate-100 rounded-full transition-colors bg-white/50 backdrop-blur-md text-blue-600">
                                <Edit2 className="w-5 h-5" />
                            </button>
                        </div>
                    )}
                </header>

                {isEditing ? (
                    <>
                        <InvoiceReviewBanner />
                        <InvoiceForm
                            initialData={invoiceData}
                            initialIsB2B={invoice.is_b2b ?? true}
                            onSave={handleSave}
                            onCancel={() => setIsEditing(false)}
                        />
                    </>
                ) : (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <InvoicePreview data={invoiceData} userProfile={userProfile} />

                        <div className="grid grid-cols-2 gap-4">
                            <button
                                onClick={() => setShowEmailModal(true)}
                                className="bg-slate-900 text-white p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-800 transition-colors"
                            >
                                <Mail className="w-5 h-5" />
                                {t('email')}
                            </button>
                            <button
                                onClick={downloadXml}
                                className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <FileText className="w-5 h-5" />
                                {t('xml')}
                            </button>
                            <button
                                onClick={downloadPdf}
                                className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <Download className="w-5 h-5" />
                                {t('pdf')}
                            </button>
                        </div>

                        {invoice.ubl_status !== 'ubl_generated' && invoice.ubl_status !== 'downloaded' && (
                            <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-sm space-y-4">
                                {invoice.is_b2b === false ? (
                                    <div className="p-4 bg-amber-50 text-amber-800 rounded-xl text-sm font-medium border border-amber-200">
                                        {tForm('b2cPeppolWarning')}
                                    </div>
                                ) : (
                                    <>
                                        <label className="flex items-start gap-3 cursor-pointer p-2 hover:bg-slate-50 rounded-lg transition-colors">
                                            <input 
                                                type="checkbox" 
                                                checked={dataConfirmed}
                                                onChange={(e) => setDataConfirmed(e.target.checked)}
                                                className="mt-1 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                            />
                                            <span className="text-sm font-medium text-slate-700 leading-relaxed">
                                                {tForm('confirmData') || "J'ai vérifié toutes les données et confirme leur exactitude"}
                                            </span>
                                        </label>
                                        
                                        <UBLGenerateButton 
                                            invoiceId={invoice.id} 
                                            status={invoice.ubl_status}
                                            disabled={!dataConfirmed}
                                        />
                                    </>
                                )}
                            </div>
                        )}

                        {(invoice.ubl_status === 'ubl_generated' || invoice.ubl_status === 'downloaded') && (
                            <UBLGenerateButton 
                                invoiceId={invoice.id} 
                                status={invoice.ubl_status}
                            />
                        )}

                        {invoice.ubl_xml && (
                            <UBLGeneratedView invoice={invoice} />
                        )}
                    </div>
                )}
            </div>

            <EmailModal
                isOpen={showEmailModal}
                onClose={() => setShowEmailModal(false)}
                invoiceData={invoiceData}
                userProfile={userProfile}
            />
        </div>
    )
}

