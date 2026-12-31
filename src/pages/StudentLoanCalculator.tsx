import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SITE_URL, SITE_NAME } from '../data/site'
import { useSeo } from '../App'
import { AppShell } from './appShell'

const PAGE_URL = SITE_URL + '/tools/student-loan-payoff-calculator'

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

function parseNumber(value: string): number {
  const n = Number(value.replace(/[^0-9.]/g, ''))
  return Number.isFinite(n) ? n : 0
}

interface PlanResult {
  months: number
  totalInterest: number
  totalPaid: number
  payoffDate: string
  yearly: { year: number; paid: number; interest: number; balance: number }[]
}

function simulate(balance: number, annualRate: number, monthlyPayment: number): PlanResult | null {
  const monthlyRate = annualRate / 100 / 12
  if (balance <= 0 || monthlyPayment <= 0) return null
  // A payment that does not cover one month of interest never pays the loan off.
  if (monthlyPayment <= balance * monthlyRate) return null
  let remaining = balance
  let totalInterest = 0
  let months = 0
  const yearly: PlanResult['yearly'] = []
  let yearPaid = 0
  let yearInterest = 0
  // Cap at 100 years so a bad input can never loop forever.
  while (remaining > 0 && months < 1200) {
    const interest = remaining * monthlyRate
    const payment = Math.min(monthlyPayment, remaining + interest)
    remaining = remaining + interest - payment
    totalInterest += interest
    yearPaid += payment
    yearInterest += interest
    months += 1
    if (months % 12 === 0 || remaining <= 0) {
      yearly.push({
        year: Math.ceil(months / 12),
        paid: yearPaid,
        interest: yearInterest,
        balance: Math.max(0, remaining),
      })
      yearPaid = 0
      yearInterest = 0
    }
  }
  if (remaining > 0) return null
  const payoff = new Date()
  payoff.setMonth(payoff.getMonth() + months)
  return {
    months,
    totalInterest,
    totalPaid: balance + totalInterest,
    payoffDate: payoff.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    yearly,
  }
}

function formatMonths(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  if (years === 0) return `${months} months`
  if (rest === 0) return years === 1 ? '1 year' : `${years} years`
  return `${years} ${years === 1 ? 'year' : 'years'} ${rest} ${rest === 1 ? 'month' : 'months'}`
}

export default function StudentLoanCalculator() {
  useSeo(
    'Student Loan Payoff Calculator',
    'Find out when your student loan will be paid off. Enter your balance, interest rate, and monthly payment to see your payoff date and total interest.',
    {
      canonical: PAGE_URL,
      ogUrl: PAGE_URL,
      ogType: 'website',
      breadcrumbs: [
        { name: 'Home', url: SITE_URL + '/' },
        { name: 'Student Loan Payoff Calculator', url: PAGE_URL },
      ],
    },
  )
  const [balanceInput, setBalanceInput] = useState('30000')
  const [rateInput, setRateInput] = useState('6.5')
  const [paymentInput, setPaymentInput] = useState('350')
  const [extraInput, setExtraInput] = useState('50')

  const balance = parseNumber(balanceInput)
  const rate = parseNumber(rateInput)
  const payment = parseNumber(paymentInput)
  const extra = parseNumber(extraInput)

  const basePlan = useMemo(
    () => (balance > 0 && payment > 0 ? simulate(balance, rate, payment) : null),
    [balance, rate, payment],
  )
  const extraPlan = useMemo(
    () =>
      extra > 0 && balance > 0 && payment > 0
        ? simulate(balance, rate, payment + extra)
        : null,
    [balance, rate, payment, extra],
  )

  const monthlyRate = rate / 100 / 12
  const firstMonthInterest = balance * monthlyRate
  const neverPaysOff = balance > 0 && payment > 0 && payment <= firstMonthInterest
  const minimumPayment = neverPaysOff
    ? Math.ceil(firstMonthInterest) + 1
    : 0

  const monthsSaved =
    basePlan && extraPlan ? basePlan.months - extraPlan.months : 0
  const interestSaved =
    basePlan && extraPlan ? basePlan.totalInterest - extraPlan.totalInterest : 0

  const result = extraPlan ?? basePlan

  return (
    <AppShell
      name="Student Loan Payoff Calculator"
      intro="See exactly when your student loan will be paid off, how much interest you will pay, and how much an extra monthly payment can save you. All math happens in your browser. Nothing you type is sent anywhere."
      howTo={[
        'Enter your loan balance, annual interest rate, and monthly payment.',
        'Add an extra monthly payment if you want to see how much sooner you could be debt-free.',
        'Your debt-free date, total interest, and year-by-year balance update instantly.',
      ]}
      howToExtra={
        <div className="mt-4 space-y-3 leading-relaxed text-white/85">
          <p>
            Each month, interest is added to your balance first, then your
            payment is applied. The part of your payment left after interest
            is what actually shrinks the loan. That is why a small extra
            payment helps so much: it all goes straight to the balance.
          </p>
          <p>
            The results assume a fixed interest rate and the same payment
            every month. Real loans can differ if your rate changes, you miss
            a payment, or your servicer charges fees. Use the numbers as a
            plan, and check your loan statement for the exact terms.
          </p>
          <p>
            Want payoff strategies to go with the numbers? Read our guide:{' '}
            <Link to="/money-finance/48" className="font-bold text-white underline">
              How to Pay Off Student Loans Faster
            </Link>
            .
          </p>
        </div>
      }
      related={[
        { name: 'Paycheck Calculator', path: '/tools/paycheck-calculator', description: 'Estimate your take-home pay after taxes, 401(k), and other deductions.' },
        { name: 'Compound Interest Calculator', path: '/tools/compound-interest-calculator', description: 'See how savings grow with monthly contributions and compound interest.' },
        { name: 'Mortgage Calculator', path: '/tools/mortgage-calculator', description: 'Estimate your monthly mortgage payment with taxes, insurance, HOA and PMI.' },
      ]}
      disclaimer={'This calculator is for planning only. It is not financial advice. | ' + SITE_NAME}
    >
      <div className="bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label htmlFor="loan-balance" className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">
              Loan balance
            </label>
            <div className="mt-1 flex items-center border rounded px-3 dark:border-[#24405E]">
              <span className="text-[#6B7280]">$</span>
              <input
                id="loan-balance"
                inputMode="decimal"
                value={balanceInput}
                onChange={(e) => setBalanceInput(e.target.value)}
                className="w-full bg-transparent px-2 py-2 outline-none"
                aria-describedby="loan-balance-help"
              />
            </div>
            <p id="loan-balance-help" className="text-xs text-[#6B7280] mt-1">How much you still owe.</p>
          </div>
          <div>
            <label htmlFor="interest-rate" className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">
              Annual interest rate (APR)
            </label>
            <div className="mt-1 flex items-center border rounded px-3 dark:border-[#24405E]">
              <input
                id="interest-rate"
                inputMode="decimal"
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className="w-full bg-transparent px-2 py-2 outline-none"
              />
              <span className="text-[#6B7280]">%</span>
            </div>
            <p className="text-xs text-[#6B7280] mt-1">Find it on your loan statement.</p>
          </div>
          <div>
            <label htmlFor="monthly-payment" className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">
              Monthly payment
            </label>
            <div className="mt-1 flex items-center border rounded px-3 dark:border-[#24405E]">
              <span className="text-[#6B7280]">$</span>
              <input
                id="monthly-payment"
                inputMode="decimal"
                value={paymentInput}
                onChange={(e) => setPaymentInput(e.target.value)}
                className="w-full bg-transparent px-2 py-2 outline-none"
              />
            </div>
            <p className="text-xs text-[#6B7280] mt-1">What you pay each month now.</p>
          </div>
          <div>
            <label htmlFor="extra-payment" className="block text-sm font-bold text-[#0F2A44] dark:text-slate-100">
              Extra monthly payment (optional)
            </label>
            <div className="mt-1 flex items-center border rounded px-3 dark:border-[#24405E]">
              <span className="text-[#6B7280]">$</span>
              <input
                id="extra-payment"
                inputMode="decimal"
                value={extraInput}
                onChange={(e) => setExtraInput(e.target.value)}
                className="w-full bg-transparent px-2 py-2 outline-none"
              />
            </div>
            <p className="text-xs text-[#6B7280] mt-1">Extra money toward the loan each month.</p>
          </div>
        </div>
      </div>

      {neverPaysOff && (
        <div className="mt-6 bg-red-50 border border-[#C8102E] rounded-lg p-6 dark:bg-[#2A1218] dark:border-[#C8102E]" role="alert">
          <p className="font-bold text-[#C8102E]">This loan will never be paid off at that payment.</p>
          <p className="mt-2 leading-relaxed">
            Your monthly payment of {money.format(payment)} does not cover the
            first month of interest, {money.format(firstMonthInterest)}, so your
            balance would grow instead of shrinking. You need to pay at least{' '}
            {money.format(minimumPayment)} per month to start paying the loan down.
          </p>
        </div>
      )}

      {result && !neverPaysOff && (
        <div className="mt-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="bg-[#0F2A44] text-white rounded-lg p-6 dark:bg-[#081524]">
              <p className="text-sm font-bold tracking-wide text-slate-300">DEBT-FREE DATE</p>
              <p className="font-serif text-3xl font-black mt-2">{result.payoffDate}</p>
              <p className="mt-1 text-slate-300">
                {formatMonths(result.months)} from now
                {extra > 0 && extraPlan ? ` with your extra ${money.format(extra)} a month` : ''}
              </p>
            </div>
            <div className="bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
              <p className="text-sm font-bold tracking-wide text-[#6B7280]">TOTAL INTEREST PAID</p>
              <p className="font-serif text-3xl font-black mt-2 text-[#0F2A44] dark:text-slate-100">{money.format(result.totalInterest)}</p>
              <p className="mt-1 text-[#6B7280]">Total amount paid: {money.format(result.totalPaid)}</p>
            </div>
          </div>

          {extra > 0 && extraPlan && basePlan && monthsSaved > 0 && (
            <div className="mt-4 bg-white border border-[#C8102E] rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#C8102E]">
              <p className="font-bold text-[#0F2A44] dark:text-slate-100">
                Your extra {money.format(extra)} a month saves you {formatMonths(monthsSaved)} and {money.format(interestSaved)} in interest.
              </p>
              <p className="mt-2 text-[#6B7280]">
                Without the extra payment you would be debt-free in {basePlan.payoffDate} and pay {money.format(basePlan.totalInterest)} in interest.
              </p>
            </div>
          )}

          {result.yearly.length > 0 && (
            <section className="mt-8">
              <h2 className="text-2xl font-bold">Your balance over time</h2>
              <p className="text-[#6B7280] mt-1">Balance left at the end of each year{extra > 0 && extraPlan ? ', with your extra payment included' : ''}.</p>
              <div className="mt-4 overflow-x-auto bg-white border rounded-lg shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-[#24405E]">
                      <th className="px-4 py-3 font-bold">Year</th>
                      <th className="px-4 py-3 font-bold">Paid that year</th>
                      <th className="px-4 py-3 font-bold">Interest that year</th>
                      <th className="px-4 py-3 font-bold">Balance left</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.yearly.map((row) => (
                      <tr key={row.year} className="border-b border-gray-100 dark:border-[#24405E] last:border-0">
                        <td className="px-4 py-2 font-bold">{row.year}</td>
                        <td className="px-4 py-2">{money.format(row.paid)}</td>
                        <td className="px-4 py-2">{money.format(row.interest)}</td>
                        <td className="px-4 py-2">{money.format(row.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}

    </AppShell>
  )
}
