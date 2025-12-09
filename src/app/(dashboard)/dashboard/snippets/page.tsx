'use client'

import { useState } from 'react'
import { useCodeSnippets, useCurrentUserRole } from '@/hooks'
import { useGroups } from '@/hooks'
import { format } from 'date-fns'
import {
    Code2,
    Plus,
    Loader2,
    Copy,
    Check,
    Trash2,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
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

const LANGUAGES = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'typescript', label: 'TypeScript' },
    { value: 'python', label: 'Python' },
    { value: 'css', label: 'CSS' },
    { value: 'sql', label: 'SQL' },
    { value: 'json', label: 'JSON' },
    { value: 'bash', label: 'Bash' },
]

interface CodeBlockProps {
    code: string
    language: string
}

function CodeBlock({ code, language }: CodeBlockProps) {
    const [copied, setCopied] = useState(false)

    const handleCopy = async () => {
        await navigator.clipboard.writeText(code)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
    }

    return (
        <div className="relative group">
            <Button
                variant="ghost"
                size="icon"
                className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 transition-opacity"
                onClick={handleCopy}
            >
                {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                ) : (
                    <Copy className="h-4 w-4" />
                )}
            </Button>
            <pre className="overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm">
                <code className={`language-${language}`}>{code}</code>
            </pre>
        </div>
    )
}

export default function SnippetsPage() {
    const { groups, loading: groupsLoading } = useGroups()
    const { canManageSnippets, loading: roleLoading } = useCurrentUserRole()
    const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
    const { snippets, loading, addSnippet, deleteSnippet } = useCodeSnippets(
        selectedGroupId || undefined
    )

    const [createDialogOpen, setCreateDialogOpen] = useState(false)
    const [newTitle, setNewTitle] = useState('')
    const [newLanguage, setNewLanguage] = useState('javascript')
    const [newCode, setNewCode] = useState('')
    const [creating, setCreating] = useState(false)

    const handleCreateSnippet = async () => {
        if (!newTitle.trim() || !newCode.trim()) return

        try {
            setCreating(true)
            await addSnippet({
                title: newTitle.trim(),
                language: newLanguage,
                code_content: newCode,
            })

            setNewTitle('')
            setNewLanguage('javascript')
            setNewCode('')
            setCreateDialogOpen(false)
        } catch (error) {
            console.error('Failed to create snippet:', error)
        } finally {
            setCreating(false)
        }
    }

    const handleDelete = async (snippetId: string) => {
        if (confirm('Are you sure you want to delete this snippet?')) {
            await deleteSnippet(snippetId)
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
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Code Snippets</h1>
                    <p className="text-muted-foreground">
                        Save and share code snippets with your team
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
                    {selectedGroupId && canManageSnippets && (
                        <Button onClick={() => setCreateDialogOpen(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Snippet
                        </Button>
                    )}
                </div>
            </div>

            {selectedGroupId ? (
                <div className="space-y-4">
                    {loading ? (
                        <div className="flex h-40 items-center justify-center">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : snippets.length === 0 ? (
                        <Card className="flex h-40 items-center justify-center">
                            <CardContent className="text-center">
                                <Code2 className="mx-auto h-8 w-8 text-muted-foreground/50" />
                                <p className="mt-2 text-sm text-muted-foreground">
                                    No snippets yet. Add one to get started!
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        snippets.map((snippet) => (
                            <Card key={snippet.id}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <div className="flex items-center gap-2">
                                        <CardTitle className="text-base font-medium">
                                            {snippet.title}
                                        </CardTitle>
                                        <Badge variant="secondary">{snippet.language}</Badge>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted-foreground">
                                            {format(new Date(snippet.created_at), 'MMM d, yyyy')}
                                        </span>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-destructive"
                                            onClick={() => handleDelete(snippet.id)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <CodeBlock
                                        code={snippet.code_content}
                                        language={snippet.language}
                                    />
                                </CardContent>
                            </Card>
                        ))
                    )}
                </div>
            ) : (
                <Card className="flex h-[calc(100vh-12rem)] items-center justify-center">
                    <CardContent className="text-center">
                        <Code2 className="mx-auto h-12 w-12 text-muted-foreground/50" />
                        <h3 className="mt-4 text-lg font-semibold">No group selected</h3>
                        <p className="text-sm text-muted-foreground">
                            Select a group to view and manage code snippets
                        </p>
                    </CardContent>
                </Card>
            )}

            {/* Create Dialog */}
            <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Add code snippet</DialogTitle>
                        <DialogDescription>
                            Save a code snippet to share with your team
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="snippetTitle">Title</Label>
                                <Input
                                    id="snippetTitle"
                                    value={newTitle}
                                    onChange={(e) => setNewTitle(e.target.value)}
                                    placeholder="e.g., API fetch helper"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="snippetLanguage">Language</Label>
                                <Select value={newLanguage} onValueChange={setNewLanguage}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {LANGUAGES.map((lang) => (
                                            <SelectItem key={lang.value} value={lang.value}>
                                                {lang.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="snippetCode">Code</Label>
                            <Textarea
                                id="snippetCode"
                                value={newCode}
                                onChange={(e) => setNewCode(e.target.value)}
                                placeholder="Paste your code here..."
                                className="font-mono min-h-[200px]"
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            onClick={handleCreateSnippet}
                            disabled={creating || !newTitle.trim() || !newCode.trim()}
                        >
                            {creating ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            ) : null}
                            Save Snippet
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
