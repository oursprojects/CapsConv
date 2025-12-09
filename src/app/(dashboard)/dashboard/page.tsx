import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import {
    MessageSquare,
    ClipboardList,
    Users,
    DollarSign,
    ArrowRight,
    TrendingUp,
    CheckCircle2,
    Clock,
    Code2,
} from 'lucide-react'

export default async function DashboardPage() {
    const supabase = await createClient()

    const {
        data: { user },
    } = await supabase.auth.getUser()

    const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user?.id || '')
        .single()

    // Fetch stats
    const { count: groupCount } = await supabase
        .from('group_members')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user?.id || '')

    // Get message count (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
    const { count: messageCount } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo.toISOString())

    // Get pending tasks count
    const { count: pendingTaskCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .in('status', ['todo', 'in_progress'])

    // Get completed tasks count
    const { count: completedTaskCount } = await supabase
        .from('tasks')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'done')

    // Get approved budget total
    const { data: approvedBudgets } = await supabase
        .from('budgets')
        .select('price')
        .eq('status', 'approved')

    const totalApprovedBudget = approvedBudgets?.reduce((sum, b) => sum + (b.price || 0), 0) || 0

    // Get snippet count
    const { count: snippetCount } = await supabase
        .from('code_snippets')
        .select('*', { count: 'exact', head: true })

    // Get recent activity (last 5 messages)
    const { data: recentMessages } = await supabase
        .from('messages')
        .select('*, profiles(username)')
        .order('created_at', { ascending: false })
        .limit(5)

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-PH', {
            style: 'currency',
            currency: 'PHP',
        }).format(amount)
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

    return (
        <div className="space-y-6">
            {/* Welcome Section */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                        Welcome back, {profile?.username || 'User'}!
                    </h1>
                    <p className="text-muted-foreground text-sm sm:text-base">
                        Here&apos;s what&apos;s happening with your projects today.
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button asChild size="sm">
                        <Link href="/dashboard/chat">
                            <MessageSquare className="mr-2 h-4 w-4" />
                            Open Chat
                        </Link>
                    </Button>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">My Groups</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">{groupCount || 0}</div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Active groups</p>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Messages</CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">{messageCount || 0}</div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Last 7 days</p>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Tasks</CardTitle>
                        <ClipboardList className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold">{pendingTaskCount || 0}</div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">
                            Pending • {completedTaskCount || 0} done
                        </p>
                    </CardContent>
                </Card>
                <Card className="hover:shadow-md transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-xs sm:text-sm font-medium">Budget</CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-xl sm:text-2xl font-bold truncate">
                            {formatCurrency(totalApprovedBudget)}
                        </div>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Total approved</p>
                    </CardContent>
                </Card>
            </div>

            {/* Secondary Stats */}
            <div className="grid gap-4 grid-cols-2 sm:grid-cols-3">
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-green-500/10">
                                <CheckCircle2 className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-xl font-bold">{completedTaskCount || 0}</p>
                                <p className="text-xs text-muted-foreground">Tasks Completed</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-amber-500/10">
                                <Clock className="h-5 w-5 text-amber-600" />
                            </div>
                            <div>
                                <p className="text-xl font-bold">{pendingTaskCount || 0}</p>
                                <p className="text-xs text-muted-foreground">In Progress</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="col-span-2 sm:col-span-1">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-lg bg-violet-500/10">
                                <Code2 className="h-5 w-5 text-violet-600" />
                            </div>
                            <div>
                                <p className="text-xl font-bold">{snippetCount || 0}</p>
                                <p className="text-xs text-muted-foreground">Code Snippets</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Activity & Quick Actions */}
            <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base sm:text-lg">Recent Activity</CardTitle>
                        <CardDescription>Latest messages from your groups</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {recentMessages && recentMessages.length > 0 ? (
                            <div className="space-y-3">
                                {recentMessages.map((msg) => (
                                    <div
                                        key={msg.id}
                                        className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                                    >
                                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                                            <span className="text-xs font-medium text-primary">
                                                {(msg.profiles as any)?.username?.[0]?.toUpperCase() || 'U'}
                                            </span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-medium truncate">
                                                    {(msg.profiles as any)?.username || 'User'}
                                                </p>
                                                <span className="text-[10px] text-muted-foreground shrink-0">
                                                    {getTimeAgo(msg.created_at)}
                                                </span>
                                            </div>
                                            <p className="text-xs text-muted-foreground line-clamp-1">
                                                {msg.content}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground text-center py-6">
                                No recent activity to show.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
                        <CardDescription>Jump to your most used features</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <Link
                            href="/dashboard/chat"
                            className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                        >
                            <div className="flex items-center gap-3">
                                <MessageSquare className="h-5 w-5 text-muted-foreground" />
                                <span className="text-sm font-medium">Open Group Chat</span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                            href="/dashboard/tasks"
                            className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                        >
                            <div className="flex items-center gap-3">
                                <ClipboardList className="h-5 w-5 text-muted-foreground" />
                                <span className="text-sm font-medium">View Task Board</span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                            href="/dashboard/groups"
                            className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                        >
                            <div className="flex items-center gap-3">
                                <Users className="h-5 w-5 text-muted-foreground" />
                                <span className="text-sm font-medium">Manage Groups</span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </Link>
                        <Link
                            href="/dashboard/budget"
                            className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors group"
                        >
                            <div className="flex items-center gap-3">
                                <DollarSign className="h-5 w-5 text-muted-foreground" />
                                <span className="text-sm font-medium">Budget Tracker</span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
