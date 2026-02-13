'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
    console.log("INVOKING LOGIN ACTION");
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
    })

    if (error) {
        console.error("Login error:", error.message);
        redirect(`/login?error=${encodeURIComponent(error.message)}`)
    }

    revalidatePath('/dashboard', 'layout')
    redirect('/dashboard')
}

export async function signup(formData: FormData) {
    console.log("INVOKING SIGNUP ACTION");
    const supabase = await createClient()

    const email = formData.get('email') as string
    const password = formData.get('password') as string

    console.log("Attempting signup for:", email);

    const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/api/auth/callback`,
        },
    })

    if (error) {
        console.error("Signup error for", email, ":", error.message);
        redirect(`/login?error=${encodeURIComponent(error.message)}`)
    }

    console.log("Signup result for", email, ":", data);

    // Note: If email confirmation is on, the user is not automatically logged in.
    // They might need to check their emails.
    revalidatePath('/dashboard', 'layout')
    redirect('/dashboard')
}
