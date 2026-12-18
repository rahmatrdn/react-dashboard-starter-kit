import { HugeiconsIcon } from "@hugeicons/react"
import { DashboardSquare01Icon } from "@hugeicons/core-free-icons"

import { useSession } from "@/lib/auth-client"

export function DashboardWelcome() {
  const { data: session } = useSession()
  const userName = session?.user?.name

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-card rounded-3xl p-8 shadow-[0_4px_24px_rgba(0,0,0,0.025)] sm:p-10 dark:border dark:border-border dark:shadow-[0_4px_24px_rgba(0,0,0,0.16)]">
        <div className="bg-primary/12 text-primary mb-5 flex size-12 items-center justify-center rounded-2xl">
          <HugeiconsIcon icon={DashboardSquare01Icon} className="size-6" />
        </div>

        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {userName ? `Welcome, ${userName}` : "Welcome to Dashboard"}
        </h1>
        <p className="text-muted-foreground mt-2 max-w-xl text-sm sm:text-base">
          Your workspace is ready. Use the navigation menu to manage users,
          configure role access, and build out your application features.
        </p>

      </div>
    </div>
  )
}
