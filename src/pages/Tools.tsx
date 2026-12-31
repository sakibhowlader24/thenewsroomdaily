import { useState } from 'react'
import { Link } from 'react-router-dom'
import { SITE_URL } from '../data/site'
import { useSeo } from '../App'
import { TOOL_META, AppIcon } from './toolIcons'
import type { ToolCategory } from './toolIcons'

const PAGE_URL = SITE_URL + '/tools'

const CATEGORIES: { name: ToolCategory; blurb: string }[] = [
  { name: 'Money', blurb: 'Loans, paychecks, tips and savings, worked out in seconds.' },
  { name: 'Everyday', blurb: 'Quick answers for health, words, dates, units and passwords.' },
  { name: 'Image and Files', blurb: 'Shrink, resize and convert photos without uploading them.' },
]

export default function Tools() {
  const [openCategory, setOpenCategory] = useState<ToolCategory | null>(null)
  useSeo('Free Tools', 'Free tools from The Newsroom Daily: paycheck, tip, mortgage, car loan and BMI calculators, a word counter, unit converter, password and QR code generators, and image tools, all in your browser.', {
    canonical: PAGE_URL,
    ogUrl: PAGE_URL,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', url: SITE_URL + '/' },
      { name: 'Tools', url: PAGE_URL },
    ],
  })
  return (
    <div>
      <h1 className="text-3xl md:text-4xl font-black">Free Tools</h1>
      <p className="mt-3 text-[#4B5563] dark:text-slate-300">Simple, free tools that run entirely in your browser. No sign-up, no downloads. Tap an app to open it.</p>

      <div
        className="mt-8 overflow-hidden rounded-[2rem] px-3 py-6 shadow-xl ring-1 ring-black/20 sm:px-8 sm:py-8"
        style={{
          background:
            'radial-gradient(120% 90% at 15% 0%, rgba(56,189,248,.45) 0%, rgba(56,189,248,0) 55%), radial-gradient(110% 90% at 90% 100%, rgba(200,16,46,.35) 0%, rgba(200,16,46,0) 55%), linear-gradient(160deg,#0B2440 0%,#0F2A44 45%,#123B63 100%)',
        }}
      >
        <div className="mb-7 flex items-center justify-between rounded-3xl bg-white/10 px-5 py-4 text-white ring-1 ring-white/15 backdrop-blur">
          <div>
            <p className="text-lg font-extrabold leading-tight">The Newsroom Daily</p>
            <p className="text-sm text-white/75">15 free apps, right in your browser</p>
          </div>
          <span className="hidden shrink-0 rounded-full bg-[#C8102E] px-3 py-1 text-xs font-bold uppercase tracking-wide sm:block">Free</span>
        </div>

        <nav aria-label="Free tools" className="grid grid-cols-3 gap-x-1 gap-y-6 sm:grid-cols-5 sm:gap-x-4">
          {TOOL_META.map((tool) => (
            <Link
              key={tool.slug}
              to={'/tools/' + tool.slug}
              aria-label={tool.name + ': ' + tool.description}
              title={tool.name}
              className="group flex flex-col items-center gap-2 rounded-2xl px-1 py-1 outline-none transition-transform duration-150 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-white active:scale-95"
            >
              <AppIcon tool={tool} size={62} />
              <span
                className="flex h-8 w-full max-w-[7.5rem] items-start justify-center text-center text-[11.5px] font-medium leading-[1.35] tracking-[-0.02em] text-white sm:h-10 sm:max-w-[8.5rem] sm:text-[13px] sm:tracking-normal"
                style={{ textShadow: '0 1px 3px rgba(0,0,0,.55)', textWrap: 'balance' }}
              >
                {tool.shortName}
              </span>
            </Link>
          ))}
        </nav>

        <div className="mx-auto mt-8 h-1.5 w-32 rounded-full bg-white/50" aria-hidden="true" />
      </div>

      <div className="mt-10 space-y-3">
      {CATEGORIES.map((category) => {
        const tools = TOOL_META.filter((tool) => tool.category === category.name)
        const open = openCategory === category.name
        const panelId = 'tools-category-' + category.name.toLowerCase().replace(/[^a-z]+/g, '-')
        return (
        <section key={category.name} aria-label={category.name + ' tools'} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200/90 dark:bg-slate-800/70 dark:ring-slate-700">
          <h3>
            <button
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={() => setOpenCategory(open ? null : category.name)}
              className="flex w-full items-center gap-3 px-5 py-5 text-left outline-none transition duration-150 hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8102E] dark:hover:bg-slate-800 sm:py-4"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xl font-extrabold text-[#0F2A44] dark:text-slate-100 sm:text-lg">{category.name}</span>
                <span className="mt-0.5 hidden text-sm text-[#4B5563] dark:text-slate-300 sm:block">{category.blurb}</span>
              </span>
              <span className="hidden shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-[#4B5563] dark:bg-slate-700 dark:text-slate-200 sm:block">{tools.length} tools</span>
              <span aria-hidden="true" className={'shrink-0 text-[#C8102E] transition-transform duration-200 ' + (open ? 'rotate-180' : '')}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
              </span>
            </button>
          </h3>
          <div id={panelId} className={'grid transition-[grid-template-rows] duration-300 ease-in-out ' + (open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
            <div className="min-h-0 overflow-hidden">
          <ul className="grid gap-3 px-4 pb-4 sm:grid-cols-2">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link
                  to={'/tools/' + tool.slug}
                  className="group flex h-full items-start gap-3.5 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200/90 outline-none transition duration-150 hover:-translate-y-0.5 hover:shadow-md hover:ring-slate-300 focus-visible:ring-2 focus-visible:ring-[#C8102E] dark:bg-slate-800/70 dark:ring-slate-700 dark:hover:ring-slate-600"
                >
                  <AppIcon tool={tool} size={42} />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug text-[#0F2A44] group-hover:underline group-hover:underline-offset-2 dark:text-slate-100">{tool.name}</span>
                    <span className="mt-1 block text-sm leading-relaxed text-[#4B5563] dark:text-slate-300">{tool.description}</span>
                  </span>
                  <span aria-hidden="true" className="mt-1 shrink-0 font-bold text-[#C8102E] transition-transform duration-150 group-hover:translate-x-0.5">&rarr;</span>
                </Link>
              </li>
            ))}
          </ul>
            </div>
          </div>
        </section>
        )
      })}
      </div>

      <p className="mt-8"><Link to="/" className="text-[#C8102E] underline">&larr; Back to home</Link></p>
    </div>
  )
}
