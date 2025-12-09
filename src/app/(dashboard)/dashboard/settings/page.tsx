'use client'

import { useState, useEffect } from 'react'
import { useCurrentProfile } from '@/hooks'
import { createClient } from '@/lib/supabase/client'
import { Settings, User, Save, Loader2, Check } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'

export default function SettingsPage() {
    const { profile, loading, updateProfile } = useCurrentProfile()
    const [username, setUsername] = useState('')
    const [avatarUrl, setAvatarUrl] = useState('')
    const [saving, setSaving] = useState(false)
    const [saved, setSaved] = useState(false)

    useEffect(() => {
        if (profile) {
            setUsername(profile.username || '')
            setAvatarUrl(profile.avatar_url || '')
        }
    }, [profile])

    const handleSave = async () => {
        if (!username.trim()) return

        try {
            setSaving(true)
            await updateProfile({
                username: username.trim(),
                avatar_url: avatarUrl.trim() || null,
            })
            setSaved(true)
            setTimeout(() => setSaved(false), 2000)
        } catch (error) {
            console.error('Failed to update profile:', error)
        } finally {
            setSaving(false)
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

    if (loading) {
        return (
            <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        )
    }

    return (
        <div className="space-y-6 max-w-2xl">
            <div>
                <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">
                    Manage your account settings and preferences
                </p>
            </div>

            {/* Profile Settings */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="h-5 w-5" />
                        Profile
                    </CardTitle>
                    <CardDescription>
                        Update your personal information
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Avatar Preview */}
                    <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20">
                            <AvatarImage src={avatarUrl} />
                            <AvatarFallback className="text-lg">
                                {getInitials(username || 'U')}
                            </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                            <p className="font-medium">{username || 'Your Name'}</p>
                            <p className="text-sm text-muted-foreground">
                                {profile?.global_role === 'global_admin'
                                    ? 'Global Admin'
                                    : profile?.global_role === 'privileged_user'
                                        ? 'Privileged User'
                                        : 'Basic Member'}
                            </p>
                        </div>
                    </div>

                    <Separator />

                    {/* Username */}
                    <div className="space-y-2">
                        <Label htmlFor="username">Username</Label>
                        <Input
                            id="username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Your display name"
                        />
                        <p className="text-xs text-muted-foreground">
                            This is how other users will see you
                        </p>
                    </div>

                    {/* Avatar URL */}
                    <div className="space-y-2">
                        <Label htmlFor="avatarUrl">Avatar URL</Label>
                        <Input
                            id="avatarUrl"
                            value={avatarUrl}
                            onChange={(e) => setAvatarUrl(e.target.value)}
                            placeholder="https://example.com/avatar.jpg"
                        />
                        <p className="text-xs text-muted-foreground">
                            Enter a URL to an image for your avatar (recommended: 200x200)
                        </p>
                    </div>

                    {/* Save Button */}
                    <Button onClick={handleSave} disabled={saving || !username.trim()}>
                        {saving ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Saving...
                            </>
                        ) : saved ? (
                            <>
                                <Check className="mr-2 h-4 w-4" />
                                Saved!
                            </>
                        ) : (
                            <>
                                <Save className="mr-2 h-4 w-4" />
                                Save Changes
                            </>
                        )}
                    </Button>
                </CardContent>
            </Card>

            {/* Account Info */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Settings className="h-5 w-5" />
                        Account Info
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Role</span>
                        <span className="font-medium">
                            {profile?.global_role === 'global_admin'
                                ? 'Global Admin'
                                : profile?.global_role === 'privileged_user'
                                    ? 'Privileged User'
                                    : 'Basic Member'}
                        </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Member since</span>
                        <span className="font-medium">
                            {profile?.created_at
                                ? new Date(profile.created_at).toLocaleDateString()
                                : '—'}
                        </span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                        <span className="text-muted-foreground">Last active</span>
                        <span className="font-medium">
                            {profile?.last_active_at
                                ? new Date(profile.last_active_at).toLocaleDateString()
                                : '—'}
                        </span>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
