'use client'

import { useState, useEffect } from 'react'
import { useGroups, useGroupMembers, useCurrentUserRole } from '@/hooks'
import { useAuth } from '@/providers/auth-provider'
import { createClient } from '@/lib/supabase/client'
import { format } from 'date-fns'
import {
    Users,
    Plus,
    Loader2,
    UserPlus,
    Trash2,
    AlertCircle,
    UserMinus,
    Crown,
    MoreVertical
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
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

type Profile = Database['public']['Tables']['profiles']['Row']

export default function GroupsPage() {
    const { user } = useAuth()
    const { groups, loading, createGroup, deleteGroup } = useGroups()
    const { canCreateGroups, loading: roleLoading } = useCurrentUserRole()
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const { members, loading: membersLoading, addMember, removeMember } = useGroupMembers(
        selectedGroupId || undefined
    )

    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [newGroupName, setNewGroupName] = useState('')
    const [newGroupDescription, setNewGroupDescription] = useState('')
    const [creating, setCreating] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [createError, setCreateError] = useState<string | null>(null)

    // Add member state
    const [allUsers, setAllUsers] = useState<Profile[]>([])
    const [selectedUserId, setSelectedUserId] = useState<string>('')
    const [customAssignment, setCustomAssignment] = useState('')
    const [addingMember, setAddingMember] = useState(false)
    const [addMemberError, setAddMemberError] = useState<string | null>(null)
    const [removingMemberId, setRemovingMemberId] = useState<string | null>(null)

    const supabase = createClient()

    const selectedGroup = groups.find((g) => g.id === selectedGroupId)
    const isGroupCreator = selectedGroup?.created_by === user?.id

    // Fetch all users for add member dropdown
    useEffect(() => {
        const fetchUsers = async () => {
            const { data } = await supabase.from('profiles').select('*')
            if (data) {
                setAllUsers(data)
            }
        }
        fetchUsers()
    }, [supabase])

    // Filter out users who are already members
    const availableUsers = allUsers.filter(
        (user) => !members.some((m) => m.user_id === user.id)
    )

    const handleCreateGroup = async () => {
        if (!newGroupName.trim()) return

        try {
            setCreating(true)
            setCreateError(null)
            const newGroup = await createGroup(
                newGroupName.trim(),
                newGroupDescription.trim() || undefined
            )
            setSelectedGroupId(newGroup.id)
            setNewGroupName('')
            setNewGroupDescription('')
            setCreateDialogOpen(false)
        } catch (error: any) {
            console.error('Failed to create group:', error)
            setCreateError(error?.message || 'Failed to create group. You may not have permission.')
        } finally {
            setCreating(false)
        }
    }

    const handleDeleteGroup = async () => {
        if (!selectedGroupId) return

        try {
            setDeleting(true)
            await deleteGroup(selectedGroupId)
            setSelectedGroupId(null)
            setDeleteDialogOpen(false)
        } catch (error: any) {
            console.error('Failed to delete group:', error)
        } finally {
            setDeleting(false)
        }
    }

    const handleAddMember = async () => {
        if (!selectedUserId || !selectedGroupId) return

        try {
            setAddingMember(true)
            setAddMemberError(null)
            await addMember(selectedUserId, customAssignment || undefined)
            setSelectedUserId('')
            setCustomAssignment('')
            setAddMemberDialogOpen(false)
        } catch (error: any) {
            console.error('Failed to add member:', error)
            setAddMemberError(error?.message || 'Failed to add member. You may not have permission.')
        } finally {
            setAddingMember(false)
        }
    }

    const handleRemoveMember = async (userId: string) => {
        if (!selectedGroupId) return

        // Prevent removing the group creator
        if (selectedGroup?.created_by === userId) {
            return
        }

        try {
            setRemovingMemberId(userId)
            await removeMember(userId)
        } catch (error: any) {
            console.error('Failed to remove member:', error)
        } finally {
            setRemovingMemberId(null)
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

    const isMemberCreator = (userId: string) => {
        return selectedGroup?.created_by === userId
    }

    if (loading || roleLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Groups</h1>
                    <p className="text-muted-foreground">
                        Manage your project groups and team members
                    </p>
                </div>
                {canCreateGroups && (
                    <Button onClick={() => setCreateDialogOpen(true)} className="w-full sm:w-auto">
                        <Plus className="mr-2 h-4 w-4" />
                        Create Group
                    </Button>
                )}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                {/* Groups List */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="h-5 w-5" />
                            My Groups
                        </CardTitle>
                        <CardDescription>
                            {groups.length} group{groups.length !== 1 ? 's' : ''} total
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {groups.length === 0 ? (
                            <div className="text-center py-8">
                                <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
                                <p className="mt-4 text-muted-foreground">
                                    {canCreateGroups
                                        ? "No groups yet. Create one to get started!"
                                        : "You haven't been added to any groups yet."}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                                {groups.map((group) => (
                                    <div
                                        key={group.id}
                                        className={`flex items-center justify-between rounded-lg border p-3 cursor-pointer transition-all hover:bg-muted/50 hover:shadow-sm ${selectedGroupId === group.id
                                            ? 'bg-primary/5 border-primary ring-1 ring-primary/20'
                                            : ''
                                            }`}
                                        onClick={() => setSelectedGroupId(group.id)}
                                    >
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="font-medium truncate">{group.name}</p>
                                                {group.created_by === user?.id && (
                                                    <Badge variant="outline" className="text-xs shrink-0">
                                                        <Crown className="h-3 w-3 mr-1" />
                                                        Owner
                                                    </Badge>
                                                )}
                                            </div>
                                            {group.description && (
                                                <p className="text-sm text-muted-foreground line-clamp-1">
                                                    {group.description}
                                                </p>
                                            )}
                                        </div>
                                        <span className="text-xs text-muted-foreground ml-2 shrink-0">
                                            {format(new Date(group.created_at), 'MMM d')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Group Details */}
                <Card>
                    <CardHeader className="flex flex-row items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            <CardTitle className="truncate">
                                {selectedGroup ? selectedGroup.name : 'Select a Group'}
                            </CardTitle>
                            {selectedGroup && (
                                <CardDescription>
                                    Created {format(new Date(selectedGroup.created_at), 'MMMM d, yyyy')}
                                </CardDescription>
                            )}
                        </div>
                        {selectedGroup && canCreateGroups && (
                            <div className="flex items-center gap-2 shrink-0">
                                <Button
                                    size="sm"
                                    onClick={() => setAddMemberDialogOpen(true)}
                                >
                                    <UserPlus className="mr-2 h-4 w-4" />
                                    <span className="hidden sm:inline">Add Member</span>
                                </Button>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon">
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            className="text-destructive focus:text-destructive"
                                            onClick={() => setDeleteDialogOpen(true)}
                                        >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Delete Group
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent>
                        {selectedGroup ? (
                            <div className="space-y-4">
                                {selectedGroup.description && (
                                    <p className="text-muted-foreground">
                                        {selectedGroup.description}
                                    </p>
                                )}

                                <div>
                                    <h4 className="font-medium mb-3 flex items-center gap-2">
                                        <Users className="h-4 w-4" />
                                        Members ({members.length})
                                    </h4>
                                    {membersLoading ? (
                                        <div className="flex justify-center py-4">
                                            <Loader2 className="h-5 w-5 animate-spin" />
                                        </div>
                                    ) : members.length === 0 ? (
                                        <p className="text-sm text-muted-foreground text-center py-4">
                                            No members yet. Add some team members!
                                        </p>
                                    ) : (
                                        <div className="space-y-2 max-h-[300px] overflow-y-auto pr-2">
                                            {members.map((member) => (
                                                <div
                                                    key={member.id}
                                                    className="flex items-center justify-between rounded-lg border p-3 bg-card"
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <Avatar className="h-9 w-9">
                                                            <AvatarImage
                                                                src={member.profiles?.avatar_url || ''}
                                                            />
                                                            <AvatarFallback className="text-xs">
                                                                {getInitials(
                                                                    member.profiles?.username || 'U'
                                                                )}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <p className="text-sm font-medium">
                                                                    {member.profiles?.username}
                                                                </p>
                                                                {isMemberCreator(member.user_id) && (
                                                                    <Crown className="h-3.5 w-3.5 text-amber-500" />
                                                                )}
                                                            </div>
                                                            {member.custom_assignment && (
                                                                <Badge variant="secondary" className="text-xs mt-0.5">
                                                                    {member.custom_assignment}
                                                                </Badge>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-xs text-muted-foreground hidden sm:block">
                                                            Joined {format(new Date(member.joined_at), 'MMM d')}
                                                        </span>
                                                        {canCreateGroups && !isMemberCreator(member.user_id) && (
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                                                onClick={(e) => {
                                                                    e.stopPropagation()
                                                                    handleRemoveMember(member.user_id)
                                                                }}
                                                                disabled={removingMemberId === member.user_id}
                                                                title="Remove member"
                                                            >
                                                                {removingMemberId === member.user_id ? (
                                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                                ) : (
                                                                    <UserMinus className="h-4 w-4" />
                                                                )}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-12">
                                <Users className="mx-auto h-12 w-12 text-muted-foreground/50" />
                                <p className="mt-4 text-muted-foreground">
                                    Select a group to view details
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Create Group Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Create new group</DialogTitle>
                        <DialogDescription>
                            Create a group to collaborate with your team
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {createError && (
                            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                {createError}
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="groupName">Group name</Label>
                            <Input
                                id="groupName"
                                value={newGroupName}
                                onChange={(e) => setNewGroupName(e.target.value)}
                                placeholder="My Capstone Project"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="groupDescription">Description (optional)</Label>
                            <Input
                                id="groupDescription"
                                value={newGroupDescription}
                                onChange={(e) => setNewGroupDescription(e.target.value)}
                                placeholder="Brief description of the group"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreateGroup}
                            disabled={creating || !newGroupName.trim()}
                        >
                            {creating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Create Group
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Add Member Dialog */}
            <Dialog open={addMemberDialogOpen} onOpenChange={setAddMemberDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add member to {selectedGroup?.name}</DialogTitle>
                        <DialogDescription>
                            Select a user to add to this group
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        {addMemberError && (
                            <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive border border-destructive/20 flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                {addMemberError}
                            </div>
                        )}
                        <div className="space-y-2">
                            <Label htmlFor="selectUser">Select User</Label>
                            <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Choose a user..." />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableUsers.length === 0 ? (
                                        <SelectItem value="none" disabled>
                                            No users available
                                        </SelectItem>
                                    ) : (
                                        availableUsers.map((user) => (
                                            <SelectItem key={user.id} value={user.id}>
                                                {user.username}
                                            </SelectItem>
                                        ))
                                    )}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="customAssignment">Role/Assignment (optional)</Label>
                            <Input
                                id="customAssignment"
                                value={customAssignment}
                                onChange={(e) => setCustomAssignment(e.target.value)}
                                placeholder="e.g., Developer, Designer, Lead"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAddMemberDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleAddMember}
                            disabled={addingMember || !selectedUserId}
                        >
                            {addingMember && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Add Member
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Group Confirmation */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete group?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will permanently delete "{selectedGroup?.name}" and remove all members.
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteGroup}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            disabled={deleting}
                        >
                            {deleting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Delete Group
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
