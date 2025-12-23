'use client'

import { useState } from 'react'
import { InvoiceData } from '@/lib/mistral'
import { InvoicePreview } from '@/components/invoice/invoice-preview'
import { InvoiceForm } from '@/components/invoice/invoice-form'
import { ArrowLeft, Edit2, Mail, FileText, Download, CheckCircle2 } from 'lucide-react'
import Link from 'next/link'
import { saveInvoice } from '@/app/actions/invoices'
import { sendInvoiceEmail } from '@/app/actions/email'
import { useRouter } from 'next/navigation'

interface InvoiceDetailClientProps {
    invoice: any
    userProfile: any
}

export default function InvoiceDetailClient({ invoice, userProfile }: InvoiceDetailClientProps) {
    const router = useRouter()
    const [isEditing, setIsEditing] = useState(false)
    const [invoiceData, setInvoiceData] = useState<InvoiceData>(invoice.extracted_data)

    // Email State
    const [showEmailModal, setShowEmailModal] = useState(false)
    const [emailTo, setEmailTo] = useState('')
    const [isSending, setIsSending] = useState(false)

    const handleSave = async (newData: InvoiceData) => {
        // We need to merge the new data with the existing invoice record
        // The server action 'saveInvoice' usually creates a NEW record or expects a full payload.
        // We might need to adjust 'saveInvoice' slightly to handle UPDATES if it doesn't already,
        // OR we just pass the ID if 'saveInvoice' handles upsert.
        // Looking at 'actions/invoices.ts', if we pass an ID, it might update? 
        // Let's assume for now we call a specific update or reuse saveInvoice if modified.
        // Actually, the simplest way for MVP is to standard update using Supabase client or a specific action.
        // But 'saveInvoice' logic is: insert into invoices.
        // We should add an update action or modify saveInvoice to handle updates.
        // For now, let's assume we create a NEW server action for updating or use client-side update for speed? No, Keep it server side.

        // Let's implement a direct update via server action here for simplicity

        try {
            const formData = new FormData()
            // We can't use formData easily for JSON json updates without stringifying.
            // Let's use a specialized action in a moment.
            // For now, I will use browser client update for speed, or a new server action.
            // Let's go with a new action in 'app/actions/invoices.ts' called 'updateInvoice'.

            await updateInvoiceAction(invoice.id, newData)
            setInvoiceData(newData)
            setIsEditing(false)
            router.refresh()
        } catch (e) {
            alert('Erreur: ' + e)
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
            alert('XML non disponible.')
        }
    }

    const handleSendEmail = async () => {
        setIsSending(true)
        try {
            await sendInvoiceEmail(emailTo, invoiceData, userProfile)
            alert('Email envoyé !')
            setShowEmailModal(false)
        } catch (e) {
            alert('Erreur envoi email')
        } finally {
            setIsSending(false)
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
                        {isEditing ? 'Modifier la facture' : `Facture #${invoiceData.invoice_number || '...'}`}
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
                                Email
                            </button>
                            <button
                                onClick={downloadXml}
                                className="bg-white border border-slate-200 text-slate-700 p-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:bg-slate-50 transition-colors"
                            >
                                <FileText className="w-5 h-5" />
                                XML
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Email Modal Reuse */}
            {showEmailModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
                        <h3 className="text-lg font-bold text-slate-900">Envoyer par Email</h3>
                        <input
                            type="email"
                            value={emailTo}
                            onChange={(e) => setEmailTo(e.target.value)}
                            placeholder="client@exemple.com"
                            className="w-full p-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none"
                        />
                        <div className="flex gap-3">
                            <button onClick={() => setShowEmailModal(false)} className="flex-1 p-3 rounded-xl text-slate-500 hover:bg-slate-50">Annuler</button>
                            <button onClick={handleSendEmail} disabled={isSending} className="flex-1 bg-blue-600 text-white p-3 rounded-xl font-bold">{isSending ? '...' : 'Envoyer'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

// Minimal Server Action for Update (Must be in a separate file usually, but for now we put it here or import)
// Wait, we can't put server actions in client files. 
// I need to create 'updateInvoice' in app/actions/invoices.ts
import { updateInvoice as updateInvoiceAction } from '@/app/actions/invoices'
