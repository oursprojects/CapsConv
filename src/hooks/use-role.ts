'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type GlobalRole = Database['public']['Enums']['global_role']

export function useCurrentUserRole() {
    const [role, setRole] = useState<GlobalRole | null>(null)
    const [loading, setLoading] = useState(true)
    const supabase = createClient()

    useEffect(() => {
        async function fetchRole() {
            const { data: { user } } = await supabase.auth.getUser()

            if (!user) {
                setLoading(false)
                return
            }

            const { data: profile } = await supabase
                .from('profiles')
                .select('global_role')
                .eq('id', user.id)
                .single()

            if (profile) {
                setRole(profile.global_role)
            }
            setLoading(false)
        }

        fetchRole()
    }, [supabase])

    const canCreateGroups = role === 'global_admin' || role === 'privileged_user'
    const canManageTasks = role === 'global_admin' || role === 'privileged_user'
    const canManageBudgets = role === 'global_admin' || role === 'privileged_user'
    const canManageSnippets = role === 'global_admin' || role === 'privileged_user'
    const isAdmin = role === 'global_admin'

    return {
        role,
        loading,
        canCreateGroups,
        canManageTasks,
        canManageBudgets,
        canManageSnippets,
        isAdmin,
    }
}
