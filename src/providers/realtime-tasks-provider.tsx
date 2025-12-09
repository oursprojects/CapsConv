'use client'

import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    useRef,
    ReactNode,
} from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

type Task = Database['public']['Tables']['tasks']['Row']
type TaskStatus = Database['public']['Enums']['task_status']

interface RealtimeTasksContextType {
    tasks: Task[]
    isConnected: boolean
    subscribeToGroup: (groupId: string) => void
    unsubscribeFromGroup: () => void
    updateTaskStatus: (taskId: string, status: TaskStatus) => Promise<void>
    createTask: (task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => Promise<void>
    deleteTask: (taskId: string) => Promise<void>
}

const RealtimeTasksContext = createContext<RealtimeTasksContextType | null>(null)

export function RealtimeTasksProvider({ children }: { children: ReactNode }) {
    const [tasks, setTasks] = useState<Task[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const channelRef = useRef<RealtimeChannel | null>(null)
    const currentGroupIdRef = useRef<string | null>(null)
    const supabaseRef = useRef(createClient())

    const subscribeToGroup = useCallback((groupId: string) => {
        const supabase = supabaseRef.current

        // Skip if already subscribed to this group
        if (currentGroupIdRef.current === groupId) {
            return
        }

        if (channelRef.current) {
            supabase.removeChannel(channelRef.current)
            channelRef.current = null
        }

        currentGroupIdRef.current = groupId

        // Fetch initial tasks
        supabase
            .from('tasks')
            .select('*, profiles(username)')
            .eq('group_id', groupId)
            .order('created_at', { ascending: false })
            .then(({ data }) => {
                if (data) setTasks(data)
            })

        // Subscribe to realtime changes
        const newChannel = supabase
            .channel(`group-tasks-${groupId}`)
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'tasks',
                    filter: `group_id=eq.${groupId}`,
                },
                async (payload) => {
                    if (payload.eventType === 'INSERT') {
                        // Fetch the full task with profile
                        const { data } = await supabase
                            .from('tasks')
                            .select('*, profiles(username)')
                            .eq('id', payload.new.id)
                            .single()

                        if (data) {
                            setTasks((prev) => [data as Task, ...prev])
                        }
                    } else if (payload.eventType === 'UPDATE') {
                        // Fetch the full task with profile
                        const { data } = await supabase
                            .from('tasks')
                            .select('*, profiles(username)')
                            .eq('id', payload.new.id)
                            .single()

                        if (data) {
                            setTasks((prev) =>
                                prev.map((task) =>
                                    task.id === data.id ? (data as Task) : task
                                )
                            )
                        }
                    } else if (payload.eventType === 'DELETE') {
                        setTasks((prev) =>
                            prev.filter((task) => task.id !== (payload.old as Task).id)
                        )
                    }
                }
            )
            .subscribe((status) => {
                setIsConnected(status === 'SUBSCRIBED')
            })

        channelRef.current = newChannel
    }, [])

    const unsubscribeFromGroup = useCallback(() => {
        const supabase = supabaseRef.current
        if (channelRef.current) {
            supabase.removeChannel(channelRef.current)
            channelRef.current = null
            currentGroupIdRef.current = null
            setTasks([])
            setIsConnected(false)
        }
    }, [])

    const updateTaskStatus = useCallback(
        async (taskId: string, status: TaskStatus) => {
            const supabase = supabaseRef.current
            const { error } = await supabase
                .from('tasks')
                .update({ status, updated_at: new Date().toISOString() })
                .eq('id', taskId)

            if (error) throw error
        },
        []
    )

    const createTask = useCallback(
        async (task: Omit<Task, 'id' | 'created_at' | 'updated_at'>) => {
            const supabase = supabaseRef.current
            const { error } = await supabase.from('tasks').insert(task)
            if (error) throw error
        },
        []
    )

    const deleteTask = useCallback(
        async (taskId: string) => {
            // Optimistic update: Remove task immediately from UI
            const originalTasks = [...tasks]
            setTasks((prev) => prev.filter((t) => t.id !== taskId))

            const supabase = supabaseRef.current
            const { error, count } = await supabase
                .from('tasks')
                .delete({ count: 'exact' })
                .eq('id', taskId)

            if (error || count === 0) {
                // Revert optimistic update on failure
                setTasks(originalTasks)
                if (error) throw error
                if (count === 0) throw new Error('Permission denied or task not found')
            }
        },
        [tasks]
    )

    useEffect(() => {
        return () => {
            const supabase = supabaseRef.current
            if (channelRef.current) {
                supabase.removeChannel(channelRef.current)
            }
        }
    }, [])

    return (
        <RealtimeTasksContext.Provider
            value={{
                tasks,
                isConnected,
                subscribeToGroup,
                unsubscribeFromGroup,
                updateTaskStatus,
                createTask,
                deleteTask,
            }}
        >
            {children}
        </RealtimeTasksContext.Provider>
    )
}

export const useRealtimeTasks = () => {
    const context = useContext(RealtimeTasksContext)
    if (!context) {
        throw new Error('useRealtimeTasks must be used within a RealtimeTasksProvider')
    }
    return context
}

