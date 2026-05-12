'use client'

import { useState, useRef, ChangeEvent } from 'react'
import { ArrowLeft, Camera, Loader2, AlertCircle, FileText, CheckCircle2, Mail, Download } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { saveInvoice } from '@/app/actions/invoices'
import { sendInvoiceEmail } from '@/app/actions/email'
import { InvoiceData } from '@/lib/mistral'
import { Link } from '@/i18n/routing'
import { EmailModal } from '@/components/invoice/email-modal'
import { exportToPDF } from '@/utils/pdf-export'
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
    const t = useTranslations('Scan')

    // Form State
    const [formData, setFormData] = useState<InvoiceData | null>(null)

    // Email State
    const [showEmailModal, setShowEmailModal] = useState(false)
    const [emailTo, setEmailTo] = useState('') // Actually we don't need these here anymore for the modal but maybe for other things?
    // Let's keep them if they are used elsewhere, but usually with a reusable component we don't need them in the parent.
    // Looking at the code, emailTo and isSending were only for the modal.
    const [userProfile, setUserProfile] = useState<{ company_name?: string, address?: string, vat_number?: string, email?: string } | null>(null)

    useEffect(() => {
        const loadProfile = async () => {
            const supabase = createClient()
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
                setUserProfile(data ? { ...data, email: user.email } : { email: user.email })
            }
        }
        loadProfile()
    }, [])

    // State for XML download
    const [savedInvoice, setSavedInvoice] = useState<any>(null)

    const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return

        setIsScanning(true)
        setError(null)
        setResult(null)
        setFormData(null)
        setSavedInvoice(null)

        const uploadFormData = new FormData()
        uploadFormData.append('file', file)

        try {
            const response = await fetch('/api/scan', {
                method: 'POST',
                body: uploadFormData,
            })

            const data = await response.json()

            if (!response.ok) {
                if (data.error === 'limit_reached') {
                    setError(data.message);
                    return;
                }
                const errorKey = `form.${data.error}`;
                setError(t.has(errorKey as any) ? t(errorKey as any) : (data.error || t('error')));
                return;
            }

            setResult(data)
            setFormData({ ...data, items: data.items || [] })
            setStep('edit')
        } catch (err) {
            setError(err instanceof Error ? err.message : t('error'))
        } finally {
            setIsScanning(false)
        }
    }

    const handleSave = async (data: InvoiceData, isB2B: boolean) => {
        try {
            const result = await saveInvoice(data, isB2B)
            if (result.success) {
                setSavedInvoice(result.invoice)
                setFormData(data)
                setStep('preview')
            }
        } catch (err: any) {
            setError(err.message || t('form.errorSaving'))
        }
    }

    const handleDownloadXML = () => {
        if (!savedInvoice?.ubl_xml) {
            toast.error(t('error'))
            return
        }
        const blob = new Blob([savedInvoice.ubl_xml], { type: 'application/xml' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `invoice-${savedInvoice.extracted_data?.invoice_number || savedInvoice.id}.xml`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    const handleSendEmail = () => {
        // This is now handled by the EmailModal component
    }

    const handleDownloadPDF = async () => {
        try {
            await exportToPDF('invoice-capture', `invoice-${formData?.invoice_number || 'export'}.pdf`)
            toast.success(t('pdfSuccess'))
        } catch (e) {
            toast.error(t('pdfError'))
        }
    }

    return (
        <div className="min-h-screen bg-slate-50 relative overflow-hidden pb-24">
            {/* Background Gradients */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-40 -left-20 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 p-4 space-y-6">
                <header className="flex items-center gap-3">
                    <Link href="/dashboard" className="p-2 hover:bg-slate-100 rounded-full transition-colors">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </Link>
                    <h1 className="text-2xl font-bold text-slate-900">
                        {step === 'scan' ? t('title') : step === 'edit' ? t('verification') : t('previewTab')}
                    </h1>
                </header>

                {/* STEP 1: SCAN */}
                {step === 'scan' && (
                    <div className="space-y-6">
                        <div className="bg-brand-light border border-blue-100 rounded-xl p-4 flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-brand-primary mt-0.5" />
                            <div>
                                <p className="text-sm text-blue-800 font-medium">
                                    {(userProfile as any)?.is_pro ? "Scan illimité (PRO)" : t('cost')}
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
                                <span className="font-bold text-lg">{t('takePhoto')}</span>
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
                                {t('sendEmail')}
                            </button>
                            <Link href="/dashboard" className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors">
                                <CheckCircle2 className="w-5 h-5" />
                                {t('finished')}
                            </Link>
                            <button
                                onClick={handleDownloadXML}
                                className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <FileText className="w-5 h-5" />
                                {t('downloadXml')}
                            </button>
                            <button
                                onClick={handleDownloadPDF}
                                className="col-span-2 bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <Download className="w-5 h-5" />
                                {t('downloadPdf')}
                            </button>
                        </div>
                    </div>
                )}

                {formData && (
                    <EmailModal
                        isOpen={showEmailModal}
                        onClose={() => setShowEmailModal(false)}
                        invoiceData={formData}
                        userProfile={userProfile}
                    />
                )}

                {isScanning && (
                    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-4">
                        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                        <p className="font-medium text-slate-600 animate-pulse">{t('scanning')}</p>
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
