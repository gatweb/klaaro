'use client'

import { useState } from 'react'
import { InvoiceData } from '@/lib/mistral'
import { InvoicePreview } from '@/components/invoice/invoice-preview'
import { InvoiceForm } from '@/components/invoice/invoice-form'
import { ArrowLeft, Edit2, Mail, FileText, Download, CheckCircle2, Send } from 'lucide-react'
import { Link } from '@/i18n/routing'
import { updateInvoice as updateInvoiceAction } from '@/app/actions/invoices'
import { EmailModal } from '@/components/invoice/email-modal'
import { exportToPDF } from '@/utils/pdf-export'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { submitToPeppol } from '@/lib/peppol'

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
    const [isSubmittingPeppol, setIsSubmittingPeppol] = useState(false)

    // Email State
    const [showEmailModal, setShowEmailModal] = useState(false)

    const handleSave = async (newData: InvoiceData) => {
        try {
            await updateInvoiceAction(invoice.id, newData)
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
            await exportToPDF('invoice-capture', `invoice-${invoiceData.invoice_number || 'export'}.pdf`)
            toast.success(t('successPdf'))
        } catch (e) {
            toast.error(t('errorPdf'))
        }
    }

    const handleSendEmail = () => {
        // Handled by EmailModal
    }

    const handleSendPeppol = async () => {
        if (!invoice.ubl_xml) {
            toast.error(t('errorXml'))
            return
        }

        setIsSubmittingPeppol(true)
        try {
            const response = await submitToPeppol(invoice.ubl_xml, userProfile?.peppol_id || userProfile?.vat_number || '')
            if (response.success) {
                toast.success(t('successPeppol') + ` (ID: ${response.transmissionId})`)
            } else {
                toast.error(t('errorPeppol') + `: ${response.error}`)
            }
        } catch (e) {
            toast.error(t('errorPeppol'))
        } finally {
            setIsSubmittingPeppol(false)
        }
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
                        <button onClick={() => setIsEditing(true)} className="p-2 hover:bg-slate-100 rounded-full transition-colors bg-white/50 backdrop-blur-md text-blue-600">
                            <Edit2 className="w-5 h-5" />
                        </button>
                    )}
                </header>

                {isEditing ? (
                    <InvoiceForm
                        initialData={invoiceData}
                        onSave={handleSave}
                        onCancel={() => setIsEditing(false)}
                    />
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
                            <button
                                onClick={handleSendPeppol}
                                disabled={isSubmittingPeppol}
                                className="bg-blue-600 text-white p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-blue-700 transition-colors disabled:opacity-50"
                            >
                                {isSubmittingPeppol ? <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : <Send className="w-5 h-5" />}
                                {t('sendPeppol')}
                            </button>
                        </div>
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

