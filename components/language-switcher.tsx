'use client';

import { useLocale } from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import { ChangeEvent, useTransition } from 'react';

export default function LanguageSwitcher() {
    const locale = useLocale();
    const router = useRouter();
    const pathname = usePathname();
    const [isPending, startTransition] = useTransition();

    const onSelectChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const nextLocale = e.target.value;
        startTransition(() => {
            // Simple replacement of locale segment
            // This assumes the path always starts with /locale
            // A more robust way uses next-intl/navigation specific hooks if setup
            // But for this project structure /fr/..., simply replacing the first segment works
            const segments = pathname.split('/');
            segments[1] = nextLocale;
            router.replace(segments.join('/'));
        });
    };

    return (
        <label className="relative inline-flex items-center">
            <span className="sr-only">Langue</span>
            <select
                defaultValue={locale}
                className="bg-white/50 border border-slate-200 text-slate-700 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 backdrop-blur-sm"
                onChange={onSelectChange}
                disabled={isPending}
            >
                <option value="fr">🇫🇷 FR</option>
                <option value="en">🇬🇧 EN</option>
                <option value="nl">🇳🇱 NL</option>
            </select>
        </label>
    );
}
