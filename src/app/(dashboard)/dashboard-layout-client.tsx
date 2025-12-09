'use client'

import { ReactNode, useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import type { Database } from '@/types/database.types'
import {
    MessageSquare,
    LayoutDashboard,
    ClipboardList,
    DollarSign,
    Code2,
    Settings,
    Shield,
    LogOut,
    Bell,
    Users,
    Info,
    ChevronDown,
    Menu,
    Check,
    Download,
    Smartphone,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetContent, SheetTrigger, SheetClose, SheetTitle } from '@/components/ui/sheet'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import {
    AuthProvider,
    RealtimeChatProvider,
    RealtimeTasksProvider,
    RealtimeNotificationsProvider,
} from '@/providers'
import { signOut } from '../(auth)/actions'
import { createClient } from '@/lib/supabase/client'

type Profile = Database['public']['Tables']['profiles']['Row']
type Notification = Database['public']['Tables']['notifications']['Row']

interface DashboardLayoutClientProps {
    children: ReactNode
    user: User
    profile: Profile | null
}

// PWA Install prompt interface
interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

// Main navigation items
const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/dashboard/chat', label: 'Chat', icon: MessageSquare },
    { href: '/dashboard/tasks', label: 'Tasks', icon: ClipboardList },
    { href: '/dashboard/budget', label: 'Budget', icon: DollarSign },
    { href: '/dashboard/snippets', label: 'Snippets', icon: Code2 },
    { href: '/dashboard/groups', label: 'Groups', icon: Users },
]

// Bottom nav items (mobile) - subset of main items
const bottomNavItems = [
    { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
    { href: '/dashboard/chat', label: 'Chat', icon: MessageSquare },
    { href: '/dashboard/tasks', label: 'Tasks', icon: ClipboardList },
    { href: '/dashboard/groups', label: 'Groups', icon: Users },
]

const adminItems = [
    { href: '/dashboard/admin', label: 'Admin Panel', icon: Shield },
]

export function DashboardLayoutClient({
    children,
    user,
    profile,
}: DashboardLayoutClientProps) {
    const pathname = usePathname()
    const [mounted, setMounted] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [notificationOpen, setNotificationOpen] = useState(false)
    const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
    const [showInstallButton, setShowInstallButton] = useState(false)

    // Set mounted after hydration to prevent Radix ID mismatches
    useEffect(() => {
        setMounted(true)
    }, [])
    const supabase = createClient()

    const isAdmin = profile?.global_role === 'global_admin'
    const isPrivileged = profile?.global_role === 'privileged_user' || isAdmin

    // Handle PWA install prompt
    useEffect(() => {
        const handler = (e: Event) => {
            e.preventDefault()
            setDeferredPrompt(e as BeforeInstallPromptEvent)
            setShowInstallButton(true)
        }

        window.addEventListener('beforeinstallprompt', handler)

        // Check if app is already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            setShowInstallButton(false)
        }

        return () => window.removeEventListener('beforeinstallprompt', handler)
    }, [])

    const handleInstallClick = async () => {
        if (!deferredPrompt) return

        deferredPrompt.prompt()
        const { outcome } = await deferredPrompt.userChoice

        if (outcome === 'accepted') {
            setShowInstallButton(false)
        }
        setDeferredPrompt(null)
    }

    // Fetch notifications
    useEffect(() => {
        const fetchNotifications = async () => {
            const { data } = await supabase
                .from('notifications')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false })
                .limit(10)

            if (data) {
                setNotifications(data)
            }
        }

        fetchNotifications()
    }, [supabase, user.id])

    const unreadCount = notifications.filter(n => !n.is_read).length

    const markAsRead = async (notificationId: string) => {
        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId)

        setNotifications(prev =>
            prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
        )
    }

    const markAllAsRead = async () => {
        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', user.id)
            .eq('is_read', false)

        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    }

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    const getRoleBadge = () => {
        if (isAdmin) return { label: 'Admin', variant: 'destructive' as const }
        if (isPrivileged) return { label: 'Privileged', variant: 'default' as const }
        return { label: 'Member', variant: 'secondary' as const }
    }

    const getTimeAgo = (date: string) => {
        const now = new Date()
        const then = new Date(date)
        const diffMs = now.getTime() - then.getTime()
        const diffMins = Math.floor(diffMs / 60000)
        const diffHours = Math.floor(diffMs / 3600000)
        const diffDays = Math.floor(diffMs / 86400000)

        if (diffMins < 1) return 'Just now'
        if (diffMins < 60) return `${diffMins}m ago`
        if (diffHours < 24) return `${diffHours}h ago`
        return `${diffDays}d ago`
    }

    const roleBadge = getRoleBadge()
    const allNavItems = isAdmin ? [...navItems, ...adminItems] : navItems

    return (
        <AuthProvider>
            <RealtimeNotificationsProvider>
                <RealtimeChatProvider>
                    <RealtimeTasksProvider>
                        <div className="min-h-screen flex flex-col bg-background">
                            {/* Top Header/Navbar */}
                            <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                                <div className="flex h-14 sm:h-16 items-center px-4 sm:px-6">
                                    {/* Logo - CC text matching theme */}
                                    <Link href="/dashboard" className="flex items-center gap-2 mr-4">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-sm shadow-md">
                                            CC
                                        </div>
                                        <span className="font-bold text-base sm:text-lg hidden sm:block bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent">
                                            CapsConv
                                        </span>
                                    </Link>

                                    {/* Desktop Navigation */}
                                    <nav className="hidden md:flex items-center gap-1 flex-1">
                                        {allNavItems.map((item) => {
                                            const isActive = pathname === item.href
                                            return (
                                                <Link
                                                    key={item.href}
                                                    href={item.href}
                                                    className={cn(
                                                        "flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors",
                                                        isActive
                                                            ? "bg-primary/10 text-primary"
                                                            : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                                    )}
                                                >
                                                    <item.icon className="h-4 w-4" />
                                                    <span>{item.label}</span>
                                                </Link>
                                            )
                                        })}
                                    </nav>

                                    {/* Right side actions */}
                                    <div className="flex items-center gap-1 sm:gap-2 ml-auto">
                                        {/* PWA Install Button */}
                                        {showInstallButton && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={handleInstallClick}
                                                className="hidden sm:flex items-center gap-2 h-9 text-xs"
                                            >
                                                <Download className="h-4 w-4" />
                                                Install App
                                            </Button>
                                        )}
                                        {showInstallButton && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={handleInstallClick}
                                                className="sm:hidden h-9 w-9"
                                                title="Install App"
                                            >
                                                <Smartphone className="h-5 w-5" />
                                            </Button>
                                        )}

                                        {/* Notifications Popover */}
                                        {mounted ? (
                                            <Popover open={notificationOpen} onOpenChange={setNotificationOpen}>
                                                <PopoverTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="relative h-9 w-9">
                                                        <Bell className="h-5 w-5" />
                                                        {unreadCount > 0 && (
                                                            <span className="absolute -top-0.5 -right-0.5 h-4 w-4 rounded-full bg-destructive text-[10px] font-medium text-destructive-foreground flex items-center justify-center">
                                                                {unreadCount > 9 ? '9+' : unreadCount}
                                                            </span>
                                                        )}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent align="end" className="w-80 p-0">
                                                    <div className="flex items-center justify-between px-4 py-3 border-b">
                                                        <h4 className="font-semibold text-sm">Notifications</h4>
                                                        {unreadCount > 0 && (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-auto py-1 px-2 text-xs"
                                                                onClick={markAllAsRead}
                                                            >
                                                                <Check className="h-3 w-3 mr-1" />
                                                                Mark all read
                                                            </Button>
                                                        )}
                                                    </div>
                                                    <div className="max-h-80 overflow-y-auto">
                                                        {notifications.length === 0 ? (
                                                            <div className="p-6 text-center text-sm text-muted-foreground">
                                                                <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                                                No notifications yet
                                                            </div>
                                                        ) : (
                                                            <div className="divide-y">
                                                                {notifications.map((notification) => (
                                                                    <button
                                                                        key={notification.id}
                                                                        onClick={() => markAsRead(notification.id)}
                                                                        className={cn(
                                                                            "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors",
                                                                            !notification.is_read && "bg-primary/5"
                                                                        )}
                                                                    >
                                                                        <div className="flex items-start gap-3">
                                                                            <div className={cn(
                                                                                "h-2 w-2 rounded-full mt-1.5 shrink-0",
                                                                                notification.is_read ? "bg-transparent" : "bg-primary"
                                                                            )} />
                                                                            <div className="flex-1 min-w-0">
                                                                                <p className="text-sm line-clamp-2">
                                                                                    {notification.content}
                                                                                </p>
                                                                                <p className="text-[10px] text-muted-foreground mt-1">
                                                                                    {getTimeAgo(notification.created_at)}
                                                                                </p>
                                                                            </div>
                                                                        </div>
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                    </div>
                                                </PopoverContent>
                                            </Popover>
                                        ) : (
                                            <Button variant="ghost" size="icon" className="relative h-9 w-9">
                                                <Bell className="h-5 w-5" />
                                            </Button>
                                        )}

                                        {/* Account Menu */}
                                        {mounted ? (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="flex items-center gap-2 h-9 px-2">
                                                        <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                                                            <AvatarImage src={profile?.avatar_url || ''} />
                                                            <AvatarFallback className="text-xs bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                                                                {getInitials(profile?.username || user.email || 'U')}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="hidden sm:flex flex-col items-start">
                                                            <span className="text-sm font-medium leading-none">
                                                                {profile?.username || 'User'}
                                                            </span>
                                                            <Badge variant={roleBadge.variant} className="text-[9px] h-4 px-1.5 mt-0.5">
                                                                {roleBadge.label}
                                                            </Badge>
                                                        </div>
                                                        <ChevronDown className="h-4 w-4 hidden sm:block text-muted-foreground" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-56">
                                                    <DropdownMenuLabel className="font-normal">
                                                        <div className="flex flex-col space-y-1">
                                                            <p className="text-sm font-medium">{profile?.username}</p>
                                                            <p className="text-xs text-muted-foreground truncate">
                                                                {user.email}
                                                            </p>
                                                        </div>
                                                    </DropdownMenuLabel>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem asChild>
                                                        <Link href="/dashboard/settings" className="cursor-pointer">
                                                            <Settings className="mr-2 h-4 w-4" />
                                                            Settings
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem asChild>
                                                        <Link href="/dashboard/about" className="cursor-pointer">
                                                            <Info className="mr-2 h-4 w-4" />
                                                            About
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem asChild>
                                                        <form action={signOut} className="w-full">
                                                            <button
                                                                type="submit"
                                                                className="flex w-full items-center text-destructive cursor-pointer"
                                                            >
                                                                <LogOut className="mr-2 h-4 w-4" />
                                                                Sign out
                                                            </button>
                                                        </form>
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        ) : (
                                            <Button variant="ghost" className="flex items-center gap-2 h-9 px-2">
                                                <Avatar className="h-7 w-7 sm:h-8 sm:w-8">
                                                    <AvatarFallback className="text-xs bg-gradient-to-br from-indigo-500 to-violet-500 text-white">
                                                        {getInitials(profile?.username || user.email || 'U')}
                                                    </AvatarFallback>
                                                </Avatar>
                                            </Button>
                                        )}

                                        {/* Mobile Menu Button */}
                                        {mounted ? (
                                            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                                                <SheetTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
                                                        <Menu className="h-5 w-5" />
                                                    </Button>
                                                </SheetTrigger>
                                                <SheetContent side="right" className="w-[280px] sm:w-[320px] p-0">
                                                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                                                    <div className="flex flex-col h-full">
                                                        {/* Mobile Menu Header */}
                                                        <div className="flex items-center justify-between p-4 border-b">
                                                            <div className="flex items-center gap-2">
                                                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-bold text-sm">
                                                                    CC
                                                                </div>
                                                                <span className="font-bold">CapsConv</span>
                                                            </div>
                                                        </div>

                                                        {/* Mobile Menu Items */}
                                                        <nav className="flex-1 overflow-auto p-4">
                                                            <div className="space-y-1">
                                                                {allNavItems.map((item) => {
                                                                    const isActive = pathname === item.href
                                                                    return (
                                                                        <SheetClose asChild key={item.href}>
                                                                            <Link
                                                                                href={item.href}
                                                                                className={cn(
                                                                                    "flex items-center gap-3 px-3 py-3 text-base font-medium rounded-lg transition-colors",
                                                                                    isActive
                                                                                        ? "bg-primary/10 text-primary"
                                                                                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                                                                                )}
                                                                            >
                                                                                <item.icon className="h-5 w-5" />
                                                                                <span>{item.label}</span>
                                                                            </Link>
                                                                        </SheetClose>
                                                                    )
                                                                })}
                                                            </div>

                                                            <div className="mt-6 pt-6 border-t">
                                                                <p className="text-xs font-medium text-muted-foreground mb-2 px-3">
                                                                    More
                                                                </p>
                                                                {showInstallButton && (
                                                                    <button
                                                                        onClick={handleInstallClick}
                                                                        className="flex w-full items-center gap-3 px-3 py-3 text-base font-medium rounded-lg text-primary hover:bg-primary/10"
                                                                    >
                                                                        <Download className="h-5 w-5" />
                                                                        <span>Install App</span>
                                                                    </button>
                                                                )}
                                                                <SheetClose asChild>
                                                                    <Link
                                                                        href="/dashboard/settings"
                                                                        className="flex items-center gap-3 px-3 py-3 text-base font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                                                                    >
                                                                        <Settings className="h-5 w-5" />
                                                                        <span>Settings</span>
                                                                    </Link>
                                                                </SheetClose>
                                                                <SheetClose asChild>
                                                                    <Link
                                                                        href="/dashboard/about"
                                                                        className="flex items-center gap-3 px-3 py-3 text-base font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                                                                    >
                                                                        <Info className="h-5 w-5" />
                                                                        <span>About</span>
                                                                    </Link>
                                                                </SheetClose>
                                                            </div>
                                                        </nav>

                                                        {/* Mobile Menu Footer */}
                                                        <div className="p-4 border-t">
                                                            <form action={signOut}>
                                                                <button
                                                                    type="submit"
                                                                    className="flex w-full items-center gap-3 px-3 py-3 text-base font-medium rounded-lg text-destructive hover:bg-destructive/10"
                                                                >
                                                                    <LogOut className="h-5 w-5" />
                                                                    <span>Sign out</span>
                                                                </button>
                                                            </form>
                                                        </div>
                                                    </div>
                                                </SheetContent>
                                            </Sheet>
                                        ) : (
                                            <Button variant="ghost" size="icon" className="md:hidden h-9 w-9">
                                                <Menu className="h-5 w-5" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            </header>

                            {/* Main Content */}
                            <main className="flex-1 overflow-auto p-4 sm:p-6 pb-20 md:pb-6">
                                {children}
                            </main>

                            {/* Mobile Bottom Navigation */}
                            <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
                                <div className="flex items-center justify-around h-16">
                                    {bottomNavItems.map((item) => {
                                        const isActive = pathname === item.href
                                        return (
                                            <Link
                                                key={item.href}
                                                href={item.href}
                                                className={cn(
                                                    "flex flex-col items-center gap-1 px-3 py-2 min-w-[64px] transition-colors",
                                                    isActive
                                                        ? "text-primary"
                                                        : "text-muted-foreground"
                                                )}
                                            >
                                                <item.icon className={cn(
                                                    "h-5 w-5",
                                                    isActive && "scale-110"
                                                )} />
                                                <span className="text-[10px] font-medium">{item.label}</span>
                                            </Link>
                                        )
                                    })}
                                    {/* More menu trigger in bottom nav */}
                                    <button
                                        onClick={() => setMobileMenuOpen(true)}
                                        className="flex flex-col items-center gap-1 px-3 py-2 min-w-[64px] text-muted-foreground"
                                    >
                                        <Menu className="h-5 w-5" />
                                        <span className="text-[10px] font-medium">More</span>
                                    </button>
                                </div>
                            </nav>
                        </div>
                    </RealtimeTasksProvider>
                </RealtimeChatProvider>
            </RealtimeNotificationsProvider>
        </AuthProvider>
    )
}
