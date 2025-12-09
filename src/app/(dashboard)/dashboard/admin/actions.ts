'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { revalidatePath } from 'next/cache'

export async function deleteUser(userId: string) {
    const supabase = await createClient()

    // 1. Verify Requestor is Admin
    const {
        data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
        return { error: 'Unauthorized' }
    }

    const { data: profile } = await supabase
        .from('profiles')
        .select('global_role')
        .eq('id', user.id)
        .single()

    if (profile?.global_role !== 'global_admin') {
        return { error: 'Unauthorized: Only admins can delete users.' }
    }

    // 2. Perform Deletion via Admin Client
    try {
        const adminClient = createAdminClient()
        const { error } = await adminClient.auth.admin.deleteUser(userId)

        if (error) {
            console.error('Error deleting user:', error)
            return { error: error.message }
        }

        revalidatePath('/dashboard/admin')
        return { success: true }
    } catch (error) {
        console.error('Unexpected error during user deletion:', error)
        return { error: 'Failed to delete user. Ensure SUPABASE_SERVICE_ROLE_KEY is set.' }
    }
}
