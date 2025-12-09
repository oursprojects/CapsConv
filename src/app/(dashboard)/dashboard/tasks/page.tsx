'use client'

import { useState, useEffect } from 'react'
import { useRealtimeTasks, RealtimeTasksProvider } from '@/providers'
import { useGroups, useCurrentUserRole } from '@/hooks'
import { KanbanBoard } from '@/components/tasks/kanban-board'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import { ClipboardList, Loader2, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import type { Database } from '@/types/database.types'

type TaskPriority = Database['public']['Enums']['task_priority']
type Profile = Database['public']['Tables']['profiles']['Row']

function TasksPageContent() {
    const { groups, loading: groupsLoading } = useGroups()
    const { canManageTasks, isAdmin, loading: roleLoading } = useCurrentUserRole()
    const {
        tasks,
        isConnected,
        subscribeToGroup,
        updateTaskStatus,
        createTask,
        deleteTask,
    } = useRealtimeTasks()

    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [newTaskTitle, setNewTaskTitle] = useState('')
    const [newTaskDescription, setNewTaskDescription] = useState('')
    const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>('medium')
    const [newTaskAssignee, setNewTaskAssignee] = useState<string>('')
    const [newTaskDueDate, setNewTaskDueDate] = useState('')
    const [creating, setCreating] = useState(false)
    const [groupMembers, setGroupMembers] = useState<(Profile & { group_member_id: string })[]>([])
    const [currentUserId, setCurrentUserId] = useState<string | null>(null)
    const supabase = createClient()

    // Get current user
    useEffect(() => {
        const getUser = async () => {
            const { data: { user } } = await supabase.auth.getUser()
            setCurrentUserId(user?.id || null)
        }
        getUser()
    }, [supabase])

    // Subscribe to tasks when group changes
    useEffect(() => {
        if (selectedGroupId) {
            subscribeToGroup(selectedGroupId)
        }
    }, [selectedGroupId, subscribeToGroup])

    // Fetch group members when group changes
    useEffect(() => {
        const fetchMembers = async () => {
            if (!selectedGroupId) {
                setGroupMembers([])
                return
            }

            const { data } = await supabase
                .from('group_members')
                .select('id, user_id, profiles(*)')
                .eq('group_id', selectedGroupId)

            if (data) {
                const members = data
                    .filter(m => m.profiles)
                    .map(m => ({
                        ...(m.profiles as Profile),
                        group_member_id: m.id
                    }))
                setGroupMembers(members)
            }
        }

        fetchMembers()
    }, [selectedGroupId, supabase])

    // Fetch assignee profiles for tasks
    const [tasksWithProfiles, setTasksWithProfiles] = useState<any[]>([])

    useEffect(() => {
        const fetchTaskProfiles = async () => {
            if (tasks.length === 0) {
                setTasksWithProfiles([])
                return
            }

            const assignedUserIds = [...new Set(
                tasks
                    .filter((t): t is typeof t & { assigned_to: string } => t.assigned_to !== null)
                    .map(t => t.assigned_to)
            )]

            if (assignedUserIds.length === 0) {
                setTasksWithProfiles(tasks.map(t => ({ ...t, profiles: null })))
                return
            }

            const { data: profiles } = await supabase
                .from('profiles')
                .select('id, username')
                .in('id', assignedUserIds)

            const profileMap = new Map(profiles?.map(p => [p.id, p]) || [])

            setTasksWithProfiles(tasks.map(t => ({
                ...t,
                profiles: t.assigned_to ? profileMap.get(t.assigned_to) : null
            })))
        }

        fetchTaskProfiles()
    }, [tasks, supabase])

    const handleCreateTask = async () => {
        if (!newTaskTitle.trim() || !selectedGroupId) return

        try {
            setCreating(true)
            const {
                data: { user },
            } = await supabase.auth.getUser()

            if (!user) return

            await createTask({
                group_id: selectedGroupId,
                title: newTaskTitle.trim(),
                description: newTaskDescription.trim() || null,
                priority: newTaskPriority,
                status: 'todo',
                assigned_to: newTaskAssignee && newTaskAssignee !== '__none__' ? newTaskAssignee : null,
                due_date: newTaskDueDate || null,
                created_by: user.id,
            })

            setNewTaskTitle('')
            setNewTaskDescription('')
            setNewTaskPriority('medium')
            setNewTaskAssignee('')
            setNewTaskDueDate('')
            setCreateDialogOpen(false)
        } catch (error) {
            console.error('Failed to create task:', error)
        } finally {
            setCreating(false)
        }
    }

    if (groupsLoading || roleLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Task Board</h1>
                    <p className="text-sm text-muted-foreground">
                        {canManageTasks
                            ? "Assign tasks to members. They'll mark done for your approval."
                            : "Complete your tasks and submit for review"}
                    </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-4">
                    <Select
                        value={selectedGroupId || ''}
                        onValueChange={(value) => setSelectedGroupId(value)}
                    >
                        <SelectTrigger className="w-[160px] sm:w-[200px]">
                            <SelectValue placeholder="Select a group" />
                        </SelectTrigger>
                        <SelectContent>
                            {groups.map((group) => (
                                <SelectItem key={group.id} value={group.id}>
                                    {group.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {selectedGroupId ? (
                <KanbanBoard
                    tasks={tasksWithProfiles}
                    onTaskStatusChange={async (taskId, status) => {
                        await updateTaskStatus(taskId, status)
                    }}
                    onTaskDelete={canManageTasks ? async (taskId) => {
                        try {
                            await deleteTask(taskId)
                        } catch (error) {
                            console.error('Failed to delete task:', error)
                            alert('Failed to delete task. You might not have permission.')
                        }
                    } : undefined}
                    onCreateTask={canManageTasks ? () => setCreateDialogOpen(true) : undefined}
                    isAdmin={isAdmin}
                    isPrivileged={canManageTasks && !isAdmin}
                    currentUserId={currentUserId || undefined}
                />
            ) : (
                <Card className="flex h-[calc(100vh-12rem)] items-center justify-center">
                    <CardContent className="text-center">
                        <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold">No group selected</h3>
                        <p className="text-sm text-muted-foreground">
                            Select a group to view and manage tasks
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Create Task Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle>Create new task</DialogTitle>
                        <DialogDescription>
                            Assign a task to a team member. They will complete it and submit for your approval.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="taskTitle">Title</Label>
                            <Input
                                id="taskTitle"
                                value={newTaskTitle}
                                onChange={(e) => setNewTaskTitle(e.target.value)}
                                placeholder="Task title"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="taskDescription">Description (optional)</Label>
                            <Textarea
                                id="taskDescription"
                                value={newTaskDescription}
                                onChange={(e) => setNewTaskDescription(e.target.value)}
                                placeholder="Task description"
                                rows={3}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="taskPriority">Priority</Label>
                                <Select
                                    value={newTaskPriority}
                                    onValueChange={(value: TaskPriority) =>
                                        setNewTaskPriority(value)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="low">Low</SelectItem>
                                        <SelectItem value="medium">Medium</SelectItem>
                                        <SelectItem value="high">High</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="taskDueDate">Due Date (optional)</Label>
                                <Input
                                    id="taskDueDate"
                                    type="date"
                                    value={newTaskDueDate}
                                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="taskAssignee">Assign to Member</Label>
                            <Select
                                value={newTaskAssignee}
                                onValueChange={setNewTaskAssignee}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a member (optional)" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="__none__">Unassigned</SelectItem>
                                    {groupMembers.map((member) => (
                                        <SelectItem key={member.id} value={member.id}>
                                            <div className="flex items-center gap-2">
                                                <User className="h-3 w-3" />
                                                {member.username}
                                            </div>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <p className="text-xs text-muted-foreground">
                                Assigned members can move tasks to "Pending Review" when done
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            onClick={handleCreateTask}
                            disabled={creating || !newTaskTitle.trim()}
                        >
                            {creating ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : null}
                            Create Task
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}

// Wrap the content with the provider to ensure it's available
export default function TasksPage() {
    return (
        <RealtimeTasksProvider>
            <TasksPageContent />
        </RealtimeTasksProvider>
    )
}
