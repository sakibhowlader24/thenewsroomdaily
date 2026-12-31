import { useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SITE_URL, SITE_NAME } from '../data/site'
import { useSeo } from '../App'
import { AppIcon, toolMetaByName } from './toolIcons'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

function parseNumber(value: string): number {
  const n = Number(value.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

const CARD =
  'bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]'
const LABEL = 'block text-sm font-bold text-[#0F2A44] dark:text-slate-100'
const INPUT_WRAP =
  'mt-1 flex items-center border rounded px-3 dark:border-[#24405E] focus-within:border-[#C8102E]'
const INPUT = 'w-full bg-transparent px-2 py-2 outline-none'
const HELP = 'text-xs text-[#6B7280] mt-1'
const SELECT =
  'mt-1 w-full border rounded px-3 py-2 bg-transparent outline-none dark:border-[#24405E] dark:bg-[#122840] focus:border-[#C8102E]'

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  prefix?: string
  suffix?: string
  help?: string
}

function Field({ id, label, value, onChange, prefix, suffix, help }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className={INPUT_WRAP}>
        {prefix && <span className="text-[#6B7280]">{prefix}</span>}
        <input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={INPUT}
          aria-describedby={help ? id + '-help' : undefined}
        />
        {suffix && <span className="text-[#6B7280]">{suffix}</span>}
      </div>
      {help && (
        <p id={id + '-help'} className={HELP}>
          {help}
        </p>
      )}
    </div>
  )
}

interface ResultCardProps {
  label: string
  value: string
  sub?: string
  hero?: boolean
}

function ResultCard({ label, value, sub, hero }: ResultCardProps) {
  if (hero) {
    return (
      <div className="bg-[#0F2A44] text-white rounded-lg p-6 dark:bg-[#081524]">
        <p className="text-sm font-bold tracking-wide text-slate-300">{label}</p>
        <p className="text-3xl font-black mt-2">{value}</p>
        {sub && <p className="mt-1 text-slate-300">{sub}</p>}
      </div>
    )
  }
  return (
    <div className={CARD}>
      <p className="text-sm font-bold tracking-wide text-[#6B7280]">{label}</p>
      <p className="text-3xl font-black mt-2 text-[#0F2A44] dark:text-slate-100">
        {value}
      </p>
      {sub && <p className="mt-1 text-[#6B7280]">{sub}</p>}
    </div>
  )
}

const RELATED = {
  paycheck: {
    name: 'Paycheck Calculator',
    path: '/tools/paycheck-calculator',
    description: 'Estimate your take-home pay after taxes, 401(k), and other deductions.',
  },
  tip: {
    name: 'Tip Calculator',
    path: '/tools/tip-calculator',
    description: 'Work out the tip, the total, and what each person pays when splitting a bill.',
  },
  compound: {
    name: 'Compound Interest Calculator',
    path: '/tools/compound-interest-calculator',
    description: 'See how savings grow with monthly contributions and compound interest.',
  },
  carLoan: {
    name: 'Car Loan Calculator',
    path: '/tools/car-loan-calculator',
    description: 'Estimate your monthly car payment, total interest, and total cost.',
  },
  bmi: {
    name: 'BMI Calculator',
    path: '/tools/bmi-calculator',
    description: 'Check your body mass index and the healthy weight range for your height.',
  },
  studentLoan: {
    name: 'Student Loan Payoff Calculator',
    path: '/tools/student-loan-payoff-calculator',
    description: 'See your debt-free date and how extra payments can save you interest.',
  },
  mortgage: {
    name: 'Mortgage Calculator',
    path: '/tools/mortgage-calculator',
    description: 'Estimate your monthly mortgage payment with taxes, insurance, HOA and PMI.',
  },
  imageCompressor: {
    name: 'Image Compressor',
    path: '/tools/image-compressor',
    description: 'Shrink JPG, PNG and WebP images right in your browser.',
  },
} as const

type ToolKey = keyof typeof RELATED

interface ToolShellProps {
  slug: string
  name: string
  seoDescription: string
  intro: string
  howTo: string[]
  faqs: { question: string; answer: string }[]
  related: ToolKey[]
  disclaimer?: string
  appGui?: boolean
  children: ReactNode
}

function ToolShell({
  slug,
  name,
  seoDescription,
  intro,
  howTo,
  faqs,
  related,
  disclaimer,
  appGui,
  children,
}: ToolShellProps) {
  const pageUrl = SITE_URL + '/tools/' + slug
  useSeo(name, seoDescription, {
    canonical: pageUrl,
    ogUrl: pageUrl,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', url: SITE_URL + '/' },
      { name: 'Tools', url: SITE_URL + '/tools' },
      { name, url: pageUrl },
    ],
  })
  const meta = toolMetaByName(name)
  const [howOpen, setHowOpen] = useState(false)
  if (appGui) {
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
              <ol className="mt-4 list-decimal space-y-2.5 pl-5 leading-relaxed text-white/85">
                {howTo.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              <p className="mt-4 text-sm font-semibold text-white/70">
                Runs in your browser. Nothing you type is sent anywhere or stored.
              </p>
            </div>
          </div>
          <div className="mt-3 rounded-t-[1.75rem] bg-[#F4F7FB] px-4 py-5 dark:bg-[#0B1D31] sm:px-8 sm:py-6">
            {children}
            <div className="mx-auto mt-8 h-1.5 w-32 rounded-full bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
          </div>
        </div>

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

        <section className="mt-8">
          <h2 className="text-2xl font-bold">Related tools</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {related.map((key) => {
              const tool = RELATED[key]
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

        <p className="mt-6 text-sm text-[#6B7280]">
          {disclaimer ?? 'This calculator is for planning only. It is not financial advice.'}{' '}
          | {SITE_NAME}
        </p>
      </div>
    )
  }
  return (
    <div>
      <div className="flex items-center gap-4">
        {meta && <AppIcon tool={meta} size={56} />}
        <div>
          <p className="text-xs font-bold tracking-wide text-[#C8102E]">TOOLS</p>
          <h1 className="text-3xl font-black mt-1">{name}</h1>
        </div>
      </div>
      <p className="text-[#6B7280] mt-3 leading-relaxed">{intro}</p>
      <p className="text-sm text-[#6B7280] mt-2">
        Everything runs in your browser. Nothing you type is sent anywhere or
        stored.
      </p>

      {children}

      <section className="mt-8">
        <h2 className="text-2xl font-bold">How to use this calculator</h2>
        <div className={'mt-4 ' + CARD}>
          <ol className="list-decimal pl-5 space-y-3 leading-relaxed">
            {howTo.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">Frequently asked questions</h2>
        <div className="mt-4 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.question} className={CARD}>
              <h3 className="font-bold text-[#0F2A44] dark:text-slate-100">
                {faq.question}
              </h3>
              <p className="mt-2 leading-relaxed text-[#4B5563] dark:text-slate-300">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-2xl font-bold">Related tools</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {related.map((key) => {
            const tool = RELATED[key]
            return (
              <Link
                key={tool.path}
                to={tool.path}
                className="block bg-white border rounded-lg p-5 shadow-sm hover:border-[#C8102E] dark:bg-[#122840] dark:border-[#24405E] dark:hover:border-[#C8102E]"
              >
                <h3 className="text-lg font-bold">{tool.name}</h3>
                <p className="mt-2 text-sm text-[#4B5563] dark:text-slate-300">
                  {tool.description}
                </p>
                <p className="mt-4 text-sm font-bold text-[#C8102E]">
                  Use the tool &rarr;
                </p>
              </Link>
            )
          })}
        </div>
      </section>

      <p className="mt-6 text-sm text-[#6B7280]">
        {disclaimer ?? 'This calculator is for planning only. It is not financial advice.'}{' '}
        | {SITE_NAME}
      </p>
    </div>
  )
}

function BreakdownRow({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div
      className={
        'flex items-center justify-between gap-4 py-2 border-b border-gray-100 dark:border-[#24405E] last:border-0' +
        (bold ? ' font-bold text-[#0F2A44] dark:text-slate-100' : '')
      }
    >
      <span>{label}</span>
      <span>{value}</span>
    </div>
  )
}

export function PaycheckCalculator() {
  const [salaryInput, setSalaryInput] = useState('60000')
  const [frequency, setFrequency] = useState('26')
  const [federalInput, setFederalInput] = useState('12')
  const [stateInput, setStateInput] = useState('5')
  const [retirementInput, setRetirementInput] = useState('6')
  const [otherInput, setOtherInput] = useState('0')

  const salary = parseNumber(salaryInput)
  const periods = Number(frequency) || 26
  const gross = salary / periods
  const federal = (gross * parseNumber(federalInput)) / 100
  const state = (gross * parseNumber(stateInput)) / 100
  const retirement = (gross * parseNumber(retirementInput)) / 100
  const other = parseNumber(otherInput)
  const totalDeductions = federal + state + retirement + other
  const net = gross - totalDeductions
  const annualNet = net * periods

  return (
    <ToolShell
      slug="paycheck-calculator"
      name="Paycheck Calculator"
      seoDescription="Free paycheck calculator: estimate your take-home pay per paycheck and per year after federal tax, state tax, 401(k), and other deductions."
      intro="Estimate how much of your salary actually lands in your bank account each payday. Enter your annual salary, how often you are paid, and your deduction percentages to see your gross pay, every deduction, and your net take-home pay."
      howTo={[
        'Enter your annual salary before taxes and deductions.',
        'Choose how often you are paid: weekly, every two weeks, twice a month, or monthly.',
        'Enter the percentages taken out for federal tax, state tax, and your 401(k). You can copy these from a recent pay stub.',
        'Add any other flat deduction per paycheck, such as health insurance premiums.',
        'Your net pay per paycheck and per year update instantly as you type.',
      ]}
      faqs={[
        {
          question: 'Why is my actual paycheck different from this estimate?',
          answer:
            'Real paychecks also reflect tax brackets, pre-tax benefits, garnishments, overtime, bonuses, and payroll taxes such as Social Security and Medicare. This calculator uses the flat percentages you enter, so treat the result as a planning estimate, not an exact payroll figure.',
        },
        {
          question: 'What is the difference between biweekly and semimonthly pay?',
          answer:
            'Biweekly means you are paid every two weeks, which is 26 paychecks a year. Semimonthly means you are paid twice a month on set dates, which is 24 paychecks a year. Two months each year have an extra biweekly paycheck.',
        },
        {
          question: 'How do I find my tax percentages?',
          answer:
            'Look at a recent pay stub. Divide the federal tax withheld by your gross pay for that period, then multiply by 100. Do the same for state tax. Those percentages give you a realistic starting point for this calculator.',
        },
      ]}
      related={['compound', 'carLoan', 'studentLoan']}
      disclaimer="Estimate only, not tax advice. The percentages are the ones you enter, so your real withholding will differ."
      appGui
    >
      <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <section aria-label="Your pay details" className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/90 dark:bg-[#122840] dark:ring-[#24405E] sm:p-6">
          <div>
            <label htmlFor="paycheck-salary" className="text-sm font-extrabold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100">
              Annual salary
            </label>
            <div className="mt-2 flex min-h-16 items-center rounded-2xl bg-[#F4F7FB] px-4 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-[#C8102E] dark:bg-[#0B1D31] dark:ring-[#24405E]">
              <span className="text-2xl font-extrabold text-[#6B7280]">$</span>
              <input
                id="paycheck-salary"
                inputMode="decimal"
                value={salaryInput}
                onChange={(e) => setSalaryInput(e.target.value)}
                className="w-full min-w-0 bg-transparent px-2 text-3xl font-black text-[#0F2A44] outline-none dark:text-white"
                aria-describedby="paycheck-salary-help"
              />
            </div>
            <input
              type="range"
              min={20000}
              max={200000}
              step={1000}
              value={Math.min(200000, Math.max(20000, salary || 20000))}
              onChange={(e) => setSalaryInput(e.target.value)}
              aria-label="Annual salary slider"
              className="mt-4 h-2 w-full cursor-pointer accent-[#C8102E]"
            />
            <div className="flex justify-between text-xs font-semibold text-[#6B7280]">
              <span>$20k</span>
              <span>$200k</span>
            </div>
            <p id="paycheck-salary-help" className="mt-2 text-xs text-[#6B7280]">
              Your yearly pay before taxes and deductions.
            </p>
          </div>

          <fieldset className="mt-7">
            <legend className="text-sm font-extrabold uppercase tracking-wide text-[#0F2A44] dark:text-slate-100">
              How often are you paid?
            </legend>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { value: '52', label: 'Weekly', sub: '52 pays' },
                { value: '26', label: 'Biweekly', sub: '26 pays' },
                { value: '24', label: 'Twice a month', sub: '24 pays' },
                { value: '12', label: 'Monthly', sub: '12 pays' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={frequency === option.value}
                  onClick={() => setFrequency(option.value)}
                  className={
                    'min-h-14 rounded-2xl px-2 py-2 text-sm font-extrabold leading-tight ring-1 transition active:scale-95 ' +
                    (frequency === option.value
                      ? 'bg-[#0F2A44] text-white ring-[#0F2A44]'
                      : 'bg-[#F4F7FB] text-[#0F2A44] ring-slate-200 hover:ring-[#C8102E] dark:bg-[#0B1D31] dark:text-slate-100 dark:ring-[#24405E]')
                  }
                >
                  {option.label}
                  <span className={'mt-0.5 block text-xs font-semibold ' + (frequency === option.value ? 'text-white/70' : 'text-[#6B7280]')}>
                    {option.sub}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-7 space-y-6">
            {[
              {
                id: 'paycheck-federal',
                label: 'Federal tax',
                value: federalInput,
                set: setFederalInput,
                max: 40,
                help: 'Percent of gross pay withheld for federal tax.',
              },
              {
                id: 'paycheck-state',
                label: 'State tax',
                value: stateInput,
                set: setStateInput,
                max: 15,
                help: 'Percent of gross pay withheld for state tax. Use 0 if your state has none.',
              },
              {
                id: 'paycheck-401k',
                label: '401(k) contribution',
                value: retirementInput,
                set: setRetirementInput,
                max: 30,
                help: 'Percent of gross pay going into your 401(k).',
              },
            ].map((field) => (
              <div key={field.id}>
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={field.id} className="font-extrabold text-[#0F2A44] dark:text-slate-100">
                    {field.label}
                  </label>
                  <div className="flex min-h-12 w-28 items-center rounded-2xl bg-[#F4F7FB] px-3 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-[#C8102E] dark:bg-[#0B1D31] dark:ring-[#24405E]">
                    <input
                      id={field.id}
                      inputMode="decimal"
                      value={field.value}
                      onChange={(e) => field.set(e.target.value)}
                      className="w-full min-w-0 bg-transparent text-right text-lg font-black text-[#0F2A44] outline-none dark:text-white"
                      aria-describedby={field.id + '-help'}
                    />
                    <span className="font-extrabold text-[#6B7280]">%</span>
                  </div>
                </div>
                <input
                  type="range"
                  min={0}
                  max={field.max}
                  step={0.5}
                  value={Math.min(field.max, Math.max(0, parseNumber(field.value)))}
                  onChange={(e) => field.set(e.target.value)}
                  aria-label={field.label + ' slider'}
                  className="mt-3 h-2 w-full cursor-pointer accent-[#C8102E]"
                />
                <p id={field.id + '-help'} className="mt-1 text-xs text-[#6B7280]">
                  {field.help}
                </p>
              </div>
            ))}

            <div>
              <label htmlFor="paycheck-other" className="font-extrabold text-[#0F2A44] dark:text-slate-100">
                Other deductions per paycheck
              </label>
              <div className="mt-2 flex min-h-14 items-center rounded-2xl bg-[#F4F7FB] px-4 ring-1 ring-slate-200 focus-within:ring-2 focus-within:ring-[#C8102E] dark:bg-[#0B1D31] dark:ring-[#24405E]">
                <span className="text-lg font-extrabold text-[#6B7280]">$</span>
                <input
                  id="paycheck-other"
                  inputMode="decimal"
                  value={otherInput}
                  onChange={(e) => setOtherInput(e.target.value)}
                  className="w-full min-w-0 bg-transparent px-2 text-xl font-black text-[#0F2A44] outline-none dark:text-white"
                  aria-describedby="paycheck-other-help"
                />
              </div>
              <p id="paycheck-other-help" className="mt-1 text-xs text-[#6B7280]">
                Flat amount per paycheck, such as health insurance.
              </p>
            </div>
          </div>
        </section>

        <section aria-label="Your take-home pay" className="space-y-4">
          <div
            className="overflow-hidden rounded-3xl p-6 text-white shadow-lg ring-1 ring-black/20"
            style={{
              background:
                'radial-gradient(110% 100% at 100% 0%, rgba(200,16,46,.55) 0%, rgba(200,16,46,0) 55%), linear-gradient(150deg,#123B63 0%,#0F2A44 60%,#0B2440 100%)',
            }}
          >
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-sky-300">
              Net pay per paycheck
            </p>
            <p className="mt-2 break-words text-5xl font-black leading-none tracking-tight">
              {money.format(net)}
            </p>
            <p className="mt-3 text-white/75">
              Gross pay per paycheck: {money.format(gross)}
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <p className="text-xs font-bold uppercase tracking-wide text-white/65">Annual take-home</p>
                <p className="mt-1 whitespace-nowrap text-lg font-black sm:text-xl">{money.format(annualNet)}</p>
              </div>
              <div className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
                <p className="text-xs font-bold uppercase tracking-wide text-white/65">Paychecks a year</p>
                <p className="mt-1 text-xl font-black">{periods}</p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200/90 dark:bg-[#122840] dark:ring-[#24405E] sm:p-6">
            <h2 className="text-xl font-extrabold">Where each paycheck goes</h2>
            <div className="mt-4 space-y-4">
              {[
                { label: 'Federal tax', value: federal },
                { label: 'State tax', value: state },
                { label: '401(k) contribution', value: retirement },
                { label: 'Other deductions', value: other },
                { label: 'Net pay', value: net },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className={row.label === 'Net pay' ? 'font-extrabold text-[#0F2A44] dark:text-white' : 'text-[#4B5563] dark:text-slate-300'}>
                      {row.label}
                    </span>
                    <span className={row.label === 'Net pay' ? 'font-black text-[#0F2A44] dark:text-white' : 'font-bold'}>
                      {row.label === 'Net pay' ? money.format(row.value) : '-' + money.format(row.value)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#0B1D31]" aria-hidden="true">
                    <div
                      className={'h-full rounded-full ' + (row.label === 'Net pay' ? 'bg-[#C8102E]' : 'bg-[#123B63] dark:bg-sky-400')}
                      style={{
                        width:
                          (gross > 0
                            ? Math.min(100, Math.max(0, (row.value / gross) * 100))
                            : 0) + '%',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex items-baseline justify-between border-t border-slate-100 pt-4 dark:border-[#24405E]">
              <span className="font-extrabold">Gross pay</span>
              <span className="font-black">{money.format(gross)}</span>
            </div>
            {net < 0 && (
              <p className="mt-3 text-sm font-bold text-[#C8102E]" role="alert">
                Your deductions are larger than your gross pay. Check the
                percentages you entered.
              </p>
            )}
          </div>
        </section>
      </div>
    </ToolShell>
  )
}

export function TipCalculator() {
  const [billInput, setBillInput] = useState('60')
  const [tipInput, setTipInput] = useState('20')
  const [peopleInput, setPeopleInput] = useState('2')
  const [roundUp, setRoundUp] = useState(false)

  const bill = parseNumber(billInput)
  const tipPercent = parseNumber(tipInput)
  const people = Math.max(1, Math.floor(parseNumber(peopleInput)) || 1)

  const rawTip = (bill * tipPercent) / 100
  const total = roundUp ? Math.ceil(bill + rawTip) : bill + rawTip
  const tip = total - bill
  const perPerson = total / people
  const tipPerPerson = tip / people

  return (
    <ToolShell
      slug="tip-calculator"
      name="Tip Calculator"
      seoDescription="Free tip calculator: enter your bill, pick a tip percentage, and split the total evenly between everyone at the table."
      intro="Work out the right tip in seconds. Enter your bill, tap a tip percentage or type your own, and see the tip amount, the total, and what each person pays when you split the check."
      howTo={[
        'Enter the bill amount before the tip.',
        'Tap a preset tip percentage (15%, 18%, 20%, or 25%) or type your own.',
        'Enter how many people are splitting the bill.',
        'Turn on round up if you want the final total to be a whole dollar amount.',
        'The tip, total, and per-person amounts update instantly.',
      ]}
      faqs={[
        {
          question: 'How much should you tip at a restaurant in the US?',
          answer:
            'A common range is 15% to 20% of the pre-tax bill for table service, with 20% widely treated as standard for good service. For excellent service many people tip 25%. Counter service and takeout usually get less, or nothing.',
        },
        {
          question: 'Should you tip on the pre-tax or post-tax amount?',
          answer:
            'Most people tip on the pre-tax subtotal, but tipping on the post-tax total is also common and only adds a small amount. Either way is acceptable; this calculator tips on the bill amount you enter.',
        },
        {
          question: 'What does round up the total do?',
          answer:
            'It raises the final total to the next whole dollar and adds the difference to the tip. That makes the amount easy to pay in cash or split, while the server gets a slightly bigger tip.',
        },
      ]}
      related={['paycheck', 'bmi', 'imageCompressor']}
      appGui
    >
      <div className={CARD}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id="tip-bill"
            label="Bill amount"
            value={billInput}
            onChange={setBillInput}
            prefix="$"
            help="The total before tip."
          />
          <Field
            id="tip-people"
            label="Number of people"
            value={peopleInput}
            onChange={setPeopleInput}
            help="How many people are splitting the bill."
          />
          <div>
            <span className={LABEL}>Tip percentage</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {[15, 18, 20, 25].map((preset) => {
                const active = tipPercent === preset
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTipInput(String(preset))}
                    className={
                      'rounded px-4 py-2 font-bold border ' +
                      (active
                        ? 'bg-[#C8102E] text-white border-[#C8102E]'
                        : 'bg-white text-[#0F2A44] border-gray-300 hover:border-[#C8102E] dark:bg-[#122840] dark:text-slate-100 dark:border-[#24405E]')
                    }
                  >
                    {preset}%
                  </button>
                )
              })}
            </div>
          </div>
          <Field
            id="tip-percent"
            label="Custom tip percentage"
            value={tipInput}
            onChange={setTipInput}
            suffix="%"
            help="Or type any percentage you like."
          />
        </div>
        <label className="mt-5 flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={roundUp}
            onChange={(e) => setRoundUp(e.target.checked)}
            className="h-5 w-5 accent-[#C8102E]"
          />
          <span className="font-bold text-[#0F2A44] dark:text-slate-100">
            Round up the total to the next dollar
          </span>
        </label>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <ResultCard label="TIP AMOUNT" value={money.format(tip)} sub={tipPercent + '% of the bill'} />
        <ResultCard hero label="TOTAL" value={money.format(total)} sub="Bill plus tip" />
        <ResultCard
          label="PER PERSON"
          value={money.format(perPerson)}
          sub={
            people === 1
              ? 'One person pays the whole total'
              : 'Split between ' + people + ' people, including ' + money.format(tipPerPerson) + ' tip each'
          }
        />
      </div>
    </ToolShell>
  )
}

export function CompoundInterestCalculator() {
  const [startingInput, setStartingInput] = useState('5000')
  const [monthlyInput, setMonthlyInput] = useState('200')
  const [rateInput, setRateInput] = useState('7')
  const [yearsInput, setYearsInput] = useState('20')

  const starting = parseNumber(startingInput)
  const monthly = parseNumber(monthlyInput)
  const rate = parseNumber(rateInput)
  const years = Math.min(60, Math.max(0, Math.floor(parseNumber(yearsInput))))

  const result = useMemo(() => {
    const monthlyRate = rate / 100 / 12
    let balance = starting
    const rows: {
      year: number
      contributed: number
      interest: number
      balance: number
    }[] = []
    for (let year = 1; year <= years; year += 1) {
      for (let month = 0; month < 12; month += 1) {
        balance = balance * (1 + monthlyRate) + monthly
      }
      const contributed = starting + monthly * 12 * year
      rows.push({
        year,
        contributed,
        interest: balance - contributed,
        balance,
      })
    }
    const totalContributions = starting + monthly * 12 * years
    return {
      finalBalance: balance,
      totalContributions,
      interestEarned: balance - totalContributions,
      rows,
    }
  }, [starting, monthly, rate, years])

  return (
    <ToolShell
      slug="compound-interest-calculator"
      name="Compound Interest Calculator"
      seoDescription="Free compound interest calculator: see how your savings grow with a starting amount, monthly contributions, and monthly compounding over time."
      intro="See how your money can grow when interest earns interest. Enter a starting amount, a monthly contribution, an annual interest rate, and how many years you will save, and watch the balance build year by year."
      howTo={[
        'Enter the amount you are starting with.',
        'Enter how much you will add every month.',
        'Enter the annual interest rate you expect to earn, such as a savings account APY or an average investment return.',
        'Enter how many years you plan to save.',
        'The final balance, total contributions, interest earned, and a year-by-year table update instantly. Interest is compounded monthly and contributions are added at the end of each month.',
      ]}
      faqs={[
        {
          question: 'What is compound interest?',
          answer:
            'Compound interest is interest earned on both your original money and the interest it has already earned. Over long periods this snowball effect can make your balance grow much faster than simple interest, where interest is only paid on the original amount.',
        },
        {
          question: 'Why does starting early matter so much?',
          answer:
            'Because growth builds on itself, extra years at the end add far more than extra years at the start. Someone who starts saving at 25 can often end up ahead of someone who saves more per month but starts at 35, even with the same interest rate.',
        },
        {
          question: 'Is the interest rate guaranteed?',
          answer:
            'No. Savings account rates change over time, and investment returns go up and down year to year. This calculator assumes a steady rate so you can compare plans. Your actual balance will differ.',
        },
      ]}
      related={['paycheck', 'studentLoan', 'mortgage']}
      appGui
    >
      <div className={CARD}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id="compound-starting"
            label="Starting amount"
            value={startingInput}
            onChange={setStartingInput}
            prefix="$"
            help="Money you already have saved or invested."
          />
          <Field
            id="compound-monthly"
            label="Monthly contribution"
            value={monthlyInput}
            onChange={setMonthlyInput}
            prefix="$"
            help="Added at the end of each month."
          />
          <Field
            id="compound-rate"
            label="Annual interest rate"
            value={rateInput}
            onChange={setRateInput}
            suffix="%"
            help="Compounded monthly."
          />
          <Field
            id="compound-years"
            label="Years"
            value={yearsInput}
            onChange={setYearsInput}
            help="How long the money stays invested, up to 60 years."
          />
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <ResultCard
          hero
          label="FINAL BALANCE"
          value={money.format(result.finalBalance)}
          sub={'After ' + years + (years === 1 ? ' year' : ' years')}
        />
        <ResultCard
          label="TOTAL CONTRIBUTIONS"
          value={money.format(result.totalContributions)}
          sub="Starting amount plus monthly deposits"
        />
        <ResultCard
          label="INTEREST EARNED"
          value={money.format(result.interestEarned)}
          sub="Growth from compounding"
        />
      </div>

      {result.rows.length > 0 && (
        <section className="mt-8">
          <h2 className="text-2xl font-bold">Growth year by year</h2>
          <div className="mt-4 max-h-96 overflow-auto bg-white border rounded-lg shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-[#24405E]">
                  <th className="px-4 py-3 font-bold">Year</th>
                  <th className="px-4 py-3 font-bold">You put in</th>
                  <th className="px-4 py-3 font-bold">Interest earned</th>
                  <th className="px-4 py-3 font-bold">Balance</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr
                    key={row.year}
                    className="border-b border-gray-100 dark:border-[#24405E] last:border-0"
                  >
                    <td className="px-4 py-2 font-bold">{row.year}</td>
                    <td className="px-4 py-2">{money.format(row.contributed)}</td>
                    <td className="px-4 py-2">{money.format(row.interest)}</td>
                    <td className="px-4 py-2">{money.format(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </ToolShell>
  )
}

export function CarLoanCalculator() {
  const [priceInput, setPriceInput] = useState('30000')
  const [downInput, setDownInput] = useState('5000')
  const [tradeInput, setTradeInput] = useState('0')
  const [taxInput, setTaxInput] = useState('7')
  const [aprInput, setAprInput] = useState('7.5')
  const [term, setTerm] = useState('60')

  const price = parseNumber(priceInput)
  const down = parseNumber(downInput)
  const trade = parseNumber(tradeInput)
  const taxRate = parseNumber(taxInput)
  const apr = parseNumber(aprInput)
  const months = Number(term) || 60

  const taxable = Math.max(0, price - trade)
  const salesTax = (taxable * taxRate) / 100
  const financed = Math.max(0, price + salesTax - down - trade)
  const monthlyRate = apr / 100 / 12
  const monthlyPayment =
    financed <= 0
      ? 0
      : monthlyRate > 0
        ? (financed * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months))
        : financed / months
  const totalInterest = Math.max(0, monthlyPayment * months - financed)
  const totalCost = price + salesTax + totalInterest

  return (
    <ToolShell
      slug="car-loan-calculator"
      name="Car Loan Calculator"
      seoDescription="Free car loan calculator: estimate your monthly payment, amount financed, total interest, and total cost with down payment, trade-in, and sales tax."
      intro="Estimate your monthly car payment before you visit the dealership. Enter the car price, your down payment and trade-in, sales tax, APR, and loan term to see how much you will finance and what the car will really cost."
      howTo={[
        'Enter the price of the car.',
        'Enter your down payment and the value of your trade-in, if you have one.',
        'Enter your state sales tax rate. Tax is calculated on the price minus your trade-in, which is how many states do it.',
        'Enter the APR you expect and pick a loan term in months.',
        'Your amount financed, monthly payment, total interest, and total cost update instantly.',
      ]}
      faqs={[
        {
          question: 'How does the loan term affect my payment?',
          answer:
            'A longer term lowers your monthly payment but means you pay interest for more months, so the total interest and total cost go up. A shorter term costs more each month but usually saves you a lot of interest overall.',
        },
        {
          question: 'Does a trade-in reduce the sales tax?',
          answer:
            'In many states, yes: you only pay sales tax on the price minus your trade-in value. A few states tax the full price. This calculator subtracts the trade-in before tax, so check your state rules for an exact figure.',
        },
        {
          question: 'What is not included in this estimate?',
          answer:
            'Registration, title and dealer fees, insurance, fuel, and maintenance are not included. Dealers may also add fees to the amount financed, which raises your payment. Ask for an itemized out-the-door price before you sign.',
        },
      ]}
      related={['mortgage', 'paycheck', 'compound']}
      appGui
    >
      <div className={CARD}>
        <div className="grid gap-5 md:grid-cols-2">
          <Field
            id="car-price"
            label="Car price"
            value={priceInput}
            onChange={setPriceInput}
            prefix="$"
            help="The agreed price before tax and fees."
          />
          <Field
            id="car-down"
            label="Down payment"
            value={downInput}
            onChange={setDownInput}
            prefix="$"
            help="Cash you pay up front."
          />
          <Field
            id="car-trade"
            label="Trade-in value"
            value={tradeInput}
            onChange={setTradeInput}
            prefix="$"
            help="What the dealer gives you for your current car."
          />
          <Field
            id="car-tax"
            label="Sales tax"
            value={taxInput}
            onChange={setTaxInput}
            suffix="%"
            help="Your state and local sales tax rate."
          />
          <Field
            id="car-apr"
            label="APR"
            value={aprInput}
            onChange={setAprInput}
            suffix="%"
            help="The annual interest rate on the loan."
          />
          <div>
            <label htmlFor="car-term" className={LABEL}>
              Loan term
            </label>
            <select
              id="car-term"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className={SELECT}
            >
              <option value="36">36 months (3 years)</option>
              <option value="48">48 months (4 years)</option>
              <option value="60">60 months (5 years)</option>
              <option value="72">72 months (6 years)</option>
              <option value="84">84 months (7 years)</option>
            </select>
            <p className={HELP}>Longer terms mean lower payments but more interest.</p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <ResultCard
          hero
          label="MONTHLY PAYMENT"
          value={money.format(monthlyPayment)}
          sub={'For ' + months + ' months at ' + apr + '% APR'}
        />
        <ResultCard
          label="AMOUNT FINANCED"
          value={money.format(financed)}
          sub={'Includes ' + money.format(salesTax) + ' in sales tax'}
        />
        <ResultCard
          label="TOTAL INTEREST"
          value={money.format(totalInterest)}
          sub="Interest paid over the life of the loan"
        />
        <ResultCard
          label="TOTAL COST"
          value={money.format(totalCost)}
          sub="Car price plus sales tax plus interest"
        />
      </div>
    </ToolShell>
  )
}

export function BmiCalculator() {
  const [unit, setUnit] = useState<'imperial' | 'metric'>('imperial')
  const [feetInput, setFeetInput] = useState('5')
  const [inchesInput, setInchesInput] = useState('9')
  const [poundsInput, setPoundsInput] = useState('160')
  const [cmInput, setCmInput] = useState('175')
  const [kgInput, setKgInput] = useState('72')

  const totalInches = parseNumber(feetInput) * 12 + parseNumber(inchesInput)
  const pounds = parseNumber(poundsInput)
  const meters = parseNumber(cmInput) / 100
  const kg = parseNumber(kgInput)

  const bmi =
    unit === 'imperial'
      ? totalInches > 0
        ? (703 * pounds) / (totalInches * totalInches)
        : 0
      : meters > 0
        ? kg / (meters * meters)
        : 0

  const category =
    bmi <= 0
      ? ''
      : bmi < 18.5
        ? 'Underweight'
        : bmi < 25
          ? 'Healthy weight'
          : bmi < 30
            ? 'Overweight'
            : 'Obese'

  const healthyRange =
    unit === 'imperial'
      ? totalInches > 0
        ? Math.round((18.5 * totalInches * totalInches) / 703) +
          ' to ' +
          Math.round((24.9 * totalInches * totalInches) / 703) +
          ' lb'
        : ''
      : meters > 0
        ? (18.5 * meters * meters).toFixed(1) +
          ' to ' +
          (24.9 * meters * meters).toFixed(1) +
          ' kg'
        : ''

  const unitButton = (value: 'imperial' | 'metric', label: string) => (
    <button
      type="button"
      aria-pressed={unit === value}
      onClick={() => setUnit(value)}
      className={
        'rounded px-4 py-2 font-bold border ' +
        (unit === value
          ? 'bg-[#C8102E] text-white border-[#C8102E]'
          : 'bg-white text-[#0F2A44] border-gray-300 hover:border-[#C8102E] dark:bg-[#122840] dark:text-slate-100 dark:border-[#24405E]')
      }
    >
      {label}
    </button>
  )

  return (
    <ToolShell
      slug="bmi-calculator"
      name="BMI Calculator"
      seoDescription="Free BMI calculator: enter your height and weight in imperial or metric units to see your body mass index, category, and healthy weight range."
      intro="Check your body mass index (BMI) in seconds. Enter your height and weight in feet and pounds or in centimeters and kilograms, and see your BMI, which category it falls in, and the healthy weight range for your height."
      howTo={[
        'Choose imperial (feet, inches, and pounds) or metric (centimeters and kilograms).',
        'Enter your height.',
        'Enter your weight.',
        'Your BMI, category, and the healthy weight range for your height update instantly.',
      ]}
      faqs={[
        {
          question: 'What is BMI?',
          answer:
            'Body mass index is a simple number calculated from your height and weight. It is widely used as a first screening tool: below 18.5 is underweight, 18.5 to 24.9 is the healthy range, 25 to 29.9 is overweight, and 30 or above is obese.',
        },
        {
          question: 'Is BMI accurate for everyone?',
          answer:
            'Not always. BMI does not tell muscle from fat, so athletes can score high while being very fit, and it can understate risk for older adults who have lost muscle. It also does not show where weight is carried. Treat it as a rough guide, not a diagnosis.',
        },
        {
          question: 'What should I do with my result?',
          answer:
            'If your BMI falls outside the healthy range, or you have concerns about your weight or health, talk to your doctor. They can look at the full picture, including blood pressure, blood tests, and your medical history.',
        },
      ]}
      related={['tip', 'paycheck', 'imageCompressor']}
      appGui
      disclaimer="General information only, not medical advice. Talk to your doctor about your health."
    >
      <div className={CARD}>
        <span className={LABEL}>Units</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {unitButton('imperial', 'Imperial (ft, lb)')}
          {unitButton('metric', 'Metric (cm, kg)')}
        </div>
        {unit === 'imperial' ? (
          <div className="mt-5 grid gap-5 md:grid-cols-3">
            <Field
              id="bmi-feet"
              label="Height (feet)"
              value={feetInput}
              onChange={setFeetInput}
              suffix="ft"
            />
            <Field
              id="bmi-inches"
              label="Height (inches)"
              value={inchesInput}
              onChange={setInchesInput}
              suffix="in"
              help="The inches part of your height, 0 to 11."
            />
            <Field
              id="bmi-pounds"
              label="Weight"
              value={poundsInput}
              onChange={setPoundsInput}
              suffix="lb"
            />
          </div>
        ) : (
          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <Field
              id="bmi-cm"
              label="Height"
              value={cmInput}
              onChange={setCmInput}
              suffix="cm"
            />
            <Field
              id="bmi-kg"
              label="Weight"
              value={kgInput}
              onChange={setKgInput}
              suffix="kg"
            />
          </div>
        )}
      </div>

      {bmi > 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <ResultCard
            hero
            label="YOUR BMI"
            value={bmi.toFixed(1)}
            sub={'Category: ' + category}
          />
          <ResultCard
            label="HEALTHY WEIGHT RANGE"
            value={healthyRange}
            sub="For your height, based on a BMI of 18.5 to 24.9"
          />
        </div>
      ) : (
        <p className="mt-6 text-[#6B7280]">
          Enter your height and weight to see your BMI.
        </p>
      )}

      <div className={'mt-4 ' + CARD}>
        <h2 className="text-xl font-bold">BMI categories</h2>
        <div className="mt-3">
          <BreakdownRow label="Underweight" value="Below 18.5" bold={category === 'Underweight'} />
          <BreakdownRow label="Healthy weight" value="18.5 to 24.9" bold={category === 'Healthy weight'} />
          <BreakdownRow label="Overweight" value="25 to 29.9" bold={category === 'Overweight'} />
          <BreakdownRow label="Obese" value="30 or above" bold={category === 'Obese'} />
        </div>
      </div>
    </ToolShell>
  )
}
