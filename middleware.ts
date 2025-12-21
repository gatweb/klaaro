import { type NextRequest } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'
import { updateSession } from '@/utils/supabase/middleware'

const intlMiddleware = createMiddleware(routing)

export async function middleware(request: NextRequest) {
    const response = intlMiddleware(request)

    // Check if there is a redirect (e.g. / -> /fr)
    if (response.headers.get('Location')) {
        return response
    }

    // Chain Supabase auth with the response from next-intl
    return await updateSession(request, response)
}

export const config = {
    matcher: [
        '/',
        '/(fr|en|nl)/:path*',
        '/((?!_next|_vercel|.*\\..*).*)'
    ],
}
