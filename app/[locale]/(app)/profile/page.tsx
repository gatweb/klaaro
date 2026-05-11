'use client';

import { useState, useEffect } from 'react';
import { getProfile, updateProfile } from '@/app/actions/profiles';
import { useTranslations } from 'next-intl';
import { Building2, MapPin, Hash, Save, ChevronLeft, Loader2, CheckCircle2 } from 'lucide-react';
import { Link, useRouter } from '@/i18n/routing';

export default function ProfilePage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [profile, setProfile] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();
    const t = useTranslations('Profile');
    const tLegal = useTranslations('Legal');
    const tCommon = useTranslations('Common');

    useEffect(() => {
        async function load() {
            const data = await getProfile();
            setProfile(data);
            setLoading(false);
        }
        load();
    }, []);

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccess(false);

        const formData = new FormData(e.currentTarget);
        const result = await updateProfile(formData);

        if (result.success) {
            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } else {
            setError(result.error === 'Numéro de TVA invalide. Format attendu: BE0XXXXXXXXX avec somme de contrôle valide.' ? t('vatError') : (result.error || 'Erreur'));
        }
        setSaving(false);
    }

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            </div>
        );
    }

    return (
        <main className="min-h-screen bg-slate-50 p-4 pb-24">
            <div className="mx-auto max-w-md space-y-6">
                <header className="flex items-center gap-4">
                    <Link
                        href="/dashboard"
                        className="p-2 bg-white rounded-full shadow-sm border border-slate-100 text-slate-600"
                    >
                        <ChevronLeft className="h-5 w-5" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
                        <p className="text-sm text-slate-500">{t('subtitle')}</p>
                    </div>
                </header>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-blue-500" />
                                {t('companyName')}
                            </label>
                            <input
                                name="company_name"
                                type="text"
                                defaultValue={profile?.company_name || ''}
                                placeholder="Ma Société SRL"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <Hash className="h-4 w-4 text-purple-500" />
                                {t('vatNumber')}
                            </label>
                            <input
                                name="vat_number"
                                type="text"
                                defaultValue={profile?.vat_number || ''}
                                placeholder="BE0123456789"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            />
                            <p className="text-[10px] text-slate-400">{t('vatFormat')}</p>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <MapPin className="h-4 w-4 text-red-500" />
                                {t('address')}
                            </label>
                            <textarea
                                name="address"
                                rows={3}
                                defaultValue={profile?.address || ''}
                                placeholder="Rue de la Loi 1, 1000 Bruxelles"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                                {t('peppolId')}
                            </label>
                            <input
                                name="peppol_id"
                                type="text"
                                defaultValue={profile?.peppol_id || ''}
                                placeholder="0123.456.789"
                                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                            />
                            <p className="text-[10px] text-slate-400">{t('peppolDesc')}</p>
                        </div>

                        <div className="space-y-2 pt-4 border-t border-slate-100">
                            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
                                <div className="w-4 h-4 rounded bg-gradient-to-tr from-blue-500 to-purple-500" />
                                {t('brandColor')}
                            </label>
                            <div className="flex items-center gap-4">
                                <input
                                    name="brand_color"
                                    type="color"
                                    defaultValue={profile?.brand_color || '#2563eb'}
                                    className="w-14 h-14 rounded-xl cursor-pointer border-0 p-1"
                                />
                                <p className="text-xs text-slate-500 flex-1">{t('brandColorDesc')}</p>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="p-3 bg-red-50 text-red-600 text-sm rounded-xl border border-red-100">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="p-3 bg-green-50 text-green-600 text-sm rounded-xl border border-green-100 flex items-center gap-2">
                            {t('success')}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-4 rounded-2xl hover:bg-blue-700 disabled:opacity-50 transition-all shadow-lg shadow-blue-200 active:scale-[0.98]"
                    >
                        {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <Save className="h-5 w-5" />}
                        {saving ? t('saving') : t('save')}
                    </button>
                </form>

                {/* Legal Section */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider px-1">
                        {tLegal('footer.terms').split(' ')[0]} & {tLegal('footer.privacy').split(' ')[0]}
                    </h3>
                    <div className="grid grid-cols-1 gap-2">
                        <Link 
                            href="/legal/terms" 
                            className="flex items-center justify-between p-4 rounded-xl border border-slate-50 hover:bg-slate-50 transition-colors group"
                        >
                            <span className="font-medium text-slate-700">{tLegal('terms.title')}</span>
                            <ChevronLeft className="h-5 w-5 text-slate-400 rotate-180 group-hover:text-blue-500 transition-colors" />
                        </Link>
                        <Link 
                            href="/legal/privacy" 
                            className="flex items-center justify-between p-4 rounded-xl border border-slate-50 hover:bg-slate-50 transition-colors group"
                        >
                            <span className="font-medium text-slate-700">{tLegal('privacy.title')}</span>
                            <ChevronLeft className="h-5 w-5 text-slate-400 rotate-180 group-hover:text-blue-500 transition-colors" />
                        </Link>
                    </div>
                </div>
            </div>
        </main>
    );
}
