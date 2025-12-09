'use client'

import { useEffect, useRef, useState } from 'react'
import { useRealtimeChat } from '@/providers'
import { useAuth } from '@/providers/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { Send, Pin, Loader2, MoreHorizontal, Reply, ArrowUp, Trash2, X, CornerDownRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { Database } from '@/types/database.types'

type Message = Database['public']['Tables']['messages']['Row'] & {
    reply_to_id?: string | null
}
type Profile = Database['public']['Tables']['profiles']['Row']

interface ChatInterfaceProps {
    groupId: string
    groupName: string
    onBack?: () => void
}

export function ChatInterface({ groupId, groupName, onBack }: ChatInterfaceProps) {
    const { messages, isConnected, sendMessage, subscribeToGroup, deleteMessage } =
        useRealtimeChat()
    const { user } = useAuth()
    const [inputValue, setInputValue] = useState('')
    const [sending, setSending] = useState(false)
    const [profiles, setProfiles] = useState<Record<string, Profile>>({})
    const [replyingTo, setReplyingTo] = useState<Message | null>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const supabase = createClient()
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

    // Subscribe to group on mount
    useEffect(() => {
        subscribeToGroup(groupId)
    }, [groupId, subscribeToGroup])

    // Fetch profiles for message authors
    useEffect(() => {
        const userIds = [...new Set(messages.map((m) => m.user_id))]

        setProfiles((prev) => {
            const missingIds = userIds.filter((id) => !prev[id])

            if (missingIds.length > 0) {
                supabase
                    .from('profiles')
                    .select('*')
                    .in('id', missingIds)
                    .then(({ data }) => {
                        if (data) {
                            const newProfiles = data.reduce(
                                (acc, profile) => {
                                    acc[profile.id] = profile
                                    return acc
                                },
                                {} as Record<string, Profile>
                            )
                            setProfiles((p) => ({ ...p, ...newProfiles }))
                        }
                    })
            }
            return prev
        })
    }, [messages, supabase])

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
    }, [messages, replyingTo]) // Scroll when reply UI opens too

    const handleSend = async () => {
        if (!inputValue.trim() || sending) return

        try {
            setSending(true)
            await sendMessage(inputValue.trim(), groupId, replyingTo?.id)
            setInputValue('')
            setReplyingTo(null)
        } catch (error) {
            console.error('Failed to send message:', error)
        } finally {
            setSending(false)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSend()
        }
    }

    const handleReply = (message: Message) => {
        setReplyingTo(message)
        inputRef.current?.focus()
    }

    const handleBump = async (message: Message) => {
        try {
            await sendMessage('Bump 🚀', groupId, message.id)
        } catch (error) {
            console.error('Failed to bump message:', error)
        }
    }

    const [messageToDelete, setMessageToDelete] = useState<string | null>(null)

    const handleDelete = (messageId: string) => {
        setMessageToDelete(messageId)
    }

    const confirmDelete = async () => {
        if (!messageToDelete) return
        try {
            await deleteMessage(messageToDelete)
        } catch (error) {
            console.error('Failed to delete message:', error)
        } finally {
            setMessageToDelete(null)
        }
    }

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    const pinnedMessages = messages.filter((m) => m.is_pinned)
    const regularMessages = messages.filter((m) => !m.is_pinned)

    return (
        <div className="flex h-full flex-col rounded-lg border bg-card shadow-sm overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b bg-muted/40 px-4 py-3 shadow-sm z-10">
                <div className="flex items-center gap-3">
                    {onBack && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="lg:hidden -ml-2 h-8 w-8"
                            onClick={onBack}
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                width="24"
                                height="24"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="h-5 w-5"
                            >
                                <path d="m15 18-6-6 6-6" />
                            </svg>
                        </Button>
                    )}
                    <div>
                        <h2 className="font-semibold text-foreground flex items-center gap-2">
                            {groupName}
                        </h2>
                        <div className="flex items-center gap-1.5">
                            <span className={cn(
                                "h-2 w-2 rounded-full",
                                isConnected ? "bg-green-500 animate-pulse" : "bg-yellow-500"
                            )} />
                            <span className="text-xs text-muted-foreground">
                                {isConnected ? 'Online' : 'Connecting...'}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Pinned Messages */}
            {pinnedMessages.length > 0 && (
                <div className="border-b bg-amber-50/50 dark:bg-amber-950/10 px-4 py-2">
                    <div className="flex items-center gap-2 text-xs font-medium text-amber-600 dark:text-amber-400 mb-1">
                        <Pin className="h-3 w-3" />
                        <span>Pinned</span>
                    </div>
                    {pinnedMessages.map((msg) => (
                        <div key={msg.id} className="text-xs text-muted-foreground pl-5 border-l-2 border-amber-200 dark:border-amber-900 ml-1">
                            <span className="font-medium text-foreground">
                                {profiles[msg.user_id]?.username || 'Unknown'}:
                            </span>{' '}
                            {msg.content}
                        </div>
                    ))}
                </div>
            )}

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-auto p-4 bg-muted/10">
                <div className="space-y-6">


                    {regularMessages.map((message, index) => {
                        const profile = profiles[message.user_id]
                        const isOwn = message.user_id === user?.id
                        const prevMessage = regularMessages[index - 1]

                        // Show avatar if: first message, or different user from previous, or time gap > 5 mins
                        const isBrandNewGroup = !prevMessage ||
                            prevMessage.user_id !== message.user_id ||
                            (new Date(message.created_at).getTime() - new Date(prevMessage.created_at).getTime() > 5 * 60 * 1000)

                        // Show date separator
                        const showDateSeparator = !prevMessage ||
                            new Date(message.created_at).toDateString() !== new Date(prevMessage.created_at).toDateString()

                        // Find replied message
                        const repliedMessage = message.reply_to_id
                            ? messages.find(m => m.id === message.reply_to_id)
                            : null
                        const repliedProfile = repliedMessage
                            ? profiles[repliedMessage.user_id]
                            : null

                        return (
                            <div key={message.id}>
                                {showDateSeparator && (
                                    <div className="flex justify-center my-6">
                                        <span className="text-[10px] font-medium text-muted-foreground/60 bg-muted px-3 py-1 rounded-full uppercase tracking-wider">
                                            {format(new Date(message.created_at), 'MMM d, yyyy')}
                                        </span>
                                    </div>
                                )}
                                <div
                                    className={cn(
                                        'flex gap-3 group',
                                        isOwn && 'flex-row-reverse',
                                        !isBrandNewGroup && 'mt-1',
                                        isBrandNewGroup && 'mt-4'
                                    )}
                                >
                                    {/* Avatar Column */}
                                    <div className="w-8 flex-shrink-0 flex flex-col justify-end">
                                        {(isBrandNewGroup && !isOwn) && (
                                            <Avatar className="h-8 w-8 ring-2 ring-background">
                                                <AvatarImage src={profile?.avatar_url || ''} />
                                                <AvatarFallback className="text-[10px] bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-0">
                                                    {getInitials(profile?.username || 'U')}
                                                </AvatarFallback>
                                            </Avatar>
                                        )}
                                    </div>

                                    {/* Message Content */}
                                    <div
                                        className={cn(
                                            'max-w-[75%] space-y-1',
                                            isOwn && 'items-end'
                                        )}
                                    >
                                        {(isBrandNewGroup && !isOwn) && (
                                            <div className="flex items-center gap-2 ml-1">
                                                <span className="text-xs font-semibold text-foreground/80">
                                                    {profile?.username || 'Unknown'}
                                                </span>
                                                <span className="text-[10px] text-muted-foreground">
                                                    {format(new Date(message.created_at), 'h:mm a')}
                                                </span>
                                            </div>
                                        )}

                                        <div className={cn("group/msg flex items-end gap-2", isOwn && "flex-row-reverse")}>
                                            <div className="relative">
                                                {/* Reply Indicator */}
                                                {repliedMessage && (
                                                    <div className={cn(
                                                        "flex items-center gap-1 text-xs text-muted-foreground mb-1",
                                                        isOwn ? "justify-end" : "justify-start"
                                                    )}>
                                                        <CornerDownRight className="h-3 w-3" />
                                                        <span>
                                                            Replying to <span className="font-medium">{repliedProfile?.username || 'Unknown'}</span>
                                                        </span>
                                                    </div>
                                                )}

                                                <div
                                                    className={cn(
                                                        'px-4 py-2.5 text-sm shadow-sm break-words relative',
                                                        isOwn
                                                            ? 'bg-primary text-primary-foreground rounded-2xl rounded-tr-sm'
                                                            : 'bg-white dark:bg-card border text-card-foreground rounded-2xl rounded-tl-sm'
                                                    )}
                                                >
                                                    {/* Reply Content Preview (optional, kept simple for now) */}
                                                    {message.content}
                                                </div>
                                            </div>

                                            {/* Actions Menu */}
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-6 w-6 opacity-0 group-hover/msg:opacity-100 transition-opacity rounded-full"
                                                    >
                                                        <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align={isOwn ? "end" : "start"}>
                                                    <DropdownMenuItem onClick={() => handleReply(message)}>
                                                        <Reply className="mr-2 h-4 w-4" />
                                                        Reply
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleBump(message)}>
                                                        <ArrowUp className="mr-2 h-4 w-4" />
                                                        Bump
                                                    </DropdownMenuItem>
                                                    {isOwn && (
                                                        <DropdownMenuItem
                                                            onClick={() => handleDelete(message.id)}
                                                            className="text-destructive focus:text-destructive"
                                                        >
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Unsend
                                                        </DropdownMenuItem>
                                                    )}
                                                </DropdownMenuContent>
                                            </DropdownMenu>

                                            {isOwn && isBrandNewGroup && (
                                                <span className="text-[10px] text-muted-foreground opacity-0 group-hover/msg:opacity-100 transition-opacity self-center mb-1">
                                                    {format(new Date(message.created_at), 'h:mm a')}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Input */}
            <div className="border-t bg-background p-4 flex flex-col gap-2">
                {replyingTo && (
                    <div className="flex items-center justify-between bg-muted/30 px-3 py-2 rounded-lg border-l-4 border-primary">
                        <div className="flex flex-col gap-0.5 max-w-[90%]">
                            <span className="text-xs font-semibold text-primary">
                                Replying to {profiles[replyingTo.user_id]?.username || 'Unknown'}
                            </span>
                            <span className="text-xs text-muted-foreground truncate">
                                {replyingTo.content}
                            </span>
                        </div>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setReplyingTo(null)}
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    </div>
                )}
                <div className="flex gap-2 items-end">
                    <Input
                        ref={inputRef}
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder={replyingTo ? "Type your reply..." : "Type a message..."}
                        disabled={sending}
                        className="flex-1 min-h-[44px] py-3 bg-muted/50 border-0 focus-visible:ring-1 focus-visible:ring-primary/20 focus-visible:bg-background transition-colors"
                    />
                    <Button
                        onClick={handleSend}
                        disabled={sending || !inputValue.trim()}
                        size="icon"
                        className={cn(
                            "h-11 w-11 shrink-0 rounded-xl transition-all",
                            inputValue.trim() ? "bg-primary" : "bg-muted text-muted-foreground hover:bg-muted/80"
                        )}
                    >
                        {sending ? (
                            <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                            <Send className="h-5 w-5" />
                        )}
                    </Button>
                </div>
            </div>

            <AlertDialog open={!!messageToDelete} onOpenChange={(open) => !open && setMessageToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete this message for everyone in the group. This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
