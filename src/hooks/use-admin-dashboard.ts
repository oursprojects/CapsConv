'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type Profile = Database['public']['Tables']['profiles']['Row']

/**
 * Bypass Pattern Hook: Admin dashboard data fetching
 * Uses RLS policies - only admins can access this data
 */
export function useAdminDashboard() {
    const [users, setUsers] = useState<Profile[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const [storageHealth, setStorageHealth] = useState<{
        totalRows: number
        inactiveUsers: number
    } | null>(null)
    const supabase = createClient()

    const fetchUsers = useCallback(
        async (searchQuery?: string) => {
            try {
                setLoading(true)
                let query = supabase.from('profiles').select('*')

                if (searchQuery) {
                    query = query.ilike('username', `%${searchQuery}%`)
                }

                const { data, error } = await query.order('created_at', {
                    ascending: false,
                })

                if (error) throw error
                setUsers(data || [])
            } catch (err) {
                setError(err as Error)
            } finally {
                setLoading(false)
            }
        },
        [supabase]
    )

    const fetchStorageHealth = useCallback(async () => {
        try {
            // Get total user count
            const { count: totalRows } = await supabase
                .from('profiles')
                .select('*', { count: 'exact', head: true })

            // Get inactive users (last active > 12 months ago)
            const twelveMonthsAgo = new Date()
            twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

            const { count: inactiveUsers } = await supabase
                .from('profiles')
                .select('*', { count: 'exact', head: true })
                .lt('last_active_at', twelveMonthsAgo.toISOString())

            setStorageHealth({
                totalRows: totalRows || 0,
                inactiveUsers: inactiveUsers || 0,
            })
        } catch (err) {
            console.error('Error fetching storage health:', err)
        }
    }, [supabase])

    useEffect(() => {
        fetchUsers()
        fetchStorageHealth()
    }, [fetchUsers, fetchStorageHealth])

    const updateUserRole = useCallback(
        async (
            userId: string,
            role: Database['public']['Enums']['global_role']
        ) => {
            const { error } = await supabase
                .from('profiles')
                .update({ global_role: role })
                .eq('id', userId)

            if (error) throw error
            await fetchUsers()
        },
        [supabase, fetchUsers]
    )

    const searchUsers = useCallback(
        async (query: string) => {
            await fetchUsers(query)
        },
        [fetchUsers]
    )

    // "Account Sunset" logic - flag inactive users
    const flagInactiveUsers = useCallback(async () => {
        const twelveMonthsAgo = new Date()
        twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12)

        // This would be used to identify users for potential cleanup
        const { data } = await supabase
            .from('profiles')
            .select('id, username, last_active_at')
            .lt('last_active_at', twelveMonthsAgo.toISOString())

        return data || []
    }, [supabase])

    return {
        users,
        loading,
        error,
        storageHealth,
        refetch: fetchUsers,
        updateUserRole,
        searchUsers,
        flagInactiveUsers,
        refetchStorageHealth: fetchStorageHealth,
    }
}
