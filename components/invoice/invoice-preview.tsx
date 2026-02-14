import { useTranslations } from 'next-intl'
import { InvoiceData } from '@/lib/mistral'

interface InvoicePreviewProps {
    data: InvoiceData
    userProfile?: {
        company_name?: string
        address?: string
        vat_number?: string
        email?: string
    } | null
}

/**
 * Total Stand-alone InvoicePreview component.
 * Optimized for html2canvas by using 100% inline styles and hex colors.
 */
export function InvoicePreview({ data, userProfile }: InvoicePreviewProps) {
    const t = useTranslations('Scan.preview')

    const colors = {
        white: '#ffffff',
        slate50: '#f8fafc',
        slate100: '#f1f5f9',
        slate200: '#e2e8f0',
        slate300: '#cbd5e1',
        slate400: '#94a3b8',
        slate500: '#64748b',
        slate700: '#334155',
        slate800: '#1e293b',
        slate900: '#0f172a',
        blue500: '#3b82f6',
        blue600: '#2563eb',
        purple500: '#a855f7'
    }

    const s = {
        card: {
            backgroundColor: colors.white,
            padding: '24px',
            border: `1px solid ${colors.slate200}`,
            position: 'relative' as const,
            fontFamily: 'monospace',
            fontSize: '13px',
            color: colors.slate800,
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            width: '100%',
            maxWidth: '100%',
            boxSizing: 'border-box' as const
        },
        gradient: {
            position: 'absolute' as const,
            top: 0,
            left: 0,
            width: '100%',
            height: '8px',
            background: `linear-gradient(to right, ${colors.blue500}, ${colors.purple500})`
        },
        header: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: '32px'
        },
        title: {
            fontSize: '24px',
            fontWeight: 'bold',
            textTransform: 'uppercase' as const,
            letterSpacing: '2px',
            color: colors.slate900,
            margin: 0
        },
        subtitle: {
            color: colors.slate500,
            marginTop: '4px',
            margin: 0
        },
        supplierBox: {
            textAlign: 'right' as const
        },
        badge: {
            marginBottom: '16px',
            padding: '16px',
            backgroundColor: colors.slate50,
            borderRadius: '8px',
            display: 'flex',
            justifyContent: 'space-between'
        },
        table: {
            width: '100%',
            borderCollapse: 'collapse' as const,
            marginBottom: '32px'
        },
        th: {
            borderBottom: `1px solid ${colors.slate200}`,
            fontSize: '12px',
            color: colors.slate500,
            textTransform: 'uppercase' as const,
            padding: '8px 0',
            textAlign: 'left' as const
        },
        td: {
            padding: '8px 0',
            borderBottom: `1px solid ${colors.slate100}`
        },
        totalRow: {
            display: 'flex',
            justifyContent: 'space-between',
            padding: '4px 0'
        },
        grandTotal: {
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '18px',
            fontWeight: 'bold',
            color: colors.blue600,
            borderTop: `1px solid ${colors.slate100}`,
            paddingTop: '8px',
            marginTop: '8px'
        },
        footer: {
            marginTop: '32px',
            paddingTop: '16px',
            borderTop: `1px dashed ${colors.slate300}`
        }
    }

    return (
        <div id="invoice-capture" style={s.card}>
            <div style={s.gradient} />

            {/* Header */}
            <div style={s.header}>
                <div>
                    <h2 style={s.title}>{t('title')}</h2>
                    <p style={s.subtitle}>#{data.invoice_number}</p>
                </div>
                <div style={s.supplierBox}>
                    <p style={{ fontWeight: 'bold', margin: 0 }}>{data.supplier_name}</p>
                    {data.supplier_address && (
                        <p style={{ fontSize: '12px', color: colors.slate500, maxWidth: '200px', margin: '4px 0 0 auto' }}>
                            {data.supplier_address}
                        </p>
                    )}
                    {data.supplier_vat && <p style={{ fontSize: '12px', color: colors.slate500, margin: 0 }}>{data.supplier_vat}</p>}
                </div>
            </div>

            {/* Date */}
            <div style={s.badge}>
                <span style={{ textTransform: 'uppercase', fontSize: '12px', fontWeight: 'bold', color: colors.slate500 }}>{t('issueDate')}</span>
                <span style={{ fontWeight: 'bold' }}>{data.invoice_date}</span>
            </div>

            {/* Items */}
            <table style={s.table}>
                <thead>
                    <tr>
                        <th style={s.th}>{t('description')}</th>
                        <th style={{ ...s.th, textAlign: 'right' }}>{t('qty')}</th>
                        <th style={{ ...s.th, textAlign: 'right' }}>{t('unitPrice')}</th>
                        <th style={{ ...s.th, textAlign: 'right' }}>{t('total')}</th>
                    </tr>
                </thead>
                <tbody>
                    {(data.items || []).map((item, idx) => (
                        <tr key={idx}>
                            <td style={s.td}>{item.description}</td>
                            <td style={{ ...s.td, textAlign: 'right' }}>{item.quantity}</td>
                            <td style={{ ...s.td, textAlign: 'right' }}>{(item.unit_price || 0).toFixed(2)}</td>
                            <td style={{ ...s.td, textAlign: 'right', fontWeight: 'bold' }}>{(item.total || 0).toFixed(2)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>

            {/* Totals Box */}
            <div style={{ marginLeft: 'auto', maxWidth: '300px' }}>
                <div style={s.totalRow}>
                    <span>{t('amountExcl')}</span>
                    <span>{((data.total_amount || 0) - (data.tax_amount || 0)).toFixed(2)} €</span>
                </div>
                <div style={{ ...s.totalRow, color: colors.slate500 }}>
                    <span>{t('totalVat')}</span>
                    <span>{(data.tax_amount || 0).toFixed(2)} €</span>
                </div>
                <div style={s.grandTotal}>
                    <span>{t('totalIncl')}</span>
                    <span>{(data.total_amount || 0).toFixed(2)} €</span>
                </div>
            </div>

            {/* Client Info */}
            <div style={s.footer}>
                <p style={{ fontSize: '12px', color: colors.slate400, fontWeight: 'bold', textTransform: 'uppercase', margin: '0 0 4px 0' }}>{t('billedTo')}</p>
                {userProfile ? (
                    <div>
                        <p style={{ fontWeight: 'bold', color: colors.slate700, margin: 0 }}>
                            {userProfile.company_name || userProfile.email || 'Client'}
                        </p>
                        {userProfile.address && <p style={{ fontSize: '12px', color: colors.slate500, margin: 0 }}>{userProfile.address}</p>}
                        {userProfile.vat_number && <p style={{ fontSize: '12px', color: colors.slate500, margin: 0 }}>{userProfile.vat_number}</p>}
                    </div>
                ) : (
                    <p style={{ fontWeight: 'bold', color: colors.slate700, margin: 0 }}>{t('loading')}</p>
                )}
            </div>
        </div>
    )
}
