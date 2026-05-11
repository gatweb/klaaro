'use server'

import { createClient } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { validateBelgianVAT } from '@/lib/validation'

export async function getProfile() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return null

    const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

    if (error) {
        console.error('Error fetching profile:', error)
        return null
    }

    return data
}

export async function updateProfile(formData: FormData) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) throw new Error('Unauthorized')

    const company_name = formData.get('company_name') as string
    const vat_number = (formData.get('vat_number') as string || '').trim()
    const address = formData.get('address') as string
    const peppol_id = (formData.get('peppol_id') as string || '').trim()
    const brand_color = (formData.get('brand_color') as string || '#2563eb').trim()

    if (vat_number && !validateBelgianVAT(vat_number)) {
        return { success: false, error: 'Numéro de TVA invalide. Format attendu: BE0XXXXXXXXX avec somme de contrôle valide.' }
    }

    const { error } = await supabase
        .from('profiles')
        .update({
            company_name,
            vat_number: vat_number.replace(/\s/g, '').toUpperCase(),
            address,
            peppol_id,
            brand_color,
        })
        .eq('id', user.id)

    if (error) {
        console.error('Error updating profile:', error)
        return { success: false, error: 'Erreur lors de la mise à jour du profil.' }
    }

    revalidatePath('/profile')
    revalidatePath('/dashboard')
    return { success: true }
}
