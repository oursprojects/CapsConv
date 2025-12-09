import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

// Note: This client should ONLY be used in server contexts (API routes, Server Actions)
// NEVER expose this to the client-side.
export const createAdminClient = () => {
    return createClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
            auth: {
                autoRefreshToken: false,
                persistSession: false,
            },
        }
    )
}
