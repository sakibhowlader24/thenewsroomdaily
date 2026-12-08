import { Link } from 'react-router-dom'
import { SITE_URL } from '../data/site'
import { useSeo } from '../App'

const PAGE_URL = SITE_URL + '/tools'

const ICON_CLASS = 'h-7 w-7 text-white'

const TOOLS = [
  {
    name: 'Student Loan Payoff Calculator',
    path: '/tools/student-loan-payoff-calculator',
    description: 'See your debt-free date and total interest, and how much extra monthly payments can save you.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={ICON_CLASS} aria-hidden="true">
        <rect x="4" y="2" width="16" height="20" rx="2" />
        <line x1="8" x2="16" y1="6" y2="6" />
        <line x1="16" y1="14" x2="16" y2="18" />
        <path d="M8 10h.01" />
        <path d="M12 10h.01" />
        <path d="M16 10h.01" />
        <path d="M8 14h.01" />
        <path d="M12 14h.01" />
      </svg>
    ),
  },
  {
    name: 'Mortgage Calculator',
    path: '/tools/mortgage-calculator',
    description: 'Estimate your monthly payment with taxes, insurance, HOA and PMI, plus total interest and payoff date.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={ICON_CLASS} aria-hidden="true">
        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
  },
  {
    name: 'Image Compressor',
    path: '/tools/image-compressor',
    description: 'Shrink JPG, PNG and WebP images right in your browser. Your files never leave your device.',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={ICON_CLASS} aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <circle cx="9" cy="9" r="2" />
        <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
      </svg>
    ),
  },
]

export default function Tools() {
  useSeo('Free Tools', 'Free tools from The Newsroom Daily: pay off student loans faster, estimate a mortgage payment, and compress images in your browser.', {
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
      <h1 className="font-serif text-3xl md:text-4xl font-black">Free Tools</h1>
      <p className="mt-3 text-[#4B5563] dark:text-slate-300">Simple, free tools that run entirely in your browser. No sign-up, no downloads.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link key={tool.path} to={tool.path} className="block bg-white border rounded-lg p-5 shadow-sm hover:border-[#C8102E] dark:bg-[#122840] dark:border-[#24405E] dark:hover:border-[#C8102E]">
            <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#0F2A44] dark:bg-[#C8102E]">{tool.icon}</span>
            <h2 className="mt-4 font-serif text-xl font-bold">{tool.name}</h2>
            <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300">{tool.description}</p>
            <p className="mt-4 text-sm font-bold text-[#C8102E]">Use the tool &rarr;</p>
          </Link>
        ))}
      </div>
      <p className="mt-8"><Link to="/" className="text-[#C8102E] underline">&larr; Back to home</Link></p>
    </div>
  )
}
