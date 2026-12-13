"use client"

import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

// Site-wide notice. To change the wording, edit NOTICE below. To switch it off
// completely, set ENABLED to false. Change VERSION whenever the wording
// changes materially so people who already dismissed it see the new text.
const ENABLED = true
const VERSION = "funding-paused-1"
const REMIND_AFTER_DAYS = 3

const NOTICE = {
  title: "Funding is paused for now",
  paragraphs: [
    "Assalamu alaikum wa rahmatullahi wa barakatuh.",
    "We have received a very large number of emails asking for funding. We are restructuring how our internal funds are allocated, so funding is paused for the time being.",
    "This is also why phone numbers have been removed from the site.",
    "Please hold off on sending new funding requests for now. Jazakumullahu khairan for your patience and understanding.",
  ],
  button: "I understand",
}

const STORAGE_KEY = `hif.notice.${VERSION}`

// Staff and signed-in areas never show it.
const HIDDEN_ON = ["/admin", "/mosque-admin", "/dashboard", "/auth", "/oauth", "/api"]

function recentlyDismissed(): boolean {
  try {
    const at = Number(localStorage.getItem(STORAGE_KEY))
    return Boolean(at) && Date.now() - at < REMIND_AFTER_DAYS * 24 * 60 * 60 * 1000
  } catch {
    return false
  }
}

export function FundingNotice() {
  const pathname = usePathname() ?? ""
  const [open, setOpen] = useState(false)

  const hidden = !ENABLED || HIDDEN_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))

  useEffect(() => {
    if (hidden || recentlyDismissed()) return
    // A short delay so the page paints first and the notice doesn't block it.
    const t = setTimeout(() => setOpen(true), 1200)
    return () => clearTimeout(t)
  }, [hidden])

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, String(Date.now()))
    } catch {
      // Private mode: the notice may show again on the next page. That is acceptable.
    }
    setOpen(false)
  }

  if (hidden) return null

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : dismiss())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Info className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle>{NOTICE.title}</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-3 text-left">
              {NOTICE.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={dismiss} className="w-full sm:w-auto">
            {NOTICE.button}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
