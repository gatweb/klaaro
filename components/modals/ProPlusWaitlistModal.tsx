'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { X, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { clsx } from 'clsx';

interface ProPlusWaitlistModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export function ProPlusWaitlistModal({ isOpen, onClose }: ProPlusWaitlistModalProps) {
    const t = useTranslations('Peppol.waitlist');
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    
    const [formData, setFormData] = useState({
        email: '',
        invoice_count: 'less_10',
        price_limit: 'price_14_99'
    });

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);

        try {
            const response = await fetch('/api/waitlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });

            if (response.ok) {
                setSuccess(true);
                toast.success(t('success'));
            } else {
                toast.error('Erreur lors de l\'inscription');
            }
        } catch (error) {
            toast.error('Erreur réseau');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-lg rounded-[2.5rem] shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-300">
                {/* Decoration */}
                <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />
                
                <button 
                    onClick={onClose}
                    className="absolute top-6 right-6 p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
                >
                    <X className="w-5 h-5" />
                </button>

                <div className="p-8 sm:p-12">
                    {success ? (
                        <div className="text-center space-y-6 py-8">
                            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto text-green-600">
                                <CheckCircle2 className="w-10 h-10" />
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-2xl font-black text-slate-900">{t('success')}</h3>
                                <p className="text-slate-600 leading-relaxed">
                                    {t('successDesc')}
                                </p>
                            </div>
                            <button 
                                onClick={onClose}
                                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-colors"
                            >
                                Fermer
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-8">
                            <div className="space-y-4">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 text-[10px] font-bold uppercase tracking-widest">
                                    <Sparkles className="w-3 h-3" />
                                    Bientôt disponible
                                </div>
                                <h2 className="text-3xl font-black text-slate-900 leading-tight">
                                    {t('title')}
                                </h2>
                                <p className="text-slate-500 text-sm leading-relaxed">
                                    {t('desc')}
                                </p>
                            </div>

                            <div className="space-y-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('email')}</label>
                                    <input 
                                        required
                                        type="email"
                                        placeholder="votre@email.com"
                                        className="w-full px-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>

                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('invoiceCount')}</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {Object.entries(useTranslations('Peppol.waitlist.counts').raw('')).map(([key, val]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, invoice_count: key })}
                                                className={clsx(
                                                    "px-4 py-3 rounded-xl text-xs font-bold border transition-all",
                                                    formData.invoice_count === key 
                                                        ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20" 
                                                        : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                                                )}
                                            >
                                                {val as string}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-3">
                                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t('priceLimit')}</label>
                                    <div className="grid grid-cols-2 gap-2">
                                        {Object.entries(useTranslations('Peppol.waitlist.prices').raw('')).map(([key, val]) => (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, price_limit: key })}
                                                className={clsx(
                                                    "px-4 py-3 rounded-xl text-xs font-bold border transition-all",
                                                    formData.price_limit === key 
                                                        ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-500/20" 
                                                        : "bg-white border-slate-100 text-slate-600 hover:border-slate-200"
                                                )}
                                            >
                                                {val as string}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <button 
                                type="submit"
                                disabled={loading}
                                className="w-full py-5 bg-blue-600 text-white rounded-2xl font-bold text-lg hover:bg-blue-700 transition-all shadow-xl shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : t('cta')}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
