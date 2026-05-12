'use client';

import { useState, useMemo, useEffect } from 'react';
import { FileText, Search, MoreHorizontal, Download, Trash2, Send, Filter, ChevronDown, ChevronUp } from 'lucide-react';
import { Link } from '@/i18n/routing';
import { PeppolStatusBadge } from '@/components/invoice/PeppolStatusBadge';
import { clsx } from 'clsx';
import { toast } from 'sonner';
import JSZip from 'jszip';
import { useTranslations, useLocale } from 'next-intl';
import { updateInvoiceStatus, deleteInvoices, updatePaymentStatus } from '@/app/actions/invoices';

interface InvoiceListProps {
    invoices: any[];
}

export function InvoiceList({ invoices: initialInvoices }: InvoiceListProps) {
    const t = useTranslations('Dashboard');
    const tStatus = useTranslations('Peppol.status');
    const locale = useLocale();
    const [invoices, setInvoices] = useState(initialInvoices);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [collapsedMonths, setCollapsedMonths] = useState<Record<string, boolean>>({});
    
    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(25);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Derived state
    const filteredInvoices = useMemo(() => {
        return invoices.filter(inv => {
            const data = inv.extracted_data || {};
            const matchesSearch = 
                (data.supplier_name || '').toLowerCase().includes(search.toLowerCase()) ||
                (data.invoice_number || '').toLowerCase().includes(search.toLowerCase());
            
            const matchesStatus = statusFilter === 'all' || inv.ubl_status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [invoices, search, statusFilter]);

    // Grouping by month & Sorting
    const groupedInvoices = useMemo(() => {
        const groups: Record<string, any> = {};
        filteredInvoices.forEach(inv => {
            const date = new Date(inv.created_at);
            // Example: '2026-05' for sorting
            const sortKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            const label = date.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
            
            if (!groups[sortKey]) groups[sortKey] = { label, items: [] };
            groups[sortKey].items.push(inv);
        });

        // Sort groups by key descending
        return Object.entries(groups).sort(([keyA], [keyB]) => keyB.localeCompare(keyA)).map(([key, group]) => group);
    }, [filteredInvoices]);

    const handleSelectAll = (checked: boolean, groupItems: any[]) => {
        const ids = groupItems.map(i => i.id);
        if (checked) {
            setSelectedIds(prev => Array.from(new Set([...prev, ...ids])));
        } else {
            setSelectedIds(prev => prev.filter(id => !ids.includes(id)));
        }
    };

    const togglePaymentStatus = async (id: string, currentStatus: string) => {
        const newStatus = currentStatus === 'paid' ? 'unpaid' : 'paid';
        
        // Optimistic update
        setInvoices(prev => prev.map(inv => 
            inv.id === id ? { ...inv, payment_status: newStatus } : inv
        ));

        try {
            await updatePaymentStatus(id, newStatus);
            toast.success(t('status_updated') || 'Statut mis à jour');
        } catch (e) {
            // Revert on error
            setInvoices(prev => prev.map(inv => 
                inv.id === id ? { ...inv, payment_status: currentStatus } : inv
            ));
            toast.error(t('error_update') || 'Erreur lors de la mise à jour');
        }
    };

    const toggleMonth = (label: string) => {
        setCollapsedMonths(prev => ({ ...prev, [label]: !prev[label] }));
    };

    // Bulk Actions
    const handleDownloadZip = async () => {
        const selectedInvoices = invoices.filter(i => selectedIds.includes(i.id) && i.ubl_xml);
        if (selectedInvoices.length === 0) {
            toast.error("Aucune facture sélectionnée n'a de fichier UBL généré.");
            return;
        }

        const zip = new JSZip();
        selectedInvoices.forEach(inv => {
            const filename = `invoice_${inv.extracted_data?.invoice_number || inv.id}.xml`;
            zip.file(filename, inv.ubl_xml);
        });

        const content = await zip.generateAsync({ type: 'blob' });
        const url = window.URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = `klaaro_ubl_export_${new Date().toISOString().split('T')[0]}.zip`;
        a.click();
        
        toast.success(`${selectedInvoices.length} fichiers exportés en ZIP.`);
        setSelectedIds([]);
    };

    const handleMarkAsSent = async () => {
        try {
            await Promise.all(selectedIds.map(id => updateInvoiceStatus(id, 'sent')));
            toast.success("Factures marquées comme envoyées.");
            setInvoices(prev => prev.map(i => selectedIds.includes(i.id) ? { ...i, ubl_status: 'sent' } : i));
            setSelectedIds([]);
        } catch (e) {
            toast.error("Erreur lors de la mise à jour.");
        }
    };

    const handleDelete = async () => {
        if (!confirm("Voulez-vous vraiment supprimer ces factures ?")) return;
        try {
            await deleteInvoices(selectedIds);
            setInvoices(prev => prev.filter(i => !selectedIds.includes(i.id)));
            setSelectedIds([]);
            toast.success("Factures supprimées.");
        } catch (e) {
            toast.error("Erreur lors de la suppression.");
        }
    };

    if (!mounted) {
        return (
            <div className="space-y-6">
                <div className="h-20 bg-slate-100 rounded-2xl animate-pulse"></div>
                <div className="h-40 bg-slate-100 rounded-2xl animate-pulse"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Toolbar */}
            <div className="flex flex-col md:flex-row justify-between items-center gap-4 p-4 glass-card shadow-sm border border-slate-100">
                <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto flex-1">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="absolute left-3 top-2.5 w-5 h-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder={t('search_placeholder')}
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all text-sm"
                        />
                    </div>
                    <select 
                        value={statusFilter} 
                        onChange={e => setStatusFilter(e.target.value)}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 bg-white text-sm cursor-pointer"
                    >
                        <option value="all">{t('status_all')}</option>
                        <option value="draft">{tStatus('draft')}</option>
                        <option value="ubl_generated">{tStatus('ubl_generated')}</option>
                        <option value="downloaded">{tStatus('downloaded')}</option>
                        <option value="sent">{tStatus('sent') || "Envoyée"}</option>
                    </select>
                </div>
                
                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto bg-blue-50/50 p-2 rounded-xl border border-blue-100">
                        <span className="text-sm font-bold text-blue-700 mx-2">{selectedIds.length}</span>
                        <button onClick={handleDownloadZip} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-50 text-xs font-bold transition-colors shadow-sm">
                            <Download className="w-4 h-4" /> ZIP
                        </button>
                        <button onClick={handleMarkAsSent} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-blue-200 text-blue-700 rounded-lg hover:bg-blue-50 text-xs font-bold transition-colors shadow-sm">
                            <Send className="w-4 h-4" /> {t('sent_bulk')}
                        </button>
                        <button onClick={handleDelete} className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 text-xs font-bold transition-colors shadow-sm">
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                )}
            </div>

            {/* List */}
            <div className="space-y-8">
                {groupedInvoices.length === 0 ? (
                    <div className="glass-card p-12 text-center flex flex-col items-center justify-center space-y-4">
                        <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center">
                            <Filter className="w-8 h-8 text-slate-400" />
                        </div>
                        <p className="text-slate-500 font-medium">{t('empty_search')}</p>
                    </div>
                ) : (
                    groupedInvoices.map((group) => {
                        const { label, items } = group;
                        const isCollapsed = collapsedMonths[label];
                        const allSelected = items.every((i: any) => selectedIds.includes(i.id));

                        return (
                            <div key={label} className="space-y-4">
                                {/* Premium Month Header */}
                                <div className="flex items-center gap-4 mt-8 mb-4 px-2">
                                    <div 
                                        onClick={() => toggleMonth(label)}
                                        className="bg-blue-50 text-blue-700 font-bold px-4 py-1.5 rounded-full text-xs uppercase tracking-widest border border-blue-100 shadow-sm cursor-pointer flex items-center gap-2 hover:bg-blue-100 transition-colors select-none"
                                    >
                                        {label}
                                        {isCollapsed ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
                                    </div>
                                    <div className="h-px bg-slate-200 flex-1"></div>
                                    <div className="shrink-0 flex items-center gap-2 text-xs text-slate-500 font-medium">
                                        <input 
                                            type="checkbox" 
                                            checked={allSelected}
                                            onChange={(e) => handleSelectAll(e.target.checked, items)}
                                            className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                        />
                                        <span className="hidden sm:inline">{t('select_all')}</span>
                                    </div>
                                </div>
                                
                                {!isCollapsed && (
                                    <div className="space-y-3">
                                        {items.map((invoice: any) => {
                                            const data = invoice.extracted_data || {};
                                            const isSelected = selectedIds.includes(invoice.id);
                                            const supplierName = data.supplier_name?.trim() ? data.supplier_name.trim() : t('unknown_supplier');
                                            
                                            return (
                                                <div key={invoice.id} className={clsx(
                                                    "glass-card transition-all duration-300 hover:shadow-md border bg-white overflow-hidden group",
                                                    isSelected ? "ring-2 ring-blue-500 border-transparent bg-blue-50/10" : "border-slate-200 hover:border-blue-300"
                                                )}>
                                                    <div className="flex items-start md:items-center p-4 sm:p-5 gap-3 sm:gap-4">
                                                        {/* Checkbox */}
                                                        <div className="shrink-0 mt-1 md:mt-0">
                                                            <input 
                                                                type="checkbox" 
                                                                checked={isSelected}
                                                                onChange={(e) => {
                                                                    if (e.target.checked) setSelectedIds(p => [...p, invoice.id]);
                                                                    else setSelectedIds(p => p.filter(id => id !== invoice.id));
                                                                }}
                                                                className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                                                            />
                                                        </div>
                                                        
                                                        {/* --- UNIVERSAL VIEW (Mobile & Desktop) --- */}
                                                        <div className="flex-1 min-w-0 flex flex-col">
                                                            <div className="flex justify-between items-start gap-3">
                                                                <Link href={`/invoices/${invoice.id}`} className="font-extrabold text-slate-900 text-base md:text-lg hover:text-blue-600 transition-colors block break-words flex-1">
                                                                    {data.supplier_name || t('unknown_supplier')}
                                                                </Link>
                                                                <div className="font-black text-slate-900 text-lg md:text-xl whitespace-nowrap shrink-0 text-right">
                                                                    {data.total_amount ? `${Number(data.total_amount).toFixed(2)} €` : '-'}
                                                                </div>
                                                            </div>
                                                            <div className="flex items-end justify-between mt-2 md:mt-3 border-t border-slate-50 pt-2 md:pt-3">
                                                                <div className="flex flex-col gap-1.5 text-xs text-slate-500">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-mono font-bold text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                                                                            #{data.invoice_number || invoice.id.slice(0, 4)}
                                                                        </span>
                                                                        <span className="font-medium text-slate-600">
                                                                            {new Date(invoice.created_at).toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-3">
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <PeppolStatusBadge status={invoice.ubl_status as any} />
                                                                        <button 
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                togglePaymentStatus(invoice.id, invoice.payment_status);
                                                                            }}
                                                                            className="hover:opacity-80 transition-opacity"
                                                                        >
                                                                            <PeppolStatusBadge status={(invoice.payment_status || 'unpaid') as any} />
                                                                        </button>
                                                                    </div>
                                                                    <Link href={`/invoices/${invoice.id}`} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors border border-slate-100 bg-slate-50">
                                                                        <MoreHorizontal className="w-5 h-5" />
                                                                    </Link>
                                                                </div>
                                                            </div>
                                                        </div>
                                                        
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
