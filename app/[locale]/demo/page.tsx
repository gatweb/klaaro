import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { DemoExperience } from '@/components/demo/demo-experience';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'Demo' });
    return { title: `${t('title')} | Klaaro`, description: t('intro') };
}

export default function DemoPage() {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <SiteHeader />
            <DemoExperience />
            <SiteFooter />
        </div>
    );
}
