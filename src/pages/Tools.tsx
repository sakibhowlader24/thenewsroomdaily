import { Link } from 'react-router-dom'
import { SITE_URL } from '../data/site'
import { useSeo } from '../App'

const PAGE_URL = SITE_URL + '/tools'

const TOOLS = [
  {
    name: 'Student Loan Payoff Calculator',
    path: '/tools/student-loan-payoff-calculator',
    description: 'See your debt-free date and total interest, and how much extra monthly payments can save you.',
  },
  {
    name: 'Mortgage Calculator',
    path: '/tools/mortgage-calculator',
    description: 'Estimate your monthly payment with taxes, insurance, HOA and PMI, plus total interest and payoff date.',
  },
  {
    name: 'Image Compressor',
    path: '/tools/image-compressor',
    description: 'Shrink JPG, PNG and WebP images right in your browser. Your files never leave your device.',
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
            <h2 className="font-serif text-xl font-bold">{tool.name}</h2>
            <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300">{tool.description}</p>
            <p className="mt-4 text-sm font-bold text-[#C8102E]">Use the tool &rarr;</p>
          </Link>
        ))}
      </div>
      <p className="mt-8"><Link to="/" className="text-[#C8102E] underline">&larr; Back to home</Link></p>
    </div>
  )
}
