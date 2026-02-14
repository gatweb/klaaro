import { login, signup } from './actions'
import { User, Lock } from 'lucide-react'
import LanguageSwitcher from '@/components/language-switcher'
import { getTranslations } from 'next-intl/server'

export const dynamic = 'force-dynamic'

export default async function LoginPage(props: { params: Promise<{ locale: string }>, searchParams: Promise<{ error?: string }> }) {
    const params = await props.params;
    const searchParams = await props.searchParams;
    const error = searchParams.error;
    const t = await getTranslations('Auth');

    return (
        <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-slate-50 relative overflow-hidden">
            {/* Background Gradients */}
            <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-blue-600/10 to-transparent pointer-events-none" />
            <div className="absolute -top-20 -right-20 w-96 h-96 bg-blue-400/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute top-40 -left-20 w-72 h-72 bg-indigo-400/20 rounded-full blur-3xl pointer-events-none" />

            <div className="absolute top-6 right-6 z-50">
                <LanguageSwitcher />
            </div>

            <div className="w-full max-w-sm space-y-8 glass-card p-8 relative z-10">
                <div className="text-center">
                    <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-blue-200/50 transform rotate-3 hover:rotate-6 transition-transform overflow-hidden p-2">
                        <img src="/logo-klaaro.png" alt="Klaaro Logo" className="w-full h-full object-contain" />
                    </div>
                    <h2 className="text-3xl font-extrabold text-brand-dark tracking-tight">
                        {t('login')}
                    </h2>
                    <p className="mt-2 text-slate-500 text-sm font-medium">
                        Klaaro - {t('welcome')}
                    </p>
                </div>

                {error && (
                    <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-xs font-medium rounded-xl animate-in fade-in zoom-in-95">
                        {error === 'Could not authenticate user' ? t('error_incorrect') : error}
                    </div>
                )}

                <form className="mt-8 space-y-5">
                    <div className="space-y-4">
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <User className="h-5 w-5 text-slate-400 group-focus-within:text-brand-primary transition-colors" />
                            </div>
                            <input
                                id="email-address"
                                name="email"
                                type="email"
                                autoComplete="email"
                                required
                                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-light focus:border-brand-primary transition-all bg-slate-50 focus:bg-white"
                                placeholder={t('email')}
                            />
                        </div>
                        <div className="relative group">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-slate-400 group-focus-within:text-brand-primary transition-colors" />
                            </div>
                            <input
                                id="password"
                                name="password"
                                type="password"
                                autoComplete="current-password"
                                required
                                className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-light focus:border-brand-primary transition-all bg-slate-50 focus:bg-white"
                                placeholder={t('password')}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-3 pt-2">
                        <button
                            formAction={login}
                            className="w-full flex justify-center py-3.5 px-4 border border-transparent text-sm font-bold rounded-xl text-white bg-brand-primary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-all shadow-lg shadow-blue-200/50 hover:scale-[1.02] active:scale-[0.98]"
                        >
                            {t('login')}
                        </button>
                        <button
                            formAction={signup}
                            className="w-full flex justify-center py-3.5 px-4 border border-slate-200 text-sm font-bold rounded-xl text-slate-600 bg-white hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-500 transition-all hover:border-slate-300"
                        >
                            {t('signup')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
