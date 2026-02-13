'use client'

import { Link, usePathname } from '@/i18n/routing'
import { LayoutDashboard, ScanLine, Wallet, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useTranslations } from 'next-intl'

export function BottomNav() {
    const pathname = usePathname()
    const [credits, setCredits] = useState<number | null>(null)
    const supabase = createClient()
    const t = useTranslations('Nav')

    useEffect(() => {
        async function fetchCredits() {
            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase
                    .from('profiles')
                    .select('credits')
                    .eq('id', user.id)
                    .single()
                setCredits(data?.credits ?? 0)
            }
        }
        fetchCredits()
    }, [pathname])

    const tabs = [
        { name: t('dashboard'), href: '/dashboard', icon: LayoutDashboard },
        { name: t('scan'), href: '/scan', icon: ScanLine },
        { name: t('credits'), href: '/credits', icon: Wallet, badge: credits },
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
