'use client'

import { useState } from 'react'
import type { Database } from '@/types/database.types'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import {
    GripVertical,
    CalendarDays,
    AlertCircle,
    CheckCircle2,
    Circle,
    Plus,
    Clock,
    Lock,
    Trash2,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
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

type Task = Database['public']['Tables']['tasks']['Row'] & {
    profiles?: { username: string } | null
}
type TaskStatus = Database['public']['Enums']['task_status']
type TaskPriority = Database['public']['Enums']['task_priority']

const statusConfig: Record<
    TaskStatus,
    { label: string; icon: React.ElementType; color: string; bgColor: string }
> = {
    todo: { label: 'To Do', icon: Circle, color: 'text-muted-foreground', bgColor: 'bg-muted' },
    in_progress: { label: 'In Progress', icon: AlertCircle, color: 'text-blue-600', bgColor: 'bg-blue-500/10' },
    pending_review: { label: 'Pending Review', icon: Clock, color: 'text-amber-600', bgColor: 'bg-amber-500/10' },
    done: { label: 'Approved', icon: CheckCircle2, color: 'text-green-600', bgColor: 'bg-green-500/10' },
}

const priorityConfig: Record<TaskPriority, { label: string; color: string }> = {
    low: { label: 'Low', color: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300' },
    medium: { label: 'Medium', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300' },
    high: { label: 'High', color: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300' },
}

interface TaskCardProps {
    task: Task
    onDragStart: (e: React.DragEvent, taskId: string) => void
    onDelete?: (taskId: string) => void
    canDrag: boolean
    canDelete: boolean
    isAssignedToMe: boolean
}

function TaskCard({ task, onDragStart, onDelete, canDrag, canDelete, isAssignedToMe }: TaskCardProps) {
    const assigneeName = task.profiles?.username || 'Unassigned'

    return (
        <Card
            draggable={canDrag}
            onDragStart={(e) => canDrag && onDragStart(e, task.id)}
            className={cn(
                "transition-shadow hover:shadow-md relative group",
                canDrag ? "cursor-grab active:cursor-grabbing" : "cursor-default",
                isAssignedToMe && "ring-2 ring-primary/30"
            )}
        >
            <CardContent className="p-3">
                <div className="flex items-start gap-2">
                    {canDrag ? (
                        <GripVertical className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
                    ) : (
                        <Lock className="mt-1 h-4 w-4 shrink-0 text-muted-foreground/50" />
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                            <p className="font-medium text-sm leading-tight">{task.title}</p>
                            {canDelete && onDelete && (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Delete task?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This will permanently delete "{task.title}". This action cannot be undone.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction
                                                onClick={() => onDelete(task.id)}
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                            >
                                                Delete
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            )}
                        </div>
                        {task.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">
                                {task.description}
                            </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant="secondary"
                                className={cn('text-xs', priorityConfig[task.priority].color)}
                            >
                                {priorityConfig[task.priority].label}
                            </Badge>
                            {task.due_date && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <CalendarDays className="h-3 w-3" />
                                    {format(new Date(task.due_date), 'MMM d')}
                                </div>
                            )}
                        </div>
                        {/* Assignee */}
                        <div className="flex items-center gap-2 pt-2 border-t mt-1">
                            <Avatar className="h-6 w-6 ring-1 ring-border">
                                <AvatarFallback className={cn(
                                    "text-[10px] font-medium",
                                    isAssignedToMe
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-muted text-muted-foreground"
                                )}>
                                    {assigneeName[0]?.toUpperCase() || 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <span className={cn(
                                "text-xs font-medium truncate",
                                isAssignedToMe ? "text-primary" : "text-foreground/80"
                            )}>
                                {task.assigned_to ? assigneeName : 'Unassigned'}
                                {isAssignedToMe && ' (You)'}
                            </span>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

interface KanbanColumnProps {
    status: TaskStatus
    tasks: Task[]
    onDragStart: (e: React.DragEvent, taskId: string) => void
    onDrop: (e: React.DragEvent, status: TaskStatus) => void
    onDragOver: (e: React.DragEvent) => void
    onCreateTask?: () => void
    onDeleteTask?: (taskId: string) => void
    canDragTask: (task: Task) => boolean
    canDropHere: boolean
    canDelete: boolean
    currentUserId?: string
}

function KanbanColumn({
    status,
    tasks,
    onDragStart,
    onDrop,
    onDragOver,
    onCreateTask,
    onDeleteTask,
    canDragTask,
    canDropHere,
    canDelete,
    currentUserId,
}: KanbanColumnProps) {
    const config = statusConfig[status]
    const Icon = config.icon

    return (
        <div
            className={cn(
                "flex h-full min-w-[260px] sm:min-w-[280px] flex-col rounded-lg border bg-muted/30",
                canDropHere && "ring-2 ring-primary/20"
            )}
            onDrop={(e) => canDropHere && onDrop(e, status)}
            onDragOver={onDragOver}
        >
            <div
                className={cn(
                    'flex items-center justify-between rounded-t-lg border-b p-2 sm:p-3',
                    config.bgColor
                )}
            >
                <div className="flex items-center gap-1.5 sm:gap-2">
                    <Icon className={cn("h-4 w-4", config.color)} />
                    <h3 className="font-semibold text-xs sm:text-sm">{config.label}</h3>
                    <Badge variant="secondary" className="ml-1 text-xs">
                        {tasks.length}
                    </Badge>
                </div>
                {status === 'todo' && onCreateTask && (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={onCreateTask}
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                )}
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-2">
                {tasks.map((task) => {
                    const isAssignedToMe = task.assigned_to === currentUserId
                    const canDrag = canDragTask(task)
                    return (
                        <TaskCard
                            key={task.id}
                            task={task}
                            onDragStart={onDragStart}
                            onDelete={onDeleteTask}
                            canDrag={canDrag}
                            canDelete={canDelete}
                            isAssignedToMe={isAssignedToMe}
                        />
                    )
                })}
                {tasks.length === 0 && (
                    <div className="flex h-20 items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/20 text-xs text-muted-foreground text-center p-2">
                        {status === 'pending_review'
                            ? 'Tasks awaiting approval'
                            : status === 'done'
                                ? 'Approved tasks'
                                : 'Drop tasks here'}
                    </div>
                )}
            </div>
        </div>
    )
}

interface KanbanBoardProps {
    tasks: Task[]
    onTaskStatusChange: (taskId: string, status: TaskStatus) => Promise<void>
    onTaskDelete?: (taskId: string) => Promise<void>
    onCreateTask?: () => void
    isAdmin?: boolean
    isPrivileged?: boolean
    currentUserId?: string
}

export function KanbanBoard({
    tasks,
    onTaskStatusChange,
    onTaskDelete,
    onCreateTask,
    isAdmin = false,
    isPrivileged = false,
    currentUserId,
}: KanbanBoardProps) {
    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)

    // Can manage = admin or privileged
    const canManage = isAdmin || isPrivileged

    const handleDragStart = (e: React.DragEvent, taskId: string) => {
        setDraggedTaskId(taskId)
        e.dataTransfer.effectAllowed = 'move'
    }

    const handleDrop = async (e: React.DragEvent, status: TaskStatus) => {
        e.preventDefault()
        if (!draggedTaskId) return

        const task = tasks.find((t) => t.id === draggedTaskId)
        if (!task) return

        // Check if the status change is allowed
        const currentStatus = task.status
        let allowed = false
        let errorMessage = ''

        if (canManage) {
            // Admins and privileged users can move tasks anywhere
            allowed = true
        } else if (currentUserId && task.assigned_to === currentUserId) {
            // Assigned members can only move their own tasks forward (not backwards, not to done)
            if (currentStatus === 'todo' && status === 'in_progress') {
                allowed = true
            } else if (currentStatus === 'in_progress' && status === 'pending_review') {
                allowed = true
            } else if (status === 'done') {
                errorMessage = 'Only admins can approve tasks'
            } else if (status === 'todo' && currentStatus !== 'todo') {
                errorMessage = 'Cannot move task back to To Do'
            }
        } else {
            errorMessage = 'You can only move tasks assigned to you'
        }

        if (allowed && currentStatus !== status) {
            await onTaskStatusChange(draggedTaskId, status)
        } else if (errorMessage && currentStatus !== status) {
            alert(errorMessage)
        }
        setDraggedTaskId(null)
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
    }

    const columns: TaskStatus[] = ['todo', 'in_progress', 'pending_review', 'done']

    // Determine if the current user can drag a specific task
    const canDragTask = (task: Task): boolean => {
        if (canManage) return true
        if (!currentUserId || !task.assigned_to) return false
        return String(task.assigned_to) === String(currentUserId)
    }

    // Determine if the current user can drop tasks in a specific column
    const canDropInColumn = (status: TaskStatus): boolean => {
        if (canManage) return true
        return status === 'in_progress' || status === 'pending_review'
    }

    return (
        <div className="flex h-[calc(100vh-12rem)] gap-3 sm:gap-4 overflow-x-auto pb-4">
            {columns.map((status) => (
                <KanbanColumn
                    key={status}
                    status={status}
                    tasks={tasks.filter((t) => t.status === status)}
                    onDragStart={handleDragStart}
                    onDrop={handleDrop}
                    onDragOver={handleDragOver}
                    onCreateTask={status === 'todo' ? onCreateTask : undefined}
                    onDeleteTask={onTaskDelete}
                    canDragTask={canDragTask}
                    canDropHere={canDropInColumn(status)}
                    canDelete={canManage}
                    currentUserId={currentUserId}
                />
            ))}
        </div>
    )
}
