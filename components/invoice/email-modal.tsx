'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { sendInvoiceEmail } from '@/app/actions/email'
import { InvoiceData } from '@/lib/mistral'
import { Loader2 } from 'lucide-react'

interface EmailModalProps {
    isOpen: boolean
    onClose: () => void
    invoiceData: InvoiceData
    userProfile?: any
}

export function EmailModal({ isOpen, onClose, invoiceData, userProfile }: EmailModalProps) {
    const tScan = useTranslations('Scan')
    const tDetail = useTranslations('InvoiceDetail')
    const [emailTo, setEmailTo] = useState(userProfile?.email || '')
    const [isSending, setIsSending] = useState(false)

    if (!isOpen) return null

    const handleSendEmail = async () => {
        if (!emailTo) {
            toast.error(tScan('emailModal.placeholder')) // Minimalist fallback
            return
        }
        setIsSending(true)
        try {
            const result = await sendInvoiceEmail(emailTo, invoiceData, userProfile)
            if (result.success) {
                toast.success(tScan('emailModal.success') || tDetail('successEmail'))
                onClose()
            } else {
                toast.error(result.error || tScan('emailModal.error') || tDetail('errorEmail'))
            }
        } catch (e) {
            toast.error(tScan('emailModal.error') || tDetail('errorEmail'))
        } finally {
            setIsSending(false)
        }
    }

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200 shadow-2xl">
                <h3 className="text-lg font-bold text-slate-900">{tScan('emailModal.title')}</h3>
                <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-500 uppercase">{tScan('emailModal.recipient')}</label>
                    <input
                        type="email"
                        value={emailTo}
                        onChange={(e) => setEmailTo(e.target.value)}
                        placeholder={tScan('emailModal.placeholder')}
                        className="w-full p-3 rounded-xl border border-slate-200 focus:border-blue-500 outline-none font-medium"
                    />
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 p-3 rounded-xl text-slate-500 font-bold hover:bg-slate-50 transition-colors"
                    >
                        {tScan('emailModal.cancel')}
                    </button>
                    <button
                        onClick={handleSendEmail}
                        disabled={isSending}
                        className="flex-1 bg-slate-900 text-white p-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
                    >
                        {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                        {isSending ? tScan('emailModal.sending') : tScan('emailModal.send')}
                    </button>
                </div>
            </div>
        </div>
    )
}
