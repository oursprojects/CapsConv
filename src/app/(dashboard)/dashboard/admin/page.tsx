'use client'

import { useState } from 'react'
import { useAdminDashboard } from '@/hooks'
import { format } from 'date-fns'
import {
    Shield,
    Search,
    Loader2,
    Users,
    Database,
    AlertTriangle,
    Crown,
    Star,
    User,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Switch } from '@/components/ui/switch'
import { Settings, Trash2 } from 'lucide-react'
import type { Database as DB } from '@/types/database.types'

type GlobalRole = DB['public']['Enums']['global_role']

const roleConfig: Record<
    GlobalRole,
    { label: string; icon: React.ElementType; color: string }
> = {
    global_admin: { label: 'Admin', icon: Crown, color: 'bg-red-100 text-red-800' },
    privileged_user: {
        label: 'Privileged',
        icon: Star,
        color: 'bg-yellow-100 text-yellow-800',
    },
    basic_member: { label: 'Basic', icon: User, color: 'bg-gray-100 text-gray-800' },
}

export default function AdminPage() {
    const {
        users,
        loading,
        storageHealth,
        searchUsers,
        updateUserRole,
        flagInactiveUsers,
        systemSettings,
        updateSystemSettings,
        deleteUser,
    } = useAdminDashboard()

    const [searchQuery, setSearchQuery] = useState('')
    const [inactiveUsers, setInactiveUsers] = useState<
        { id: string; username: string; last_active_at: string }[]
    >([])
    const [loadingInactive, setLoadingInactive] = useState(false)

    const handleSearch = async () => {
        await searchUsers(searchQuery)
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleSearch()
        }
    }

    const handleFlagInactive = async () => {
        setLoadingInactive(true)
        const inactive = await flagInactiveUsers()
        setInactiveUsers(inactive)
        setLoadingInactive(false)
    }

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
                    <Shield className="h-6 w-6" />
                    Admin Dashboard
                </h1>
                <p className="text-muted-foreground">
                    Manage users and monitor system health
                </p>
            </div>

            {/* Health Cards */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {storageHealth?.totalRows ?? '—'}
                        </div>
                        <p className="text-xs text-muted-foreground">Registered accounts</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Inactive Users
                        </CardTitle>
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-yellow-600">
                            {storageHealth?.inactiveUsers ?? '—'}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            No activity in 12+ months
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Storage Health
                        </CardTitle>
                        <Database className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">Good</div>
                        <p className="text-xs text-muted-foreground">
                            Database within limits
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* System Settings */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" />
                        System Settings
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between space-x-2">
                        <div className="flex flex-col space-y-1">
                            <span className="font-medium">Signups Enabled</span>
                            <span className="text-sm text-muted-foreground">
                                Allow new users to register independently
                            </span>
                        </div>
                        <Switch
                            checked={systemSettings?.signup_enabled ?? true}
                            onCheckedChange={(checked) =>
                                updateSystemSettings({ signup_enabled: checked })
                            }
                            disabled={!systemSettings}
                        />
                    </div>
                    <div className="flex items-center justify-between space-x-2">
                        <div className="flex flex-col space-y-1">
                            <span className="font-medium">Maintenance Mode</span>
                            <span className="text-sm text-muted-foreground">
                                Restrict access to administrators only
                            </span>
                        </div>
                        <Switch
                            checked={systemSettings?.maintenance_mode ?? false}
                            onCheckedChange={(checked) =>
                                updateSystemSettings({ maintenance_mode: checked })
                            }
                            disabled={!systemSettings}
                        />
                    </div>
                </CardContent>
            </Card>

            {/* Account Sunset Section */}
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Account Sunset</CardTitle>
                    <Button
                        variant="outline"
                        onClick={handleFlagInactive}
                        disabled={loadingInactive}
                    >
                        {loadingInactive ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                            <AlertTriangle className="mr-2 h-4 w-4" />
                        )}
                        Flag Inactive Users
                    </Button>
                </CardHeader>
                <CardContent>
                    {inactiveUsers.length > 0 ? (
                        <div className="space-y-2">
                            <p className="text-sm text-muted-foreground mb-4">
                                Found {inactiveUsers.length} users inactive for 12+ months:
                            </p>
                            <div className="max-h-40 overflow-y-auto space-y-2">
                                {inactiveUsers.map((user) => (
                                    <div
                                        key={user.id}
                                        className="flex items-center justify-between rounded-lg border p-2"
                                    >
                                        <span className="font-medium">{user.username}</span>
                                        <span className="text-sm text-muted-foreground">
                                            Last active:{' '}
                                            {format(new Date(user.last_active_at), 'MMM d, yyyy')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-muted-foreground">
                            Click &quot;Flag Inactive Users&quot; to identify accounts for
                            potential cleanup.
                        </p>
                    )}
                </CardContent>
            </Card>

            {/* User Management */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>User Management</CardTitle>
                        <div className="flex items-center gap-2">
                            <Input
                                placeholder="Search users..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-[200px]"
                            />
                            <Button variant="outline" onClick={handleSearch}>
                                <Search className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Last Active</TableHead>
                                <TableHead>Joined</TableHead>
                                <TableHead className="text-right">Change Role</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center py-8">
                                        <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                                    </TableCell>
                                </TableRow>
                            ) : users.length === 0 ? (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="text-center py-8 text-muted-foreground"
                                    >
                                        No users found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                users.map((user) => {
                                    const config = roleConfig[user.global_role]
                                    const RoleIcon = config.icon
                                    return (
                                        <TableRow key={user.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-3">
                                                    <Avatar className="h-8 w-8">
                                                        <AvatarImage src={user.avatar_url || ''} />
                                                        <AvatarFallback className="text-xs">
                                                            {getInitials(user.username)}
                                                        </AvatarFallback>
                                                    </Avatar>
                                                    <span className="font-medium">{user.username}</span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className={config.color}>
                                                    <RoleIcon className="mr-1 h-3 w-3" />
                                                    {config.label}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {format(new Date(user.last_active_at), 'MMM d, yyyy')}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">
                                                {format(new Date(user.created_at), 'MMM d, yyyy')}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Select
                                                        value={user.global_role}
                                                        onValueChange={(value: GlobalRole) =>
                                                            updateUserRole(user.id, value)
                                                        }
                                                    >
                                                        <SelectTrigger className="w-[140px]">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="basic_member">Basic</SelectItem>
                                                            <SelectItem value="privileged_user">
                                                                Privileged
                                                            </SelectItem>
                                                            <SelectItem value="global_admin">Admin</SelectItem>
                                                        </SelectContent>
                                                    </Select>

                                                    <AlertDialog>
                                                        <AlertDialogTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                            >
                                                                <Trash2 className="h-4 w-4" />
                                                            </Button>
                                                        </AlertDialogTrigger>
                                                        <AlertDialogContent>
                                                            <AlertDialogHeader>
                                                                <AlertDialogTitle>Delete User?</AlertDialogTitle>
                                                                <AlertDialogDescription>
                                                                    This action cannot be undone. This will permanently delete the user
                                                                    <span className="font-semibold text-foreground"> {user.username} </span>
                                                                    and all associated data.
                                                                </AlertDialogDescription>
                                                            </AlertDialogHeader>
                                                            <AlertDialogFooter>
                                                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                                <AlertDialogAction
                                                                    onClick={() => deleteUser(user.id)}
                                                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                                >
                                                                    Delete
                                                                </AlertDialogAction>
                                                            </AlertDialogFooter>
                                                        </AlertDialogContent>
                                                    </AlertDialog>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
