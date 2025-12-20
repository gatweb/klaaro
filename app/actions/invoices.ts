'use server'

import { createClient } from '@/utils/supabase/server'
import { InvoiceData } from '@/lib/mistral'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

export async function saveInvoice(data: InvoiceData) {
    const supabase = await createClient()

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        throw new Error('Vous devez être connecté pour sauvegarder une facture.')
    }

    const { error } = await supabase.from('invoices').insert({
        user_id: user.id,
        extracted_data: data, // JSONB column
        status: 'validated', // lowercase enum match
        created_at: new Date().toISOString(),
    })

    if (error) {
        console.error('Error saving invoice:', error)
        throw new Error('Impossible de sauvegarder la facture.')
    }

    revalidatePath('/')
    redirect('/')
}
