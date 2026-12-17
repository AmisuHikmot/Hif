import Link from "next/link"
import type { ReactNode } from "react"
import { Building2, LayoutDashboard, Settings, Upload, Users } from "lucide-react"

/**
 * The school's own dashboard frame. The account here is the school, not a
 * person, so there is no membership, donations or events: only the school.
 */
export default function AdminShell({
  orgId,
  orgName,
  active,
  title,
  intro,
  children,
}: {
  orgId: string
  orgName: string
  active: "overview" | "people" | "roster" | "settings"
  title: string
  intro?: string
  children: ReactNode
}) {
  const items = [
    { key: "overview", href: `/schools/${orgId}`, label: "Overview", icon: LayoutDashboard },
    { key: "people", href: `/schools/${orgId}/people`, label: "People", icon: Users },
    { key: "roster", href: `/schools/${orgId}/roster`, label: "Import roster", icon: Upload },
    { key: "settings", href: `/schools/${orgId}/settings`, label: "Settings", icon: Settings },
  ] as const
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <aside className="flex flex-col gap-4">
          <div className="flex items-center gap-3 rounded-lg border p-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300">
              <Building2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{orgName}</p>
              <p className="text-xs text-muted-foreground">School administration</p>
            </div>
          </div>
          <nav className="flex flex-row flex-wrap gap-1 md:flex-col">
            {items.map(({ key, href, label, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className={`flex items-center rounded-md px-3 py-2 text-sm hover:bg-muted ${active === key ? "bg-muted font-medium" : ""}`}
              >
                <Icon className="mr-2 h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/schools" className="text-xs text-muted-foreground hover:underline">
            All my schools
          </Link>
        </aside>
        <main className="min-w-0">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
          <div className="mt-6 space-y-6">{children}</div>
        </main>
      </div>
    </div>
  )
}
