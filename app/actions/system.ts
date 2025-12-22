'use server';

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

export async function restartServer() {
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
        return { success: false, error: error.message };
    }
}

export async function getSystemStatus() {
    const cwd = process.cwd();
    return {
        cwd,
        env: {
            NODE_ENV: process.env.NODE_ENV,
            MISTRAL_KEY_SET: !!process.env.MISTRAL_API_KEY,
            MISTRAL_KEY_LEN: process.env.MISTRAL_API_KEY?.length || 0,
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
