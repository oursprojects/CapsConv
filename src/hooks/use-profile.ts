'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type Profile = Database['public']['Tables']['profiles']['Row']

/**
 * Bypass Pattern Hook: Fetches user profile directly from Supabase
 * Uses RLS policies for authorization (no API routes needed)
 */
export function useProfile(userId?: string) {
    const [profile, setProfile] = useState<Profile | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const supabase = createClient()

    const fetchProfile = useCallback(async () => {
        if (!userId) {
            setLoading(false)
            return
        }

        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', userId)
                .single()

            if (error) throw error
            setProfile(data)
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
        }
    }, [supabase, userId])

    useEffect(() => {
        fetchProfile()
    }, [fetchProfile])

    const updateProfile = useCallback(
        async (updates: Partial<Profile>) => {
            if (!userId) return

            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', userId)

            if (error) throw error
            await fetchProfile()
        },
        [supabase, userId, fetchProfile]
    )

    return { profile, loading, error, refetch: fetchProfile, updateProfile }
}

/**
 * Hook to get current user's profile
 */
export function useCurrentProfile() {
    const [userId, setUserId] = useState<string | undefined>()
    const supabase = createClient()

    useEffect(() => {
        supabase.auth.getUser().then(({ data: { user } }) => {
            setUserId(user?.id)
        })
    }, [supabase])

    return useProfile(userId)
}
