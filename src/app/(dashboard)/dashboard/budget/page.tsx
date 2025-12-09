'use client'

import { useState, useEffect } from 'react'
import { useBudgets, useCurrentUserRole } from '@/hooks'
import { useGroups } from '@/hooks'
import { format } from 'date-fns'
import {
    DollarSign,
    Plus,
    Loader2,
    ExternalLink,
    Check,
    X,
    Clock,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
import type { Database } from '@/types/database.types'

type BudgetStatus = Database['public']['Enums']['budget_status']

const statusConfig: Record<
    BudgetStatus,
    { label: string; icon: React.ElementType; variant: 'default' | 'secondary' | 'destructive' }
> = {
    pending: { label: 'Pending', icon: Clock, variant: 'secondary' },
    approved: { label: 'Approved', icon: Check, variant: 'default' },
    rejected: { label: 'Rejected', icon: X, variant: 'destructive' },
}

export default function BudgetPage() {
    const { groups, loading: groupsLoading } = useGroups()
    const { canManageBudgets, loading: roleLoading } = useCurrentUserRole()
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const {
        budgets,
        loading: budgetsLoading,
        addBudget,
        updateBudget,
        totalAmount,
        approvedAmount,
        pendingAmount,
    } = useBudgets(selectedGroupId || undefined)

    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [newItemName, setNewItemName] = useState('')
    const [newPrice, setNewPrice] = useState('')
    const [newExternalLink, setNewExternalLink] = useState('')
    const [creating, setCreating] = useState(false)

    const handleCreateBudget = async () => {
        if (!newItemName.trim() || !newPrice) return

        try {
            setCreating(true)
            await addBudget({
                item_name: newItemName.trim(),
                price: parseFloat(newPrice),
                external_link: newExternalLink.trim() || null,
                status: 'pending',
                description: null,
            })

            setNewItemName('')
            setNewPrice('')
            setNewExternalLink('')
            setCreateDialogOpen(false)
        } catch (error) {
            console.error('Failed to create budget item:', error)
        } finally {
            setCreating(false)
        }
    }

    const handleStatusChange = async (
        budgetId: string,
        newStatus: BudgetStatus
    ) => {
        await updateBudget(budgetId, { status: newStatus })
    }

    if (groupsLoading || roleLoading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Budget Planner</h1>
                    <p className="text-muted-foreground">
                        {canManageBudgets
                            ? "Track and manage project expenses"
                            : "View project expenses (read-only)"}
                    </p>
                </div>
                <div className="flex items-center gap-4">
                    <Select
                        value={selectedGroupId || ''}
                        onValueChange={(value) => setSelectedGroupId(value)}
                    >
                        <SelectTrigger className="w-[200px]">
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
                    {selectedGroupId && canManageBudgets && (
                        <Button onClick={() => setCreateDialogOpen(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Item
                        </Button>
                    )}
                </div>
            </div>

            {selectedGroupId ? (
                <>
                    {/* Summary Cards */}
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">
                                    Total Budget
                                </CardTitle>
                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold">
                                    ₱{totalAmount.toLocaleString()}
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Approved</CardTitle>
                                <Check className="h-4 w-4 text-green-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-green-600">
                                    ₱{approvedAmount.toLocaleString()}
                                </div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">Pending</CardTitle>
                                <Clock className="h-4 w-4 text-yellow-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-yellow-600">
                                    ₱{pendingAmount.toLocaleString()}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Budget Table */}
                    <Card>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Item</TableHead>
                                        <TableHead>Price</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Link</TableHead>
                                        <TableHead>Date</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {budgetsLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center py-8">
                                                <Loader2 className="mx-auto h-6 w-6 animate-spin" />
                                            </TableCell>
                                        </TableRow>
                                    ) : budgets.length === 0 ? (
                                        <TableRow>
                                            <TableCell
                                                colSpan={6}
                                                className="text-center py-8 text-muted-foreground"
                                            >
                                                No budget items yet. Add one to get started!
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        budgets.map((budget) => {
                                            const config = statusConfig[budget.status]
                                            const Icon = config.icon
                                            return (
                                                <TableRow key={budget.id}>
                                                    <TableCell className="font-medium">
                                                        {budget.item_name}
                                                    </TableCell>
                                                    <TableCell>
                                                        ₱{Number(budget.price).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={config.variant}>
                                                            <Icon className="mr-1 h-3 w-3" />
                                                            {config.label}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {budget.external_link ? (
                                                            <a
                                                                href={budget.external_link}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="flex items-center gap-1 text-primary hover:underline"
                                                            >
                                                                <ExternalLink className="h-3 w-3" />
                                                                View
                                                            </a>
                                                        ) : (
                                                            <span className="text-muted-foreground">—</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-muted-foreground">
                                                        {format(new Date(budget.created_at), 'MMM d, yyyy')}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Select
                                                            value={budget.status}
                                                            onValueChange={(value: BudgetStatus) =>
                                                                handleStatusChange(budget.id, value)
                                                            }
                                                        >
                                                            <SelectTrigger className="w-[110px]">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="pending">Pending</SelectItem>
                                                                <SelectItem value="approved">
                                                                    Approved
                                                                </SelectItem>
                                                                <SelectItem value="rejected">
                                                                    Rejected
                                                                </SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </TableCell>
                                                </TableRow>
                                            )
                                        })
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </>
            ) : (
                <Card className="flex h-[calc(100vh-12rem)] items-center justify-center">
                    <CardContent className="text-center">
                        <DollarSign className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold">No group selected</h3>
                        <p className="text-sm text-muted-foreground">
                            Select a group to view and manage budget
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Create Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add budget item</DialogTitle>
                        <DialogDescription>
                            Add a new expense to your project budget
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="itemName">Item name</Label>
                            <Input
                                id="itemName"
                                value={newItemName}
                                onChange={(e) => setNewItemName(e.target.value)}
                                placeholder="e.g., Domain hosting"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="price">Price (₱)</Label>
                            <Input
                                id="price"
                                type="number"
                                value={newPrice}
                                onChange={(e) => setNewPrice(e.target.value)}
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="externalLink">
                                External Link (Google Drive, etc.)
                            </Label>
                            <Input
                                id="externalLink"
                                value={newExternalLink}
                                onChange={(e) => setNewExternalLink(e.target.value)}
                                placeholder="https://..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            onClick={handleCreateBudget}
                            disabled={creating || !newItemName.trim() || !newPrice}
                        >
                            {creating ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : null}
                            Add Item
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
