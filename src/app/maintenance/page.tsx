import { Wrench } from 'lucide-react'

export default function MaintenancePage() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-zinc-50 dark:bg-zinc-950 p-4">
            <div className="mx-auto flex w-full max-w-[400px] flex-col items-center justify-center gap-6 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10 mb-4 animate-pulse">
                    <Wrench className="h-10 w-10 text-primary" />
                </div>
                <div className="space-y-4">
                    <h1 className="text-3xl font-bold tracking-tighter sm:text-4xl text-foreground">
                        We'll be back soon
                    </h1>
                    <p className="text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                        The system is currently undergoing scheduled maintenance. Please check back later.
                    </p>
                </div>
            </div>
            <div className="absolute bottom-8 text-center text-xs text-muted-foreground">
                <p>&copy; {new Date().getFullYear()} CapsConv. All rights reserved.</p>
            </div>
        </div>
    )
}
