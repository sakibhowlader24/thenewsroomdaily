import type { ReactNode } from 'react'

export type ToolCategory = 'Money' | 'Everyday' | 'Image and Files'

export interface ToolMeta {
  slug: string
  name: string
  shortName: string
  description: string
  category: ToolCategory
  gradient: string
  glyph: ReactNode
}

const G = 'h-[56%] w-[56%]'

function glyph(children: ReactNode, filled = false) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={G}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export const TOOL_META: ToolMeta[] = [
  {
    slug: 'student-loan-payoff-calculator',
    name: 'Student Loan Payoff Calculator',
    shortName: 'Student Loan Calculator',
    description: 'See your debt-free date and total interest, and how much extra monthly payments can save you.',
    category: 'Money',
    gradient: 'linear-gradient(145deg,#6366F1,#8B5CF6)',
    glyph: glyph(<><path d="M22 9 12 4 2 9l10 5 10-5z" /><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5" /><path d="M22 9v5" /></>),
  },
  {
    slug: 'mortgage-calculator',
    name: 'Mortgage Calculator',
    shortName: 'Mortgage Calculator',
    description: 'Estimate your monthly payment with taxes, insurance, HOA and PMI, plus total interest and payoff date.',
    category: 'Money',
    gradient: 'linear-gradient(145deg,#1D4ED8,#38BDF8)',
    glyph: glyph(<><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22v-8h6v8" /></>),
  },
  {
    slug: 'image-compressor',
    name: 'Image Compressor',
    shortName: 'Image Compress',
    description: 'Shrink JPG, PNG and WebP images right in your browser. Your files never leave your device.',
    category: 'Image and Files',
    gradient: 'linear-gradient(145deg,#F59E0B,#F97316)',
    glyph: glyph(<><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="2" /><path d="m21 15-4.5-4.5L6 21" /></>),
  },
  {
    slug: 'paycheck-calculator',
    name: 'Paycheck Calculator',
    shortName: 'Paycheck Calculator',
    description: 'Estimate your take-home pay after taxes, 401(k) and deductions, per paycheck and per year.',
    category: 'Money',
    gradient: 'linear-gradient(145deg,#059669,#34D399)',
    glyph: glyph(<><rect x="2" y="6" width="20" height="12" rx="2" /><circle cx="12" cy="12" r="2.5" /><path d="M6 12h.01M18 12h.01" /></>),
  },
  {
    slug: 'tip-calculator',
    name: 'Tip Calculator',
    shortName: 'Tip Calculator',
    description: "Work out the tip, total bill and each person's share in seconds.",
    category: 'Money',
    gradient: 'linear-gradient(145deg,#EC4899,#F43F5E)',
    glyph: glyph(<><path d="M19 5 5 19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" /></>),
  },
  {
    slug: 'compound-interest-calculator',
    name: 'Compound Interest Calculator',
    shortName: 'Compound Interest Calculator',
    description: 'See how savings grow with monthly contributions and compound interest.',
    category: 'Money',
    gradient: 'linear-gradient(145deg,#2563EB,#7C3AED)',
    glyph: glyph(<><path d="M3 17l6-6 4 4 8-8" /><path d="M15 7h6v6" /></>),
  },
  {
    slug: 'car-loan-calculator',
    name: 'Car Loan Calculator',
    shortName: 'Car Loan Calculator',
    description: 'Estimate your monthly car payment with trade-in, sales tax and APR.',
    category: 'Money',
    gradient: 'linear-gradient(145deg,#0F766E,#2DD4BF)',
    glyph: glyph(<><path d="M5 11l1.6-4.6A2 2 0 0 1 8.5 5h7a2 2 0 0 1 1.9 1.4L19 11" /><path d="M3 17v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" /><path d="M9 17h6" /></>),
  },
  {
    slug: 'bmi-calculator',
    name: 'BMI Calculator',
    shortName: 'BMI Calculator',
    description: 'Check your body mass index and healthy weight range in seconds.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#E11D48,#FB7185)',
    glyph: glyph(<><path d="M12 20.5s-7.5-4.7-9.7-9.3A5.4 5.4 0 0 1 12 6.4a5.4 5.4 0 0 1 9.7 4.8C19.5 15.8 12 20.5 12 20.5z" /><path d="M4 12h4l1.5-2.5L12 14l1.5-2H20" /></>),
  },
  {
    slug: 'word-counter',
    name: 'Word Counter',
    shortName: 'Word Counter',
    description: 'Count words, characters and reading time instantly.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#7C3AED,#C084FC)',
    glyph: glyph(<><path d="M4 6V4h16v2" /><path d="M12 4v16" /><path d="M9 20h6" /></>),
  },
  {
    slug: 'age-calculator',
    name: 'Age Calculator',
    shortName: 'Age Calculator',
    description: 'Your exact age, days lived and next birthday countdown.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#D97706,#FBBF24)',
    glyph: glyph(<><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M16 3v4M8 3v4M3 11h18" /><path d="M8 15h.01M12 15h.01M16 15h.01" /></>),
  },
  {
    slug: 'unit-converter',
    name: 'Unit Converter',
    shortName: 'Unit Converter',
    description: 'Convert length, temperature, weight and volume instantly.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#0891B2,#22D3EE)',
    glyph: glyph(<><path d="M8 3 4 7l4 4" /><path d="M4 7h16" /><path d="m16 21 4-4-4-4" /><path d="M20 17H4" /></>),
  },
  {
    slug: 'password-generator',
    name: 'Password Generator',
    shortName: 'Password Generator',
    description: 'Create strong random passwords safely in your browser.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#1F2937,#4B5563)',
    glyph: glyph(<><rect x="4" y="11" width="16" height="10" rx="3" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none" /></>),
  },
  {
    slug: 'qr-code-generator',
    name: 'QR Code Generator',
    shortName: 'QR Code Generator',
    description: 'Turn any link or text into a downloadable QR code.',
    category: 'Everyday',
    gradient: 'linear-gradient(145deg,#FFFFFF,#E5E7EB)',
    glyph: glyph(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><path d="M14 14h3v3h-3zM21 14v.01M14 21v.01M18.5 18.5H21V21h-2.5z" /></>),
  },
  {
    slug: 'image-resizer',
    name: 'Image Resizer',
    shortName: 'Image Resizer',
    description: 'Resize photos to exact pixels, right in your browser.',
    category: 'Image and Files',
    gradient: 'linear-gradient(145deg,#9333EA,#DB2777)',
    glyph: glyph(<><path d="M15 3h6v6" /><path d="m21 3-7.5 7.5" /><path d="M9 21H3v-6" /><path d="m3 21 7.5-7.5" /></>),
  },
  {
    slug: 'heic-to-jpg-converter',
    name: 'HEIC to JPG Converter',
    shortName: 'HEIC to JPG Converter',
    description: 'Convert iPhone HEIC photos to JPG in your browser.',
    category: 'Image and Files',
    gradient: 'linear-gradient(145deg,#16A34A,#84CC16)',
    glyph: glyph(<><rect x="7" y="3" width="14" height="14" rx="3" /><path d="M3 11v8a2 2 0 0 0 2 2h8" /><circle cx="11.5" cy="8" r="1.4" /><path d="m21 14-3.5-3.5L11 17" /></>),
  },
]

export function toolMetaByName(name: string): ToolMeta | undefined {
  return TOOL_META.find((t) => t.name === name)
}

export function AppIcon({ tool, size = 64 }: { tool: ToolMeta; size?: number }) {
  const dark = tool.slug === 'qr-code-generator'
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.26),
        background: tool.gradient,
        color: dark ? '#111827' : '#FFFFFF',
        boxShadow:
          'inset 0 1px 1px rgba(255,255,255,.45), inset 0 -8px 14px rgba(0,0,0,.14), 0 6px 14px rgba(2,12,27,.35)',
      }}
    >
      {tool.glyph}
    </span>
  )
}
