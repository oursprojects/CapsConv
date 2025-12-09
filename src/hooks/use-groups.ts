'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type Group = Database['public']['Tables']['groups']['Row']
type GroupMember = Database['public']['Tables']['group_members']['Row'] & {
    profiles?: Database['public']['Tables']['profiles']['Row']
}

/**
 * Bypass Pattern Hook: Fetches groups and members
 */
export function useGroups() {
    const [groups, setGroups] = useState<Group[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const supabase = createClient()

    const fetchGroups = useCallback(async () => {
        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('groups')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setGroups(data || [])
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
        }
    }, [supabase])

    useEffect(() => {
        fetchGroups()
    }, [fetchGroups])

    const createGroup = useCallback(
        async (name: string, description?: string) => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) throw new Error('Not authenticated')

            const { data, error } = await supabase
                .from('groups')
                .insert({
                    name,
                    description,
                    created_by: user.id,
                })
                .select()
                .single()

            if (error) throw error

            // Add creator as a member
            await supabase.from('group_members').insert({
                group_id: data.id,
                user_id: user.id,
                custom_assignment: 'Owner',
            })

            await fetchGroups()
            return data
        },
        [supabase, fetchGroups]
    )

    const deleteGroup = useCallback(
        async (groupId: string) => {
            // First delete all group members
            const { error: membersError } = await supabase
                .from('group_members')
                .delete()
                .eq('group_id', groupId)

            if (membersError) throw membersError

            // Then delete the group
            const { error } = await supabase
                .from('groups')
                .delete()
                .eq('id', groupId)

            if (error) throw error

            await fetchGroups()
        },
        [supabase, fetchGroups]
    )

    return {
        groups,
        loading,
        error,
        refetch: fetchGroups,
        createGroup,
        deleteGroup,
    }
}

/**
 * Hook for fetching members of a specific group
 */
export function useGroupMembers(groupId?: string) {
    const [members, setMembers] = useState<GroupMember[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const supabase = createClient()

    const fetchMembers = useCallback(async () => {
        if (!groupId) {
            setLoading(false)
            return
        }

        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('group_members')
                .select(
                    `
          *,
          profiles (*)
        `
                )
                .eq('group_id', groupId)

            if (error) throw error
            setMembers(data || [])
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
        }
    }, [supabase, groupId])

    useEffect(() => {
        fetchMembers()
    }, [fetchMembers])

    const addMember = useCallback(
        async (userId: string, customAssignment?: string) => {
            if (!groupId) throw new Error('No group selected')

            const { error } = await supabase.from('group_members').insert({
                group_id: groupId,
                user_id: userId,
                custom_assignment: customAssignment,
            })

            if (error) throw error
            await fetchMembers()
        },
        [supabase, groupId, fetchMembers]
    )

    const removeMember = useCallback(
        async (userId: string) => {
            if (!groupId) throw new Error('No group selected')

            const { error } = await supabase
                .from('group_members')
                .delete()
                .eq('group_id', groupId)
                .eq('user_id', userId)

            if (error) throw error
            await fetchMembers()
        },
        [supabase, groupId, fetchMembers]
    )

    return {
        members,
        loading,
        error,
        refetch: fetchMembers,
        addMember,
        removeMember,
    }
}
