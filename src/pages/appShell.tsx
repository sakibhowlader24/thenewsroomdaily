import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AppIcon, toolMetaByName } from './toolIcons'

// Shared app GUI shell for tool pages, matching the approved Paycheck
// Calculator design: slim app bar (back button, small app icon, one-line
// name, light How to use button), the tool itself directly below, FAQ
// folded underneath. Intro and how-to text stay in the HTML behind the
// How to use button so search engines can still read them.

export interface AppShellRelated {
  name: string
  path: string
  description: string
}

interface AppShellProps {
  name: string
  intro: string
  howTo?: string[]
  howToExtra?: ReactNode
  privacy?: string
  faqs?: { question: string; answer: string }[]
  related?: AppShellRelated[]
  disclaimer?: string
  children: ReactNode
}

export function AppShell({
  name,
  intro,
  howTo,
  howToExtra,
  privacy,
  faqs,
  related,
  disclaimer,
  children,
}: AppShellProps) {
  const meta = toolMetaByName(name)
  const [howOpen, setHowOpen] = useState(false)
  return (
    <div>
      <div
        className="overflow-hidden rounded-[2rem] shadow-xl ring-1 ring-black/20"
        style={{
          background:
            'radial-gradient(120% 90% at 15% 0%, rgba(56,189,248,.45) 0%, rgba(56,189,248,0) 55%), radial-gradient(110% 90% at 90% 100%, rgba(200,16,46,.35) 0%, rgba(200,16,46,0) 55%), linear-gradient(160deg,#0B2440 0%,#0F2A44 45%,#123B63 100%)',
        }}
      >
        <div className="px-3 pt-3 sm:px-5 sm:pt-4">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <Link
              to="/tools"
              aria-label="Back to Tools"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl font-bold text-white ring-1 ring-white/20 transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-95"
            >
              <span aria-hidden="true">&lsaquo;</span>
            </Link>
            {meta && <AppIcon tool={meta} size={32} />}
            <h1 className="min-w-0 flex-1 text-xs font-extrabold leading-tight tracking-tight min-[420px]:text-sm sm:text-lg" style={{ color: '#FFFFFF' }}>{name}</h1>
            <button
              type="button"
              aria-expanded={howOpen}
              onClick={() => setHowOpen((open) => !open)}
              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-full px-2 py-2 text-[11px] font-bold min-[420px]:px-2.5 min-[420px]:text-xs sm:gap-1.5 sm:px-3.5 sm:text-sm text-white/85 ring-1 ring-white/25 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white active:scale-95"
            >
              How to use
              <span aria-hidden="true" className={'text-xs transition-transform ' + (howOpen ? 'rotate-180' : '')}>&#9662;</span>
            </button>
          </div>
          <div hidden={!howOpen} className="mt-3 rounded-3xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur">
            <p className="leading-relaxed text-white/85">{intro}</p>
            {howTo && howTo.length > 0 && (
              <ol className="mt-4 list-decimal space-y-2.5 pl-5 leading-relaxed text-white/85">
                {howTo.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            )}
            {howToExtra}
            <p className="mt-4 text-sm font-semibold text-white/70">
              {privacy ?? 'Runs in your browser. Nothing you type is sent anywhere or stored.'}
            </p>
          </div>
        </div>
        <div className="mt-3 rounded-t-[1.75rem] bg-[#F4F7FB] px-4 py-5 dark:bg-[#0B1D31] sm:px-8 sm:py-6">
          {children}
          <div className="mx-auto mt-8 h-1.5 w-32 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
        </div>
      </div>

      {faqs && faqs.length > 0 && (
        <details className="group mt-6 overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200/90 dark:bg-[#122840] dark:ring-[#24405E]">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-lg font-extrabold text-[#0F2A44] dark:text-slate-100 [&::-webkit-details-marker]:hidden">
            Frequently asked questions
            <span aria-hidden="true" className="text-[#C8102E] transition-transform group-open:rotate-180">&#9662;</span>
          </summary>
          <div className="space-y-5 px-5 pb-6">
            {faqs.map((faq) => (
              <div key={faq.question}>
                <h3 className="font-bold text-[#0F2A44] dark:text-slate-100">{faq.question}</h3>
                <p className="mt-1 leading-relaxed text-[#4B5563] dark:text-slate-300">{faq.answer}</p>
              </div>
            ))}
          </div>
        </details>
      )}

      {related && related.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold">Related tools</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {related.map((tool) => {
              const toolMeta = toolMetaByName(tool.name)
              return (
                <Link
                  key={tool.path}
                  to={tool.path}
                  className="flex items-start gap-3.5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/90 transition hover:-translate-y-0.5 hover:shadow-md dark:bg-[#122840] dark:ring-[#24405E]"
                >
                  {toolMeta && <AppIcon tool={toolMeta} size={46} />}
                  <span>
                    <span className="block text-lg font-bold leading-snug">{tool.name}</span>
                    <span className="mt-1 block text-sm text-[#4B5563] dark:text-slate-300">{tool.description}</span>
                    <span className="mt-3 block text-sm font-bold text-[#C8102E]">Open app &rarr;</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {disclaimer && <p className="mt-6 text-sm text-[#6B7280]">{disclaimer}</p>}
    </div>
  )
}
