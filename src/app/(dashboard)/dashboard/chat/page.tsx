'use client'

import { useState } from 'react'
import { useGroups, useCurrentUserRole } from '@/hooks'
import { ChatInterface } from '@/components/chat/chat-interface'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MessageSquare, Plus, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog'

export default function ChatPage() {
    const { groups, loading, createGroup } = useGroups()
    const { canCreateGroups, loading: roleLoading } = useCurrentUserRole()
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const [newGroupName, setNewGroupName] = useState('')
    const [creating, setCreating] = useState(false)
    const [dialogOpen, setDialogOpen] = useState(false)

    const selectedGroup = groups.find((g) => g.id === selectedGroupId)

    const handleCreateGroup = async () => {
        if (!newGroupName.trim()) return

        try {
            setCreating(true)
            const newGroup = await createGroup(newGroupName.trim())
            setSelectedGroupId(newGroup.id)
            setNewGroupName('')
            setDialogOpen(false)
        } catch (error) {
            console.error('Failed to create group:', error)
        } finally {
            setCreating(false)
        }
    }

    if (loading || roleLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="flex h-[calc(100vh-8rem)] gap-4">
            {/* Group List - Hidden on mobile if group selected */}
            <div className={cn(
                "w-full lg:w-64 shrink-0 flex-col",
                selectedGroupId ? "hidden lg:flex" : "flex"
            )}>
                <Card className="h-full flex flex-col">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 py-3 border-b">
                        <CardTitle className="text-sm font-medium">Groups</CardTitle>
                        {canCreateGroups && (
                            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Create new group</DialogTitle>
                                        <DialogDescription>
                                            Create a new group to start chatting with your team.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="groupName">Group name</Label>
                                            <Input
                                                id="groupName"
                                                value={newGroupName}
                                                onChange={(e) => setNewGroupName(e.target.value)}
                                                placeholder="My Project Team"
                                            />
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button
                                            onClick={handleCreateGroup}
                                            disabled={creating || !newGroupName.trim()}
                                        >
                                            {creating ? (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            ) : null}
                                            Create
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        )}
                    </CardHeader>
                    <CardContent className="flex-1 overflow-y-auto p-2">
                        <div className="space-y-1">
                            {groups.length === 0 ? (
                                <p className="px-2 py-4 text-center text-sm text-muted-foreground">
                                    {canCreateGroups
                                        ? "No groups yet. Create one to get started!"
                                        : "No groups yet. Ask an admin to add you to a group."}
                                </p>
                            ) : (
                                groups.map((group) => (
                                    <Button
                                        key={group.id}
                                        variant={selectedGroupId === group.id ? 'secondary' : 'ghost'}
                                        className="w-full justify-start text-left font-normal"
                                        onClick={() => setSelectedGroupId(group.id)}
                                    >
                                        <MessageSquare className="mr-2 h-4 w-4 shrink-0" />
                                        <span className="truncate">{group.name}</span>
                                    </Button>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Chat Area - Hidden on mobile if no group selected */}
            <div className={cn(
                "flex-1 flex-col",
                !selectedGroupId ? "hidden lg:flex" : "flex"
            )}>
                {selectedGroup ? (
                    <ChatInterface
                        groupId={selectedGroup.id}
                        groupName={selectedGroup.name}
                        onBack={() => setSelectedGroupId(null)}
                    />
                ) : (
                    <Card className="flex h-full items-center justify-center bg-muted/10 border-dashed">
                        <CardContent className="text-center">
                            <MessageSquare className="mx-auto h-12 w-12 text-muted-foreground/30" />
                            <h3 className="mt-4 text-lg font-semibold text-muted-foreground">No group selected</h3>
                            <p className="text-sm text-muted-foreground/80 mt-1">
                                Select a group from the sidebar to start chatting
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    )
}
