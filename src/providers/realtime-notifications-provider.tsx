'use client'

import {
    createContext,
    useContext,
    useEffect,
    useState,
    useCallback,
    ReactNode,
} from 'react'
import { createClient } from '@/lib/supabase/client'
import type { RealtimeChannel } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'

type Notification = Database['public']['Tables']['notifications']['Row']

interface RealtimeNotificationsContextType {
    notifications: Notification[]
    unreadCount: number
    isConnected: boolean
    markAsRead: (notificationId: string) => Promise<void>
    markAllAsRead: () => Promise<void>
}

const RealtimeNotificationsContext =
    createContext<RealtimeNotificationsContextType | null>(null)

export function RealtimeNotificationsProvider({
    children,
}: {
    children: ReactNode
}) {
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const [channel, setChannel] = useState<RealtimeChannel | null>(null)
    const supabase = createClient()

    const unreadCount = notifications.filter((n) => !n.is_read).length

    // Subscribe to notifications for current user
    useEffect(() => {
        const setupSubscription = async () => {
            const {
                data: { user },
            } = await supabase.auth.getUser()
            if (!user) return

            // Fetch initial notifications
            const { data } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(50)

            if (data) setNotifications(data)

            // Subscribe to realtime changes
            const newChannel = supabase
                .channel(`user-notifications-${user.id}`)
                .on(
                    'postgres_changes',
                    {
                        event: 'INSERT',
                        schema: 'public',
                        table: 'notifications',
                        filter: `user_id=eq.${user.id}`,
                    },
                    (payload) => {
                        setNotifications((prev) => [payload.new as Notification, ...prev])
                    }
                )
                .on(
                    'postgres_changes',
                    {
                        event: 'UPDATE',
                        schema: 'public',
                        table: 'notifications',
                        filter: `user_id=eq.${user.id}`,
                    },
                    (payload) => {
                        setNotifications((prev) =>
                            prev.map((n) =>
                                n.id === (payload.new as Notification).id
                                    ? (payload.new as Notification)
                                    : n
                            )
                        )
                    }
                )
                .subscribe((status) => {
                    setIsConnected(status === 'SUBSCRIBED')
                })

            setChannel(newChannel)
        }

        setupSubscription()

        return () => {
            if (channel) {
                supabase.removeChannel(channel)
            }
        }
    }, [supabase]) // eslint-disable-line react-hooks/exhaustive-deps

    const markAsRead = useCallback(
        async (notificationId: string) => {
            const { error } = await supabase
                .from('notifications')
                .update({ is_read: true })
                .eq('id', notificationId)

            if (error) throw error
        },
        [supabase]
    )

    const markAllAsRead = useCallback(async () => {
        const {
            data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', user.id)
            .eq('is_read', false)

        if (error) throw error
    }, [supabase])

    return (
        <RealtimeNotificationsContext.Provider
            value={{
                notifications,
                unreadCount,
                isConnected,
                markAsRead,
                markAllAsRead,
            }}
        >
            {children}
        </RealtimeNotificationsContext.Provider>
    )
}

export const useRealtimeNotifications = () => {
    const context = useContext(RealtimeNotificationsContext)
    if (!context) {
        throw new Error(
            'useRealtimeNotifications must be used within a RealtimeNotificationsProvider'
        )
    }
    return context
}
