import dns from 'dns'
dns.setServers(['1.1.1.1', '8.8.8.8'])

import { createClient } from '@supabase/supabase-js'
import dotenv from 'dotenv'
import fs from 'fs'

// Load .env first
const envConfig = dotenv.parse(fs.readFileSync('.env'))
const envLocalConfig = fs.existsSync('.env.local') ? dotenv.parse(fs.readFileSync('.env.local')) : {}

// Try hosted first or local fallback
const supabaseUrl = envConfig.NEXT_PUBLIC_SUPABASE_URL || envLocalConfig.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = envLocalConfig.SUPABASE_SERVICE_ROLE_KEY || envConfig.SUPABASE_SERVICE_ROLE_KEY

console.log('Connecting to Supabase at:', supabaseUrl)

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing env vars')
    process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

async function inspectSchema() {
    const { data: tables, error: tablesError } = await supabase
        .from('invoices')
        .select('*')
        .limit(1)

    if (tablesError) {
        console.error('Error fetching invoices:', tablesError)
    } else {
        console.log('Invoices columns:', tables.length > 0 ? Object.keys(tables[0]) : 'No invoices rows found')
    }

    const { data: logs, error: logsError } = await supabase
        .from('peppol_logs')
        .select('*')
        .limit(1)
    if (logsError) {
        console.error('Error fetching peppol_logs:', logsError)
    } else {
        console.log('peppol_logs columns:', logs.length > 0 ? Object.keys(logs[0]) : 'No peppol_logs rows found')
    }
}

inspectSchema()
