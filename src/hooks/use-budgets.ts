'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type Budget = Database['public']['Tables']['budgets']['Row']
type BudgetInsert = Database['public']['Tables']['budgets']['Insert']
type BudgetUpdate = Database['public']['Tables']['budgets']['Update']

/**
 * Bypass Pattern Hook: Fetches budgets directly from Supabase (REST)
 * Uses RLS policies for authorization
 * This is a "Standard Fetch" feature per the spec (not Realtime)
 */
export function useBudgets(groupId?: string) {
    const [budgets, setBudgets] = useState<Budget[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<Error | null>(null)
    const supabase = createClient()

    const fetchBudgets = useCallback(async () => {
        if (!groupId) {
            setLoading(false)
            return
        }

        try {
            setLoading(true)
            const { data, error } = await supabase
                .from('budgets')
                .select('*')
                .eq('group_id', groupId)
                .order('created_at', { ascending: false })

            if (error) throw error
            setBudgets(data || [])
        } catch (err) {
            setError(err as Error)
        } finally {
            setLoading(false)
        }
    }, [supabase, groupId])

    useEffect(() => {
        fetchBudgets()
    }, [fetchBudgets])

    const addBudget = useCallback(
        async (budget: Omit<BudgetInsert, 'group_id' | 'created_by'>) => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user || !groupId) throw new Error('Not authenticated')

            const { error } = await supabase.from('budgets').insert({
                ...budget,
                group_id: groupId,
                created_by: user.id,
            })

            if (error) throw error
            await fetchBudgets()
        },
        [supabase, groupId, fetchBudgets]
    )

    const updateBudget = useCallback(
        async (budgetId: string, updates: BudgetUpdate) => {
            const { error } = await supabase
                .from('budgets')
                .update({ ...updates, updated_at: new Date().toISOString() })
                .eq('id', budgetId)

            if (error) throw error
            await fetchBudgets()
        },
        [supabase, fetchBudgets]
    )

    const deleteBudget = useCallback(
        async (budgetId: string) => {
            const { error } = await supabase
                .from('budgets')
                .delete()
                .eq('id', budgetId)

            if (error) throw error
            await fetchBudgets()
        },
        [supabase, fetchBudgets]
    )

    // Calculate totals
    const totalAmount = budgets.reduce((sum, b) => sum + Number(b.price), 0)
    const approvedAmount = budgets
        .filter((b) => b.status === 'approved')
        .reduce((sum, b) => sum + Number(b.price), 0)
    const pendingAmount = budgets
        .filter((b) => b.status === 'pending')
        .reduce((sum, b) => sum + Number(b.price), 0)

    return {
        budgets,
        loading,
        error,
        refetch: fetchBudgets,
        addBudget,
        updateBudget,
        deleteBudget,
        totalAmount,
        approvedAmount,
        pendingAmount,
    }
}
