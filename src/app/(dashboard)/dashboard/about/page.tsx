'use client'

import { Heart, Code2, User, Mail, Github, ExternalLink } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'

export default function AboutPage() {
    return (
        <div className="space-y-6 max-w-3xl mx-auto">
            <div className="text-center space-y-2">
                <div className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-primary text-primary-foreground font-bold text-3xl shadow-lg shadow-primary/25 animate-float">
                    CC
                </div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                    CapsConv
                </h1>
                <p className="text-muted-foreground">
                    Privileged Community & Project Planning Tool
                </p>
                <p className="text-xs text-muted-foreground">Version 1.0.0</p>
            </div>

            {/* About Card */}
            <Card className="animate-slide-up">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Code2 className="h-5 w-5 text-primary" />
                        About CapsConv
                    </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground leading-relaxed">
                        CapsConv is a comprehensive project planning and collaboration tool designed
                        for capstone project teams and privileged communities. Built with modern
                        technologies, it provides real-time communication, task management, budget
                        tracking, and code snippet sharing all in one place.
                    </p>
                    <div className="grid gap-4 md:grid-cols-2 mt-4">
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Real-time Group Chat</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Kanban Task Board</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Budget Planner</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Code Snippets</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>Role-based Permissions</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                            <div className="h-2 w-2 rounded-full bg-primary" />
                            <span>PWA Support</span>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Developer Card */}
            <Card className="animate-slide-up delay-100">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <User className="h-5 w-5 text-secondary" />
                        Developer
                    </CardTitle>
                    <CardDescription>
                        Made with love and lots of coffee ☕
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="flex items-center gap-4">
                        <div className="h-16 w-16 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-white font-bold text-xl shadow-lg">
                            MRS
                        </div>
                        <div>
                            <h3 className="text-lg font-semibold">Mike Ryno Santiago</h3>
                            <p className="text-sm text-muted-foreground">Full-Stack Developer</p>
                            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                                <Heart className="h-3 w-3 text-red-500 fill-red-500" />
                                Passionate about building great software
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Tech Stack */}
            <Card className="animate-slide-up delay-200">
                <CardHeader>
                    <CardTitle>Built With</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {[
                            'Next.js 16',
                            'React 19',
                            'TypeScript',
                            'Tailwind CSS 4',
                            'Supabase',
                            'Radix UI',
                            'Lucide Icons',
                        ].map((tech) => (
                            <span
                                key={tech}
                                className="px-3 py-1 rounded-full bg-muted text-sm font-medium hover:bg-primary/10 hover:text-primary transition-colors cursor-default"
                            >
                                {tech}
                            </span>
                        ))}
                    </div>
                </CardContent>
            </Card>

            {/* Footer */}
            <div className="text-center py-4 text-sm text-muted-foreground">
                <p>© 2024 CapsConv. All rights reserved.</p>
                <p className="mt-1 flex items-center justify-center gap-1">
                    Made with <Heart className="h-3 w-3 text-red-500 fill-red-500" /> in the Philippines 🇵🇭
                </p>
            </div>
        </div>
    )
}
