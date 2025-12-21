'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ScanLine, Coins } from 'lucide-react'
import { cn } from '@/lib/utils'

export function BottomNav() {
    const pathname = usePathname()

    const tabs = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Scan', href: '/scan', icon: ScanLine },
        { name: 'Crédits', href: '/credits', icon: Coins },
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
                            href={tab.href}
                            className={cn(
                                "flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors",
                                isActive
                                    ? "text-blue-600"
                                    : "text-slate-500 hover:text-slate-900"
                            )}
                        >
                            <Icon className={cn("h-6 w-6", isActive && "fill-current/20")} />
                            {tab.name}
                        </Link>
                    )
                })}
            </div>
        </nav>
    )
}
