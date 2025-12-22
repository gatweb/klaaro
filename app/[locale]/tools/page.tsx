'use client';

import { useState, useEffect } from 'react';
import { restartServer, getSystemStatus } from '@/app/actions/system';
import { useTranslations } from 'next-intl';
import { AlertCircle, CheckCircle, RefreshCw, Server, FileText } from 'lucide-react';

export default function ToolsPage() {
    const [status, setStatus] = useState<any>(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    useEffect(() => {
        loadStatus();
    }, []);

    async function loadStatus() {
        const s = await getSystemStatus();
        setStatus(s);
    }

    async function handleRestart() {
        if (!confirm('Êtes-vous sûr de vouloir redémarrer le serveur ?')) return;

        setLoading(true);
        setMessage('Redémarrage en cours...');

        const result = await restartServer();

        if (result.success) {
            setMessage(result.message || 'Succès');
        } else {
            setMessage('Erreur: ' + result.error);
        }
        setLoading(false);
    }

    return (
        <main className="min-h-screen bg-slate-50 p-4 pb-24">
            <div className="mx-auto max-w-md space-y-6">
                <header className="space-y-2">
                    <h1 className="text-2xl font-bold text-slate-900">Outils Système</h1>
                    <p className="text-sm text-slate-500">Diagnostic et réparation</p>
                </header>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                    <h2 className="font-semibold flex items-center gap-2">
                        <Server className="h-5 w-5 text-blue-600" />
                        Actions Serveur
                    </h2>

                    <button
                        onClick={handleRestart}
                        disabled={loading}
                        className="w-full flex items-center justify-center gap-2 bg-red-600 text-white font-medium py-3 rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                        {loading ? <RefreshCw className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                        {loading ? 'Redémarrage...' : 'Redémarrer le Serveur'}
                    </button>

                    {message && (
                        <div className="p-3 bg-blue-50 text-blue-700 text-sm rounded-lg">
                            {message}
                        </div>
                    )}
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4">
                    <h2 className="font-semibold flex items-center gap-2">
                        <FileText className="h-5 w-5 text-purple-600" />
                        État Environnement
                    </h2>

                    {status ? (
                        <div className="space-y-3 text-sm">
                            <div className="flex justify-between items-center py-2 border-b">
                                <span className="text-slate-500">Node Env</span>
                                <span className="font-mono">{status.env.NODE_ENV}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b">
                                <span className="text-slate-500">Mistral Key Present</span>
                                {status.env.MISTRAL_KEY_SET ? (
                                    <span className="flex items-center gap-1 text-green-600"><CheckCircle className="h-4 w-4" /> Oui ({status.env.MISTRAL_KEY_LEN})</span>
                                ) : (
                                    <span className="flex items-center gap-1 text-red-600"><AlertCircle className="h-4 w-4" /> Non</span>
                                )}
                            </div>
                            <div className="flex justify-between items-center py-2 border-b">
                                <span className="text-slate-500">Supabase URL</span>
                                {status.env.SUPABASE_URL_SET ? (
                                    <span className="flex items-center gap-1 text-green-600"><CheckCircle className="h-4 w-4" /> Oui</span>
                                ) : (
                                    <span className="flex items-center gap-1 text-red-600"><AlertCircle className="h-4 w-4" /> Non</span>
                                )}
                            </div>

                            <div className="pt-2">
                                <p className="text-xs font-semibold text-slate-900 mb-2">Fichiers Détectés:</p>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className={status.files.env ? "text-green-600" : "text-red-400"}>.env</div>
                                    <div className={status.files.envLocal ? "text-green-600" : "text-red-400"}>.env.local</div>
                                    <div className={status.files.prodEnv ? "text-green-600" : "text-red-400"}>production.env</div>
                                    <div className={status.files.restartTxt ? "text-green-600" : "text-slate-400"}>tmp/restart.txt</div>
                                </div>
                            </div>

                            <div className="pt-2 border-t mt-2">
                                <p className="text-xs text-slate-400 break-all">{status.cwd}</p>
                            </div>
                        </div>
                    ) : (
                        <div className="animate-pulse h-32 bg-slate-100 rounded"></div>
                    )}
                </div>
            </div>
        </main>
    );
}
