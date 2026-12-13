import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Credits & Licences | Hamduk Islamic Foundation",
  description: "The people, projects and licences behind the HIF website and app.",
  alternates: { canonical: "/credits" },
}

type Entry = { what: string; who: string; links?: { label: string; href: string }[] }

const CONTENT: Entry[] = [
  {
    what: "Quran text and English translation",
    who: "Served by the Al-Quran Cloud API. The Arabic text comes from Tanzil (Creative Commons Attribution 3.0) and the English translation is Saheeh International.",
    links: [
      { label: "alquran.cloud", href: "https://alquran.cloud" },
      { label: "tanzil.net", href: "https://tanzil.net" },
    ],
  },
  {
    what: "Whole-surah recitation, verse timings, Quran search, tafsir and mushaf pages",
    who: "The Quran.com content API from the Quran Foundation. Rights differ by recitation, translation and tafsir edition, and each tafsir is named where it is shown.",
    links: [{ label: "quran.com", href: "https://quran.com" }],
  },
  {
    what: "Recitation audio",
    who: "The Islamic Network CDN, Tarteel through the Quran Universal Library (QUL), and the EveryAyah and QuranicAudio recordings. QUL names its own sources and says each resource has its own licence.",
    links: [
      { label: "cdn.islamic.network", href: "https://islamic.network" },
      { label: "qul.tarteel.ai", href: "https://qul.tarteel.ai" },
      { label: "everyayah.com", href: "https://everyayah.com" },
      { label: "quranicaudio.com", href: "https://quranicaudio.com" },
    ],
  },
]

const SOFTWARE: Entry[] = [
  {
    what: "Prayer times",
    who: "Calculated in your browser with the adhan library by Batoul Apps (MIT licence), using the Muslim World League method and standard Asr. Nothing about your location is sent anywhere.",
    links: [{ label: "github.com/batoulapps/adhan-js", href: "https://github.com/batoulapps/adhan-js" }],
  },
  {
    what: "Fonts",
    who: "Geist (Vercel) and Amiri Quran (Khaled Hosny), both under the SIL Open Font Licence 1.1.",
  },
  {
    what: "Open-source software",
    who: "Next.js and React (MIT), Tailwind CSS (MIT), Radix UI (MIT), Lucide icons (ISC) and Supabase's JavaScript client (MIT). Each project's own licence applies to its code.",
  },
]

function Section({ title, entries }: { title: string; entries: Entry[] }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold">{title}</h2>
      <dl className="mt-4 space-y-5">
        {entries.map((e) => (
          <div key={e.what} className="rounded-lg border p-4">
            <dt className="font-medium">{e.what}</dt>
            <dd className="mt-1 text-sm text-muted-foreground">
              {e.who}
              {e.links && (
                <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                  {e.links.map((l) => (
                    <a
                      key={l.href}
                      href={l.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline underline-offset-2 hover:text-foreground"
                    >
                      {l.label}
                    </a>
                  ))}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default function CreditsPage() {
  return (
    <main className="container mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Credits &amp; Licences</h1>
      <p className="mt-4 text-muted-foreground">
        Assalamu alaikum wa rahmatullahi wa barakatuh. The HIF website and app stand on the work of many people and
        projects. We name them here, with their licences, in one place.
      </p>
      <p className="mt-3 rounded-md bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        Quran text, translations, tafsir and recitations on this site are awaiting review by the HIF Shariah Board, and
        their licences are awaiting HIF&apos;s legal review. If you spot a mistake or a missing credit, please tell us
        through the{" "}
        <a href="/contact-us" className="underline underline-offset-2">
          contact page
        </a>
        .
      </p>

      <Section title="Quran, tafsir and recitation" entries={CONTENT} />
      <Section title="Prayer times, fonts and software" entries={SOFTWARE} />

      <p className="mt-10 text-sm text-muted-foreground">
        The HIF App has its own list under More, then About, including the open-source licences it ships with.
        Jazakumullahu khairan to everyone whose work this stands on.
      </p>
    </main>
  )
}
