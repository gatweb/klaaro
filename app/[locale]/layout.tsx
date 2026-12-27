import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from 'sonner';
import { Inter, Outfit } from "next/font/google";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import GoogleAnalytics from '@/components/google-analytics';

const inter = Inter({ subsets: ["latin"], variable: '--font-inter' });
const outfit = Outfit({ subsets: ["latin"], variable: '--font-outfit' });

export const metadata: Metadata = {
    title: "Klaaro, vos factures prêtes pour Peppol",
    description: "Photographiez une facture, Klaaro crée le fichier UBL pour votre logiciel comptable.",
    manifest: "/manifest.json",
    appleWebApp: {
        capable: true,
        statusBarStyle: "black-translucent",
        title: "Klaaro",
    },
    icons: {
        icon: [
            { url: "/logo-klaaro.png" },
            { url: "/logo-klaaro.png", sizes: "32x32", type: "image/png" },
            { url: "/logo-klaaro.png", sizes: "16x16", type: "image/png" },
        ],
        shortcut: "/logo-klaaro.png",
        apple: "/logo-klaaro.png",
    }
};

export const viewport: Viewport = {
    themeColor: "#2563EB",
    width: "device-width",
    initialScale: 1,
};




export default async function LocaleLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    // Ensure that the incoming `locale` is valid
    if (!routing.locales.includes(locale as any)) {
        notFound();
    }

    // Providing all messages to the client
    const messages = await getMessages();

    return (
        <html lang={locale} className={`${inter.variable} ${outfit.variable} antialiased bg-slate-50`} suppressHydrationWarning>
            <GoogleAnalytics GA_MEASUREMENT_ID="G-MR1Z24DCKW" />
            <body className="min-h-screen pb-safe">
                <NextIntlClientProvider messages={messages}>
                    {children}
                    <Toaster position="top-center" richColors />
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
