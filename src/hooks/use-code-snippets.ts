'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type CodeSnippet = Database['public']['Tables']['code_snippets']['Row']
type CodeSnippetInsert = Database['public']['Tables']['code_snippets']['Insert']

/**
 * Bypass Pattern Hook: Fetches code snippets directly from Supabase (REST)
 * Uses RLS policies for authorization
 * This is a "Standard Fetch" feature per the spec (not Realtime)
 */
export function useCodeSnippets(groupId?: string) {
    const [snippets, setSnippets] = useState<CodeSnippet[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const supabase = createClient()

    const fetchSnippets = useCallback(async () => {
        if (!groupId) {
            setLoading(false)
            return
        }

        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('code_snippets')
                .select('*')
                .eq('group_id', groupId)
                .order('created_at', { ascending: false })

            if (error) throw error
            setSnippets(data || [])
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
        }
    }, [supabase, groupId])

    useEffect(() => {
        fetchSnippets()
    }, [fetchSnippets])

    const addSnippet = useCallback(
        async (snippet: Omit<CodeSnippetInsert, 'group_id' | 'created_by'>) => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user || !groupId) throw new Error('Not authenticated')

            const { error } = await supabase.from('code_snippets').insert({
                ...snippet,
                group_id: groupId,
                created_by: user.id,
            })

            if (error) throw error
            await fetchSnippets()
        },
        [supabase, groupId, fetchSnippets]
    )

    const updateSnippet = useCallback(
        async (snippetId: string, updates: Partial<CodeSnippet>) => {
            const { error } = await supabase
                .from('code_snippets')
                .update({ ...updates, updated_at: new Date().toISOString() })
                .eq('id', snippetId)

            if (error) throw error
            await fetchSnippets()
        },
        [supabase, fetchSnippets]
    )

    const deleteSnippet = useCallback(
        async (snippetId: string) => {
            const { error } = await supabase
                .from('code_snippets')
                .delete()
                .eq('id', snippetId)

            if (error) throw error
            await fetchSnippets()
        },
        [supabase, fetchSnippets]
    )

    return {
        snippets,
        loading,
        error,
        refetch: fetchSnippets,
        addSnippet,
        updateSnippet,
        deleteSnippet,
    }
}
