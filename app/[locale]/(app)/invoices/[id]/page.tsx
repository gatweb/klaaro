import { createClient } from '@/utils/supabase/server'
import { notFound } from 'next/navigation'
import InvoiceDetailClient from './client-page'

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params
    const supabase = await createClient()

    // Fetch Invoice
    const { data: invoice, error } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', id)
        .single()

    if (error || !invoice) {
        notFound()
    }

    // Fetch User Profile (for email/preview contexts)
    const { data: { user } } = await supabase.auth.getUser()
    let userProfile = null
    if (user) {
        const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        userProfile = data ? { ...data, email: user.email } : { email: user.email }
    }

    return (
        <InvoiceDetailClient
            invoice={invoice}
            userProfile={userProfile}
        />
    )
}
