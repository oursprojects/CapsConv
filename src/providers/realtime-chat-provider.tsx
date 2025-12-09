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
import { useAuth } from '@/providers/auth-provider'

type Message = Database['public']['Tables']['messages']['Row'] & {
    reply_to_id?: string | null
}

interface RealtimeChatContextType {
    messages: Message[]
    isConnected: boolean
    subscribeToGroup: (groupId: string) => void
    unsubscribeFromGroup: () => void
    sendMessage: (content: string, groupId: string, replyToId?: string) => Promise<void>
    deleteMessage: (messageId: string) => Promise<void>
}

const RealtimeChatContext = createContext<RealtimeChatContextType | undefined>(
    undefined
)

export function RealtimeChatProvider({ children }: { children: React.ReactNode }) {
    const [messages, setMessages] = useState<Message[]>([])
    const [isConnected, setIsConnected] = useState(false)
    const supabaseRef = useRef(createClient())
    const channelRef = useRef<ReturnType<
        typeof supabaseRef.current.channel
    > | null>(null)
    const currentGroupIdRef = useRef<string | null>(null)
    const { user } = useAuth()

    const subscribeToGroup = useCallback((groupId: string) => {
        if (currentGroupIdRef.current === groupId) return

        if (channelRef.current) {
            channelRef.current.unsubscribe()
        }

        currentGroupIdRef.current = groupId
        const supabase = supabaseRef.current

        // Fetch initial messages
        supabase
            .from('messages')
            .select('*')
            .eq('group_id', groupId)
            .order('created_at', { ascending: true })
            .then(({ data }) => {
                if (data) setMessages(data)
            })

        // Subscribe to changes
        const channel = supabase
            .channel(`group-chat:${groupId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `group_id=eq.${groupId}`,
                },
                (payload) => {
                    const newMessage = payload.new as Message
                    setMessages((prev) => {
                        if (prev.some((m) => m.id === newMessage.id)) {
                            return prev
                        }
                        return [...prev, newMessage]
                    })
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'messages',
                    filter: `group_id=eq.${groupId}`,
                },
                (payload) => {
                    setMessages((prev) =>
                        prev.map((msg) =>
                            msg.id === (payload.new as Message).id
                                ? (payload.new as Message)
                                : msg
                        )
                    )
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'DELETE',
                    schema: 'public',
                    table: 'messages',
                },
                (payload) => {
                    setMessages((prev) =>
                        prev.filter((msg) => msg.id !== (payload.old as Message).id)
                    )
                }
            )
            .subscribe((status) => {
                setIsConnected(status === 'SUBSCRIBED')
            })

        channelRef.current = channel
    }, [])

    const unsubscribeFromGroup = useCallback(() => {
        if (channelRef.current) {
            channelRef.current.unsubscribe()
            channelRef.current = null
        }
        currentGroupIdRef.current = null
        setMessages([])
        setIsConnected(false)
    }, [])

    const sendMessage = useCallback(
        async (content: string, groupId: string, replyToId?: string) => {
            if (!user) return

            const newMessage = {
                content,
                group_id: groupId,
                user_id: user.id,
                reply_to_id: replyToId || null,
            }

            // Optimistic update
            const tempId = crypto.randomUUID()
            const optimisticMessage = {
                ...newMessage,
                id: tempId,
                created_at: new Date().toISOString(),
                is_pinned: false,
            } as Message

            setMessages((prev) => [...prev, optimisticMessage])

            const { error, data } = await supabaseRef.current
                .from('messages')
                .insert(newMessage as any)
                .select()
                .single()

            if (error) {
                // Remove optimistic message on error
                setMessages((prev) => prev.filter((m) => m.id !== tempId))
                throw error
            }

            // Replace optimistic message with real one
            setMessages((prev) => {
                // Check if the real message was already added by the subscription
                const alreadyExists = prev.some((m) => m.id === data.id)
                if (alreadyExists) {
                    // If so, just remove the optimistic message
                    return prev.filter((m) => m.id !== tempId)
                }
                // Otherwise replace optimistic with real
                return prev.map((m) => (m.id === tempId ? data : m))
            })
        },
        [user]
    )

    const deleteMessage = useCallback(async (messageId: string) => {
        // Optimistic update
        const originalMessages = [...messages]
        setMessages((prev) => prev.filter((m) => m.id !== messageId))

        const { error } = await supabaseRef.current
            .from('messages')
            .delete()
            .eq('id', messageId)

        if (error) {
            // Revert on error
            setMessages(originalMessages)
            console.error('Failed to delete message:', error)
            throw error
        }
    }, [messages])

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (channelRef.current) {
                channelRef.current.unsubscribe()
            }
        }
    }, [])

    return (
        <RealtimeChatContext.Provider
            value={{
                messages,
                isConnected,
                sendMessage,
                subscribeToGroup,
                unsubscribeFromGroup,
                deleteMessage,
            }}
        >
            {children}
        </RealtimeChatContext.Provider>
    )
}

export const useRealtimeChat = () => {
    const context = useContext(RealtimeChatContext)
    if (!context) {
        throw new Error('useRealtimeChat must be used within a RealtimeChatProvider')
    }
    return context
}

