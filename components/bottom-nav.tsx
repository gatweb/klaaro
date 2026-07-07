'use client'

import { Link, usePathname } from '@/i18n/routing'
import { LayoutDashboard, ScanLine, Wallet, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useTranslations } from 'next-intl'

export function BottomNav() {
    const pathname = usePathname()
    const [isPro, setIsPro] = useState(false)
    const [scansCount, setScansCount] = useState<number | null>(null)
    const supabase = createClient()
    const t = useTranslations('Nav')

    useEffect(() => {
        async function fetchBillingStatus() {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('is_pro')
                    .eq('id', user.id)
                    .single()
                const proStatus = profile?.is_pro ?? false
                setIsPro(proStatus)

                if (!proStatus) {
                    const startOfMonth = new Date();
                    startOfMonth.setDate(1);
                    startOfMonth.setHours(0, 0, 0, 0);

                    const { count } = await supabase
                        .from('peppol_logs')
                        .select('*', { count: 'exact', head: true })
                        .eq('user_id', user.id)
                        .eq('event_type', 'ocr_scan')
                        .gte('created_at', startOfMonth.toISOString());
                    setScansCount(count || 0)
                } else {
                    setScansCount(null)
                }
            }
        }
        fetchBillingStatus()
    }, [pathname])

    const tabs = [
        { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('scan'), href: '/scan', icon: ScanLine },
        { name: t('credits'), href: '/subscription', icon: Wallet, badge: isPro ? undefined : (scansCount !== null ? `${scansCount}/3` : undefined) },
        { name: t('profile'), href: '/profile', icon: User },
    ]

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-white pb-safe pt-2">
            <div className="mx-auto flex h-16 max-w-md items-center justify-around px-4">
                {tabs.map((tab) => {
                    const Icon = tab.icon
                    const isActive = pathname === tab.href

                    return (
                        <Link
                            key={tab.name}
                            href={tab.href as any}
                            className={cn(
                                "relative flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                                isActive
                                    ? "text-blue-600"
                                    : "text-slate-500 hover:text-slate-900"
                            )}
                        >
                            <div className="relative">
                                <Icon className={cn("h-6 w-6", isActive && "fill-current/20")} />
                                {tab.badge !== undefined && tab.badge !== null && (
                                    <span className="absolute -right-2 -top-2 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[8px] font-bold text-white ring-2 ring-white">
                                        {tab.badge}
                                    </span>
                                )}
                            </div>
                            {tab.name}
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
