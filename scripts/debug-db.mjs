
import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: '.env.local' })

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY // Use service role for bypass RLS

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing env vars')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function testUpdate() {
    console.log('Testing column existence...')
    const { error } = await supabase
        .from('profiles')
        .update({ peppol_id: 'test' })
        .eq('id', 'non-existent-id') // We just want to check schema

    if (error) {
        console.log('SUPABASE ERROR:', error.code, error.message)
        if (error.code === '42703') {
            console.log('CONFIRMED: Column peppol_id is missing.')
        }
    } else {
        console.log('Update successful (no error from schema)')
    }
}

testUpdate()
