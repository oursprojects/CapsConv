import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import type { Database } from '@/types/database.types'

export async function updateSession(request: NextRequest) {
    let supabaseResponse = NextResponse.next({
        request,
    })

    const supabase = createServerClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
                    supabaseResponse = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) =>
                        supabaseResponse.cookies.set(name, value, options)
                    )
                },
            },
        }
    )

    // IMPORTANT: Avoid writing any logic between createServerClient and
    // supabase.auth.getUser().
    const { data: { user } } = await supabase.auth.getUser()

    // --- ANTIGRAVITY: CUSTOM LOGIC START ---

    // 1. Fetch System Settings
    // We use a try/catch or simple check to avoid blocking if table doesn't exist yet
    let maintenanceMode = false
    try {
        const { data: settings } = await supabase
            .from('system_settings')
            .select('maintenance_mode')
            .single()
        if (settings) {
            maintenanceMode = settings.maintenance_mode
        }
    } catch (e) {
        // Ignore error, assume false
    }

    const path = request.nextUrl.pathname
    const redirect = (target: string) => NextResponse.redirect(new URL(target, request.url))

    // 2. Maintenance Mode Check
    if (maintenanceMode) {
        // Always allow auth endpoints (callbacks) and static assets
        // Also allow local API routes if needed, but for now just auth
        if (path.startsWith('/auth') || path.includes('.')) {
            // allow
        } else {
            if (user) {
                // User logged in: check if Admin/Privileged
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('global_role')
                    .eq('id', user.id)
                    .single()

                const canBypass = profile?.global_role === 'global_admin' || profile?.global_role === 'privileged_user'

                if (canBypass) {
                    // Admins landing on maintenance page should probably be working
                    // but we won't force them away, just allow access everywhere.
                    // Actually, if they are on /maintenance explicitly, let them see it.
                    // If they are on other pages, let them work.
                } else {
                    // Normal user -> Force Maintenance Page
                    if (path !== '/maintenance') {
                        return redirect('/maintenance')
                    }
                }
            } else {
                // User NOT logged in
                // Allow /login so admins can get in
                // Allow /maintenance so users see it
                if (path !== '/maintenance' && path !== '/login') {
                    return redirect('/maintenance')
                }
            }
        }
    } else {
        // Maintenance OFF
        // If user tries to visit maintenance page, redirect to home/dashboard
        if (path === '/maintenance') {
            return redirect('/dashboard')
        }

        // 3. Auth Enforcement
        if (!user) {
            // Not logged in
            // Protect Dashboard and Root
            if (path.startsWith('/dashboard') || path === '/') {
                return redirect('/login')
            }
        } else {
            // Logged in
            // Redirect away from Login/Signup/Root to Dashboard
            if (path.startsWith('/login') || path.startsWith('/signup') || path === '/') {
                return redirect('/dashboard')
            }
        }
    }

    // --- ANTIGRAVITY: CUSTOM LOGIC END ---

    return supabaseResponse
}
