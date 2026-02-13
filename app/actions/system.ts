'use server';

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

import { createClient } from '@/utils/supabase/server';

const execAsync = promisify(exec);

// List of admin emails - in a real app, this should be in the DB or env
const ADMIN_EMAILS = [
    'contact@klaaro.be', // Example admin email
    process.env.ADMIN_EMAIL, // Allow setting via env
].filter(Boolean);

export async function restartServer() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user || !ADMIN_EMAILS.includes(user.email)) {
        console.warn(`Unauthorized restart attempt by ${user?.email || 'anonymous'}`);
        return { success: false, error: 'Unauthorized: Admin access required.' };
    }

    try {
        const restartFile = path.resolve(process.cwd(), 'tmp/restart.txt');
        // Ensure tmp dir exists
        const tmpDir = path.dirname(restartFile);
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true });
        }

        await execAsync(`touch "${restartFile}"`);
        return { success: true, message: 'Server restart triggered. Please wait 10-15 seconds.' };
    } catch (error: any) {
        console.error('Restart failed:', error);
        return { success: false, error: 'Internal server error during restart' };
    }
}

export async function getSystemStatus() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user || !ADMIN_EMAILS.includes(user.email)) {
        return { error: 'Unauthorized' };
    }

    const cwd = process.cwd();
    const isProd = process.env.NODE_ENV === 'production';

    return {
        cwd: isProd ? '[REDACTED]' : cwd,
        env: {
            NODE_ENV: process.env.NODE_ENV,
            MISTRAL_KEY_SET: !!process.env.MISTRAL_API_KEY,
            MISTRAL_KEY_LEN: isProd ? 0 : (process.env.MISTRAL_API_KEY?.length || 0),
            SUPABASE_URL_SET: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
        },
        files: {
            env: fs.existsSync(path.resolve(cwd, '.env')),
            envLocal: fs.existsSync(path.resolve(cwd, '.env.local')),
            prodEnv: fs.existsSync(path.resolve(cwd, 'production.env')),
            restartTxt: fs.existsSync(path.resolve(cwd, 'tmp/restart.txt')),
        }
    };
}
