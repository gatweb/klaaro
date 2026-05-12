import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import InvoiceDetailClient from './client-page'

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()

    // Fetch current user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) notFound()

    // Fetch Invoice (Enforce ownership)
    const { data: invoice, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .single()

    if (error || !invoice) {
        notFound()
    }

    // Fetch User Profile (for email/preview contexts)
    let userProfile = null
    const { data: profileData } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    userProfile = profileData ? { ...profileData, email: user.email } : { email: user.email }

    return (
        <InvoiceDetailClient
            invoice={invoice}
            userProfile={userProfile}
        />
    )
}
