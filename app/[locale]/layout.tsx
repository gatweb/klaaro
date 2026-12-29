import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from 'sonner';
import { Instrument_Sans, Newsreader } from "next/font/google";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import GoogleAnalytics from '@/components/google-analytics';

const texte = Instrument_Sans({ subsets: ["latin"], variable: '--font-texte' });
const titre = Newsreader({ subsets: ["latin"], axes: ['opsz'], variable: '--font-titre' });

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
            { url: "/icone-klaaro.png" },
            { url: "/icone-klaaro.png", sizes: "32x32", type: "image/png" },
            { url: "/icone-klaaro.png", sizes: "16x16", type: "image/png" },
        ],
        shortcut: "/icone-klaaro.png",
        apple: "/icone-klaaro.png",
    }
};

export const viewport: Viewport = {
    themeColor: "#f7f4ee",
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
        <html lang={locale} className={`${texte.variable} ${titre.variable} antialiased bg-slate-50`} suppressHydrationWarning>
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
