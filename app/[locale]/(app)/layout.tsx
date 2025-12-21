
import { BottomNav } from "@/components/bottom-nav";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center">
            <main className="w-full max-w-md bg-white min-h-screen shadow-2xl relative pb-24">
                {children}
                <BottomNav />
            </main>
        </div>
    );
}
