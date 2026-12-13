"use client"

import { useEffect, useMemo, useState } from "react"
import {
  DEFAULT_PLACE,
  METHOD_LABEL,
  NIGERIAN_CITIES,
  PRAYERS,
  PRAYER_LABELS,
  formatAt,
  prayerState,
} from "@/lib/prayer/times"

const CITY_KEY = "hif.prayerCity"

function loadCity() {
  try {
    const name = localStorage.getItem(CITY_KEY)
    return NIGERIAN_CITIES.find((c) => c.name === name) ?? DEFAULT_PLACE
  } catch {
    return DEFAULT_PLACE
  }
}

export function PrayerTimesBanner({ compact = false }: { compact?: boolean }) {
  // Times are worked out in the browser. Wait until mounted so the server and
  // browser never disagree about "now".
  const [now, setNow] = useState<Date | null>(null)
  const [place, setPlace] = useState(DEFAULT_PLACE)

  useEffect(() => {
    setPlace(loadCity())
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 30_000)
    return () => clearInterval(id)
  }, [])

  const state = useMemo(() => (now ? prayerState(place, now) : null), [place, now])

  if (!state) return null

  const nextTime = formatAt(place, state.next.at)

  if (compact) {
    return (
      <div
        className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-900"
        title={`Next prayer: ${PRAYER_LABELS[state.next.key]} at ${nextTime}`}
      >
        <div className="relative h-6 w-6 rounded-full border-2 border-emerald-200">
          <div
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-emerald-600"
            style={{ transform: `rotate(${state.progress * 3.6}deg)` }}
          />
          <div className="absolute inset-1 rounded-full bg-emerald-600/10" />
        </div>
        <span className="hidden lg:inline">{PRAYER_LABELS[state.next.key]}</span>
        <span className="font-semibold">{nextTime}</span>
      </div>
    )
  }

  return (
    <div className="mb-6 rounded-lg border border-white/20 bg-white/10 p-3 text-white backdrop-blur">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/70">
            Today&apos;s Salah Times ·{" "}
            <label className="inline-flex items-center">
              <span className="sr-only">City</span>
              <select
                value={place.name}
                onChange={(e) => {
                  const chosen = NIGERIAN_CITIES.find((c) => c.name === e.target.value) ?? DEFAULT_PLACE
                  setPlace(chosen)
                  try {
                    localStorage.setItem(CITY_KEY, chosen.name)
                  } catch {
                    // Private mode: the choice just won't be remembered.
                  }
                }}
                className="cursor-pointer rounded border-0 bg-transparent p-0 text-xs uppercase tracking-wide text-white underline decoration-dotted underline-offset-2 focus:outline-none focus:ring-1 focus:ring-white/60"
              >
                {NIGERIAN_CITIES.map((c) => (
                  <option key={c.name} value={c.name} className="text-black normal-case">
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </p>
          <p className="font-semibold">
            Now: {PRAYER_LABELS[state.current.key]} · Next: {PRAYER_LABELS[state.next.key]} {nextTime}
          </p>
        </div>
        <div className="grid grid-cols-5 gap-2 text-center text-xs sm:min-w-[420px]">
          {PRAYERS.map((key) => (
            <div
              key={key}
              className={`rounded-md px-2 py-1 ${key === state.current.key ? "bg-white/25" : "bg-white/10"}`}
            >
              <p className="text-white/70">{PRAYER_LABELS[key]}</p>
              <p className="font-semibold">{formatAt(place, state.today[key])}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
        <div className="h-full rounded-full bg-amber-300" style={{ width: `${state.progress}%` }} />
      </div>
      <p className="mt-2 text-[11px] text-white/60">
        Calculated for {place.name} ({METHOD_LABEL}). Your local mosque may differ by a few minutes.
      </p>
    </div>
  )
}
