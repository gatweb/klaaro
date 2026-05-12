'use server'

import { createClient } from '@/utils/supabase/server'
import { InvoiceData } from '@/lib/mistral'
import { revalidatePath } from 'next/cache'

import { generateUBL } from '@/lib/ubl'

export async function saveInvoice(data: InvoiceData, isB2B: boolean = true) {
    const supabase = await createClient()
    console.log(">>> SAVE INVOICE ATTEMPT", { invoice_number: data.invoice_number, isB2B });

    // Get current user
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        throw new Error('Vous devez être connecté pour sauvegarder une facture.')
    }

    // Try to fetch profile for UBL, but don't block if missing
    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    const ublXml = generateUBL(data, profile || { company_name: user.email })

    const { data: insertedInvoice, error } = await supabase.from('invoices').insert({
        user_id: user.id,
        extracted_data: data, // JSONB column
        is_b2b: isB2B,
        ubl_xml: ublXml, // Save the generated XML
        status: 'validated', // lowercase enum match
        created_at: new Date().toISOString(),
    }).select().single()

    if (error) {
        console.error('Error saving invoice:', error)
        throw new Error('Impossible de sauvegarder la facture.')
    }

    revalidatePath('/')
    return { success: true, invoice: insertedInvoice }
}

export async function updateInvoice(id: string, data: InvoiceData, isB2B: boolean = true) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    // Regenerate UBL
    const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    const ublXml = generateUBL(data, profile || { company_name: user.email })

    console.log(">>> UPDATE INVOICE ATTEMPT", { id, invoice_number: data.invoice_number, isB2B });
    const { data: updatedRows, error } = await supabase
        .from('invoices')
        .update({
            extracted_data: data,
            is_b2b: isB2B,
            ubl_xml: ublXml
        })
        .eq('id', id)
        .eq('user_id', user.id)
        .select()

    if (error) {
        console.error(">>> UPDATE INVOICE ERROR:", error);
        throw error
    }

    if (!updatedRows || updatedRows.length === 0) {
        console.error(">>> UPDATE INVOICE FAILED: No row updated. Check if ID exists and belongs to user.", { id, userId: user.id });
        throw new Error("Erreur : La facture n'a pas pu être mise à jour (non trouvée ou accès refusé).")
    }

    console.log(">>> UPDATE INVOICE SUCCESS");
    revalidatePath('/dashboard')
    revalidatePath(`/invoices/${id}`)
    return { success: true }
}

export async function updateUBLStatus(id: string, status: 'draft' | 'ubl_generated' | 'downloaded' | 'archived') {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const updateData: any = { ubl_status: status }
    if (status === 'downloaded') {
        updateData.ubl_downloaded_at = new Date().toISOString()
    }

    const { error } = await supabase
        .from('invoices')
        .update(updateData)
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) throw error

    // Log the event
    await supabase.from('peppol_logs').insert({
        invoice_id: id,
        user_id: user.id,
        event_type: status === 'downloaded' ? 'download' : 'status_update',
        payload: { status }
    })

    revalidatePath(`/invoices/${id}`)
    return { success: true }
}

export async function updatePaymentStatus(id: string, status: 'paid' | 'unpaid') {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase
        .from('invoices')
        .update({ payment_status: status })
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) throw error
    revalidatePath('/dashboard')
    revalidatePath(`/invoices/${id}`)
    return { success: true }
}

export async function updateInvoiceStatus(id: string, status: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase
        .from('invoices')
        .update({ ubl_status: status })
        .eq('id', id)
        .eq('user_id', user.id)

    if (error) throw error
    revalidatePath('/dashboard')
    return { success: true }
}

export async function deleteInvoices(ids: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const { error } = await supabase
        .from('invoices')
        .delete()
        .in('id', ids)
        .eq('user_id', user.id)

    if (error) throw error
    revalidatePath('/dashboard')
    return { success: true }
}
