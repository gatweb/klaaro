'use client';

import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { AlertTriangle, Check, Download, Loader2, Upload } from 'lucide-react';
import { clsx } from 'clsx';
import type { InvoiceData } from '@/lib/mistral';
import { preparePhoto, readScanResponse } from '@/lib/ocr/upload';
import type { CheckedField, FieldChecks } from '@/lib/ocr/fieldChecks';
import { autoFixInvoiceData } from '@/lib/peppol/autoFix';
import { generateUBL } from '@/lib/ubl';
import { DEMO_CUSTOMER, PREPARED_RESULTS, SAMPLE_IDS, type SampleId } from '@/lib/demo/samples';
import { Link } from '@/i18n/routing';

interface Result {
    data: InvoiceData;
    checks: FieldChecks;
    /** Absent quand le résultat est préparé et non lu en direct. */
    live?: { model: string; durationMs: number };
}

const ERRORS = ['demo_limit', 'file_too_large', 'file_type', 'server_unavailable'];

export function DemoExperience() {
    const t = useTranslations('Demo');
    const locale = useLocale();
    const [sample, setSample] = useState<SampleId | null>('garage');
    const [upload, setUpload] = useState<{ file: File; url: string } | null>(null);
    const [busy, setBusy] = useState(false);
    const [result, setResult] = useState<Result | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [recalculated, setRecalculated] = useState(false);
    const [showXml, setShowXml] = useState(false);
    const fileInput = useRef<HTMLInputElement>(null);

    const reset = () => {
        setResult(null);
        setError(null);
        setRecalculated(false);
        setShowXml(false);
    };

    const chooseSample = (id: SampleId) => {
        if (upload) URL.revokeObjectURL(upload.url);
        setUpload(null);
        setSample(id);
        reset();
    };

    const chooseFile = (file: File | undefined) => {
        if (!file) return;
        if (upload) URL.revokeObjectURL(upload.url);
        setUpload({ file, url: URL.createObjectURL(file) });
        setSample(null);
        reset();
    };

    const read = async () => {
        reset();
        setBusy(true);
        try {
            const body = new FormData();
            if (sample) body.append('sample', sample);
            else if (upload) body.append('file', await preparePhoto(upload.file));
            const response = await fetch('/api/demo/read', { method: 'POST', body });
            const json = await readScanResponse(response);
            if (!response.ok || json.error) throw new Error(json.error);
            setResult({ data: json.data, checks: json.checks, live: { model: json.model, durationMs: json.durationMs } });
        } catch (e) {
            if (sample) {
                setResult({ data: PREPARED_RESULTS[sample], checks: {} });
            } else {
                const code = e instanceof Error ? e.message : '';
                setError(t(`errors.${ERRORS.includes(code) ? code : 'generic'}`));
            }
        } finally {
            setBusy(false);
        }
    };

    const money = (n: number, currency: string) => {
        try {
            return new Intl.NumberFormat(`${locale}-BE`, { style: 'currency', currency }).format(n);
        } catch {
            return `${n.toFixed(2)} ${currency}`;
        }
    };
    const date = (iso?: string) => {
        const d = iso ? new Date(`${iso}T12:00:00`) : null;
        return d && !isNaN(d.getTime()) ? d.toLocaleDateString(`${locale}-BE`) : iso;
    };

    const checked = result ? autoFixInvoiceData(result.data) : null;
    const conflict = checked?.conflict;
    let final = conflict ? result!.data : checked?.data;
    if (final && conflict && recalculated) {
        const tax = (final.items || []).reduce((sum, i) => sum + Math.round(i.total * (i.tax_rate || 0)) / 100, 0);
        final = { ...final, tax_amount: tax, total_amount: conflict.sommeLignes };
    }
    const blocked = Boolean(conflict && !recalculated);
    const xml = final && !blocked ? generateUBL(final, DEMO_CUSTOMER) : null;

    // Sans numéro du fournisseur, le réseau Peppol refuse le fichier.
    const supplierIdentified = /\d{8,}/.test((final?.supplier_vat || '').replace(/[^a-z0-9]/gi, ''));

    const download = () => {
        if (!xml || !final) return;
        const url = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(final.invoice_number || 'facture').replace(/[^\w-]/g, '-')}.xml`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const rows: Array<[CheckedField, string | undefined]> = final
        ? [
            ['supplier_name', final.supplier_name],
            ['supplier_vat', final.supplier_vat],
            ['invoice_number', final.invoice_number],
            ['invoice_date', date(final.invoice_date)],
            ['due_date', date(final.due_date)],
        ]
        : [];

    return (
        <main className="mx-auto max-w-6xl px-5 pt-10 pb-20 lg:pt-14">
            <h1 className="text-3xl font-semibold tracking-tight lg:text-4xl">{t('title')}</h1>
            <p className="mt-3 max-w-2xl text-lg text-slate-600">{t('intro')}</p>

            <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label={t('choose')}>
                {SAMPLE_IDS.map(id => (
                    <button
                        key={id}
                        type="button"
                        disabled={busy}
                        aria-pressed={sample === id}
                        onClick={() => chooseSample(id)}
                        className={clsx(
                            'min-h-11 rounded-md border px-4 text-sm font-medium transition-colors',
                            sample === id ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 hover:border-slate-500'
                        )}
                    >
                        {t(`samples.${id}`)}
                    </button>
                ))}
                <button
                    type="button"
                    disabled={busy}
                    onClick={() => fileInput.current?.click()}
                    className={clsx(
                        'inline-flex min-h-11 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors',
                        upload ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 hover:border-slate-500'
                    )}
                >
                    <Upload className="h-4 w-4" aria-hidden /> {t('own')}
                </button>
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    className="hidden"
                    aria-label={t('own')}
                    onChange={e => { chooseFile(e.target.files?.[0]); e.target.value = ''; }}
                />
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
                <div>
                    <div className="h-72 overflow-hidden rounded-md border border-slate-300 bg-slate-100 sm:h-96 lg:h-auto lg:max-h-[640px]">
                        {upload?.file.type === 'application/pdf' ? (
                            <p className="p-8 text-slate-600">{upload.file.name}</p>
                        ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={upload ? upload.url : `/demo/${sample}.jpg`} alt={t('invoiceAlt')} className="w-full" />
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={read}
                        disabled={busy}
                        className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-blue-700 px-6 font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-70"
                    >
                        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                        {busy ? t('reading') : t('read')}
                    </button>
                    <p className="mt-3 text-sm text-slate-500">{upload ? t('privacy') : t('fictional')}</p>
                </div>

                <section aria-live="polite" className="min-w-0">
                    {error && (
                        <p className="flex items-start gap-3 rounded-md border border-red-300 bg-red-50 p-4 text-red-900">
                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {error}
                        </p>
                    )}

                    {!final && !error && (
                        <div className="border-t border-slate-300 pt-6">
                            <h2 className="text-xl font-semibold">{busy ? t('reading') : t('waitingTitle')}</h2>
                            <ol className="mt-4 list-decimal space-y-3 pl-5 text-slate-600">
                                <li>{t('steps.read')}</li>
                                <li>{t('steps.check')}</li>
                                <li>{t('steps.export')}</li>
                            </ol>
                        </div>
                    )}

                    {final && result && (
                        <div>
                            <p className={clsx('text-sm', result.live ? 'text-slate-500' : 'rounded-md bg-amber-50 p-3 text-amber-900')}>
                                {result.live
                                    ? t('liveBy', { model: result.live.model, seconds: (result.live.durationMs / 1000).toFixed(1) })
                                    : t('prepared')}
                            </p>

                            <dl className="mt-4 border-t border-slate-300">
                                {rows.filter(([, value]) => value).map(([field, value]) => (
                                    <div key={field} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 border-b border-slate-200 py-2.5 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
                                        <dt className="text-slate-500">{t(`fields.${field}`)}</dt>
                                        <dd className="font-medium break-words">{value}</dd>
                                        <dd className="col-start-2 sm:col-start-3"><CheckLabel status={result.checks[field]} /></dd>
                                    </div>
                                ))}
                            </dl>

                            <div className="mt-5 overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-300 text-left text-slate-500">
                                            <th className="py-2 pr-3 font-medium">{t('lines.description')}</th>
                                            <th className="py-2 pr-3 text-right font-medium">{t('lines.quantity')}</th>
                                            <th className="py-2 pr-3 text-right font-medium">{t('lines.vat')}</th>
                                            <th className="py-2 text-right font-medium">{t('lines.total')}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(final.items || []).map((item, i) => (
                                            <tr key={i} className="border-b border-slate-200">
                                                <td className="py-2 pr-3">{item.description}</td>
                                                <td className="py-2 pr-3 text-right tabular-nums">{item.quantity}</td>
                                                <td className="py-2 pr-3 text-right whitespace-nowrap tabular-nums">{item.tax_rate ?? '?'} %</td>
                                                <td className="py-2 text-right tabular-nums whitespace-nowrap">{money(item.total, final!.currency)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-4 flex items-baseline justify-between text-slate-600">
                                <span>{t('fields.tax_amount')}</span>
                                <span className="tabular-nums">{money(final.tax_amount || 0, final.currency)}</span>
                            </div>
                            <div className="mt-1 flex items-baseline justify-between text-xl font-semibold">
                                <span>{t('fields.total_amount')}</span>
                                <span className="tabular-nums">{money(final.total_amount, final.currency)}</span>
                            </div>

                            {blocked && conflict && (
                                <div className="mt-6 rounded-md border border-amber-400 bg-amber-50 p-4 text-amber-950">
                                    <p className="flex items-center gap-2 font-semibold">
                                        <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden /> {t('conflict.title')}
                                    </p>
                                    <p className="mt-2">
                                        {t('conflict.desc', {
                                            read: money(conflict.totalLu, final.currency),
                                            computed: money(conflict.sommeLignes, final.currency),
                                        })}
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setRecalculated(true)}
                                        className="mt-4 min-h-11 rounded-md bg-amber-900 px-4 text-sm font-semibold text-white hover:bg-amber-950"
                                    >
                                        {t('conflict.fix')}
                                    </button>
                                </div>
                            )}

                            {xml && (
                                <div className="mt-6">
                                    {supplierIdentified ? (
                                        <p className="flex items-center gap-2 font-medium text-green-800">
                                            <Check className="h-5 w-5 shrink-0" aria-hidden /> {t('ready')}
                                        </p>
                                    ) : (
                                        <p className="flex items-start gap-2 text-amber-950">
                                            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> {t('supplierVatMissing')}
                                        </p>
                                    )}
                                    <div className="mt-4 flex flex-wrap gap-3">
                                        <button
                                            type="button"
                                            onClick={download}
                                            className="inline-flex min-h-11 items-center gap-2 rounded-md bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-700"
                                        >
                                            <Download className="h-4 w-4" aria-hidden /> {t('download')}
                                        </button>
                                        <button
                                            type="button"
                                            aria-expanded={showXml}
                                            onClick={() => setShowXml(v => !v)}
                                            className="min-h-11 rounded-md border border-slate-300 px-5 text-sm font-medium hover:border-slate-500"
                                        >
                                            {showXml ? t('hideXml') : t('showXml')}
                                        </button>
                                    </div>
                                    {showXml && (
                                        <pre className="mt-4 max-h-80 overflow-auto rounded-md bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">{xml}</pre>
                                    )}
                                    <p className="mt-6 text-slate-600">
                                        {t('next')}{' '}
                                        <Link href="/login" className="font-medium text-blue-700 underline underline-offset-4">{t('nextCta')}</Link>
                                    </p>
                                </div>
                            )}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

function CheckLabel({ status }: { status?: 'found' | 'review' }) {
    const t = useTranslations('Demo');
    if (!status) return null;
    return status === 'found' ? (
        <span className="inline-flex items-center gap-1 text-sm text-green-800">
            <Check className="h-4 w-4" aria-hidden /> {t('found')}
        </span>
    ) : (
        <span className="inline-flex items-center gap-1 text-sm font-medium text-amber-800">
            <AlertTriangle className="h-4 w-4" aria-hidden /> {t('review')}
        </span>
    );
}
