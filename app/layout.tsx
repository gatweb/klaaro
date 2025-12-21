import type { Metadata } from 'next';

export const metadata: Metadata = {
    title: 'Klaaro',
    description: 'Facturation simplifiée',
};

// This is the global root layout.
// It is used for not-found pages and other global errors outside of [locale].
export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="fr">
            <body>{children}</body>
        </html>
    );
}
