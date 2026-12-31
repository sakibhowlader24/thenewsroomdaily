import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import qrcode from 'qrcode-generator'
import { SITE_URL } from '../data/site'
import { useSeo } from '../App'
import { AppIcon, toolMetaByName } from './toolIcons'

// Everyday tools for The Newsroom Daily. Every tool on this page runs
// entirely in the reader's browser: nothing typed, generated, or selected
// here is uploaded anywhere.

const CARD = 'bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]'
const INPUT =
  'w-full border rounded px-3 py-2 bg-white dark:bg-[#0F2A44] dark:border-[#24405E] focus:outline-none focus:border-[#C8102E]'
const LABEL = 'block font-bold text-sm mb-1'
const BTN_RED = 'inline-block bg-[#C8102E] text-white font-bold px-5 py-2 rounded hover:bg-[#A50D26] disabled:opacity-50'
const BTN_NAVY =
  'inline-block bg-[#0F2A44] text-white font-bold px-4 py-2 rounded hover:bg-[#1a3a5c] dark:bg-[#24405E] disabled:opacity-50'
const MUTED = 'text-sm text-[#6B7280] dark:text-slate-400'

interface ToolInfo {
  name: string
  slug: string
  blurb: string
}

const ALL_TOOLS: ToolInfo[] = [
  { name: 'Word Counter', slug: 'word-counter', blurb: 'Count words, characters, sentences, and reading time.' },
  { name: 'Age Calculator', slug: 'age-calculator', blurb: 'Find an exact age in years, months, and days.' },
  { name: 'Unit Converter', slug: 'unit-converter', blurb: 'Convert length, temperature, weight, and volume.' },
  { name: 'Password Generator', slug: 'password-generator', blurb: 'Create a strong random password in your browser.' },
  { name: 'QR Code Generator', slug: 'qr-code-generator', blurb: 'Turn a link or text into a downloadable QR code.' },
  { name: 'Image Resizer', slug: 'image-resizer', blurb: 'Resize a photo to exact pixels, right on your device.' },
  { name: 'HEIC to JPG Converter', slug: 'heic-to-jpg-converter', blurb: 'Convert iPhone HEIC photos to JPG files.' },
  { name: 'Image Compressor', slug: 'image-compressor', blurb: 'Shrink JPG, PNG, and WebP images to smaller files.' },
]

function seoOptions(slug: string, name: string) {
  const url = SITE_URL + '/tools/' + slug
  return {
    canonical: url,
    ogUrl: url,
    ogType: 'website',
    breadcrumbs: [
      { name: 'Home', url: SITE_URL + '/' },
      { name: 'Tools', url: SITE_URL + '/tools' },
      { name, url },
    ],
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read this image.'))
    img.src = url
  })
}

function newId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

interface ToolPageProps {
  name: string
  intro: string
  privacy: string
  howTo: string[]
  faqs: [string, string][]
  related: string[]
  children: ReactNode
}

function ToolPage({ name, intro, privacy, howTo, faqs, related, children }: ToolPageProps) {
  const relatedTools = related
    .map((slug) => ALL_TOOLS.find((t) => t.slug === slug))
    .filter((t): t is ToolInfo => t !== undefined)
  return (
    <div>
      <div className="flex items-center gap-4">
        {toolMetaByName(name) && <AppIcon tool={toolMetaByName(name)!} size={56} />}
        <div>
          <p className="text-xs font-bold tracking-wide text-[#C8102E]">FREE TOOL</p>
          <h1 className="text-3xl md:text-4xl font-black mt-1 leading-tight">{name}</h1>
        </div>
      </div>
      <p className="text-[#4B5563] dark:text-slate-300 mt-3 leading-relaxed">{intro}</p>

      {children}

      <p className={'mt-4 ' + MUTED}>
        <strong className="text-[#0F2A44] dark:text-slate-200">Your privacy:</strong> {privacy}
      </p>

      <section className={'mt-8 ' + CARD}>
        <h2 className="text-xl font-bold">How to use</h2>
        <ol className="mt-3 space-y-2 leading-relaxed list-decimal pl-5">
          {howTo.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>

      <section className={'mt-6 ' + CARD}>
        <h2 className="text-xl font-bold">Frequently asked questions</h2>
        <div className="mt-3 divide-y divide-gray-200 dark:divide-[#24405E]">
          {faqs.map(([question, answer]) => (
            <details key={question} className="py-3">
              <summary className="font-bold cursor-pointer hover:text-[#C8102E]">{question}</summary>
              <p className="mt-2 leading-relaxed text-[#4B5563] dark:text-slate-300">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-bold">Related tools</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {relatedTools.map((tool) => (
            <Link
              key={tool.slug}
              to={'/tools/' + tool.slug}
              className="block bg-white border rounded-lg p-5 shadow-sm hover:border-[#C8102E] dark:bg-[#122840] dark:border-[#24405E] dark:hover:border-[#C8102E]"
            >
              <span className="font-bold">{tool.name}</span>
              <span className="block mt-1 text-sm text-[#4B5563] dark:text-slate-300">{tool.blurb}</span>
              <span className="block mt-3 text-sm font-bold text-[#C8102E]">Use the tool &rarr;</span>
            </Link>
          ))}
        </div>
        <p className="mt-6">
          <Link to="/tools" className="text-[#C8102E] underline">
            &larr; All free tools
          </Link>
        </p>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// 1. Word Counter
// ---------------------------------------------------------------------------

function formatDuration(totalMinutes: number): string {
  const totalSeconds = Math.round(totalMinutes * 60)
  if (totalSeconds < 60) return totalSeconds + (totalSeconds === 1 ? ' second' : ' seconds')
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const parts: string[] = []
  if (hours > 0) parts.push(hours + (hours === 1 ? ' hour' : ' hours'))
  if (minutes > 0) parts.push(minutes + (minutes === 1 ? ' minute' : ' minutes'))
  if (seconds > 0 && hours === 0) parts.push(seconds + (seconds === 1 ? ' second' : ' seconds'))
  return parts.join(' ')
}

export function WordCounter() {
  useSeo(
    'Word Counter',
    'Free online word counter: count words, characters, sentences, and paragraphs, and estimate reading and speaking time. Works in your browser, nothing is uploaded.',
    seoOptions('word-counter', 'Word Counter'),
  )
  const [text, setText] = useState('')

  const stats = useMemo(() => {
    const trimmed = text.trim()
    const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length
    const characters = text.length
    const charactersNoSpaces = text.replace(/\s/g, '').length
    const sentenceEnds = trimmed.match(/[.!?]+(?=\s|$)/g)
    const sentences = words === 0 ? 0 : Math.max(1, sentenceEnds ? sentenceEnds.length : 0)
    const paragraphs = trimmed === '' ? 0 : trimmed.split(/\n\s*\n/).filter((p) => p.trim() !== '').length
    return {
      words,
      characters,
      charactersNoSpaces,
      sentences,
      paragraphs,
      readingTime: formatDuration(words / 200),
      speakingTime: formatDuration(words / 130),
    }
  }, [text])

  const statCards: [string, string][] = [
    ['Words', stats.words.toLocaleString('en-US')],
    ['Characters', stats.characters.toLocaleString('en-US')],
    ['Characters (no spaces)', stats.charactersNoSpaces.toLocaleString('en-US')],
    ['Sentences', stats.sentences.toLocaleString('en-US')],
    ['Paragraphs', stats.paragraphs.toLocaleString('en-US')],
    ['Reading time', stats.words === 0 ? '0 seconds' : stats.readingTime],
    ['Speaking time', stats.words === 0 ? '0 seconds' : stats.speakingTime],
  ]

  return (
    <ToolPage
      name="Word Counter"
      intro="Paste or type your text and get an instant count of words, characters, sentences, and paragraphs, plus how long it takes to read or say out loud. Handy for essays, articles, speeches, and social media posts with character limits."
      privacy="your text never leaves your device. The counting happens in your browser as you type, and nothing is uploaded or saved."
      howTo={[
        'Paste or type your text into the box below.',
        'Read the counts, which update instantly as you type.',
        'Use the reading time (200 words per minute) for articles and the speaking time (130 words per minute) for speeches and presentations.',
        'Press Clear when you want to start over with new text.',
      ]}
      faqs={[
        [
          'How are words counted?',
          'Words are separated by spaces and line breaks, the same way most word processors count. Hyphenated words count as one word, and numbers count as words too.',
        ],
        [
          'What reading speed is used for the time estimates?',
          'Reading time assumes an average adult reading speed of 200 words per minute. Speaking time assumes 130 words per minute, a comfortable pace for a speech or presentation. Your own pace may be a little faster or slower.',
        ],
        [
          'Is there a limit on how much text I can paste?',
          'No practical limit. The tool runs on your own device, so even a full book chapter counts instantly. Very long documents may slow down older phones slightly.',
        ],
      ]}
      related={['age-calculator', 'unit-converter', 'password-generator', 'qr-code-generator']}
    >
      <section className={'mt-6 ' + CARD}>
        <label htmlFor="word-counter-text" className={LABEL}>
          Your text
        </label>
        <textarea
          id="word-counter-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder="Paste or type your text here..."
          className={INPUT + ' leading-relaxed'}
        />
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className={MUTED}>Counts update as you type.</p>
          <button type="button" onClick={() => setText('')} disabled={text === ''} className={BTN_NAVY}>
            Clear
          </button>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {statCards.map(([label, value]) => (
            <div key={label} className="rounded-lg bg-gray-50 dark:bg-[#0F2A44] p-4 text-center">
              <p className="text-2xl font-black text-[#0F2A44] dark:text-white">{value}</p>
              <p className={'mt-1 ' + MUTED}>{label}</p>
            </div>
          ))}
        </div>
      </section>
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 2. Age Calculator
// ---------------------------------------------------------------------------

function parseDateInput(value: string): Date | null {
  const parts = value.split('-').map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null
  const [year, month, day] = parts
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  return date
}

function todayInputValue(): string {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, '0')
  return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate())
}

function formatDateLong(date: Date): string {
  return date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
}

type AgeResult =
  | { error: string }
  | {
      error: null
      years: number
      months: number
      days: number
      totalDays: number
      totalWeeks: number
      nextBirthday: Date
      daysUntilBirthday: number
      turningAge: number
      bornWeekday: string
    }

export function AgeCalculator() {
  useSeo(
    'Age Calculator',
    'Free age calculator: enter a date of birth to find the exact age in years, months, and days, total days lived, the next birthday, and the day of the week born.',
    seoOptions('age-calculator', 'Age Calculator'),
  )
  const [dob, setDob] = useState('')
  const [asOf, setAsOf] = useState(todayInputValue)

  const result = useMemo<AgeResult | null>(() => {
    const birth = parseDateInput(dob)
    const on = parseDateInput(asOf)
    if (!birth || !on) return null
    if (birth.getTime() > on.getTime()) return { error: 'The date of birth is after the "as of" date. Please check both dates.' }

    let years = on.getFullYear() - birth.getFullYear()
    let months = on.getMonth() - birth.getMonth()
    let days = on.getDate() - birth.getDate()
    if (days < 0) {
      months -= 1
      const daysInPrevMonth = new Date(on.getFullYear(), on.getMonth(), 0).getDate()
      days += daysInPrevMonth
    }
    if (months < 0) {
      years -= 1
      months += 12
    }

    const totalDays = Math.round((on.getTime() - birth.getTime()) / 86400000)

    let nextBirthday = new Date(on.getFullYear(), birth.getMonth(), birth.getDate())
    if (nextBirthday.getTime() < on.getTime()) {
      nextBirthday = new Date(on.getFullYear() + 1, birth.getMonth(), birth.getDate())
    }
    const daysUntilBirthday = Math.round((nextBirthday.getTime() - on.getTime()) / 86400000)
    const turningAge = nextBirthday.getFullYear() - birth.getFullYear()

    return {
      error: null,
      years,
      months,
      days,
      totalDays,
      totalWeeks: Math.floor(totalDays / 7),
      nextBirthday,
      daysUntilBirthday,
      turningAge,
      bornWeekday: birth.toLocaleDateString('en-US', { weekday: 'long' }),
    }
  }, [dob, asOf])

  return (
    <ToolPage
      name="Age Calculator"
      intro="Enter a date of birth to find the exact age in years, months, and days, the total number of days lived, when the next birthday falls, and which day of the week the person was born on."
      privacy="the dates you enter stay in your browser. Nothing is uploaded, saved, or shared."
      howTo={[
        'Pick the date of birth.',
        'Leave the "as of" date as today, or change it to see the age on a past or future date, such as a school cutoff or an event date.',
        'Read the exact age, total days lived, and next birthday below.',
      ]}
      faqs={[
        [
          'How is the exact age calculated?',
          'The calculator counts full years first, then full months, then the remaining days, the same way people normally state an age. Leap years are handled automatically.',
        ],
        [
          'What if someone was born on February 29?',
          'In years without a February 29, the next birthday is shown on March 1, which is how the calendar rolls over. Some families celebrate on February 28 instead, but legally it varies by state.',
        ],
        [
          'Can I calculate an age on a future date?',
          'Yes. Change the "as of" date to any future date, for example to check how old a child will be when school starts or when someone reaches retirement age.',
        ],
      ]}
      related={['word-counter', 'unit-converter', 'password-generator', 'qr-code-generator']}
    >
      <section className={'mt-6 ' + CARD}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="age-dob" className={LABEL}>
              Date of birth
            </label>
            <input id="age-dob" type="date" value={dob} max={asOf} onChange={(e) => setDob(e.target.value)} className={INPUT} />
          </div>
          <div>
            <label htmlFor="age-asof" className={LABEL}>
              Age as of
            </label>
            <input id="age-asof" type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className={INPUT} />
          </div>
        </div>

        {result === null && <p className={'mt-5 ' + MUTED}>Choose a date of birth to see the age.</p>}
        {result !== null && result.error !== null && (
          <p className="mt-5 font-bold text-[#C8102E]">{result.error}</p>
        )}
        {result !== null && result.error === null && (
          <div className="mt-6">
            <p className="text-center text-lg">
              Age: <strong className="text-[#C8102E]">{result.years} years</strong>, {result.months} months, and {result.days} days
            </p>
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-lg bg-gray-50 dark:bg-[#0F2A44] p-4 text-center">
                <p className="text-2xl font-black text-[#0F2A44] dark:text-white">{result.totalDays.toLocaleString('en-US')}</p>
                <p className={'mt-1 ' + MUTED}>Total days lived</p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-[#0F2A44] p-4 text-center">
                <p className="text-2xl font-black text-[#0F2A44] dark:text-white">{result.totalWeeks.toLocaleString('en-US')}</p>
                <p className={'mt-1 ' + MUTED}>Total weeks</p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-[#0F2A44] p-4 text-center">
                <p className="text-2xl font-black text-[#0F2A44] dark:text-white">{result.bornWeekday}</p>
                <p className={'mt-1 ' + MUTED}>Day of week born</p>
              </div>
              <div className="rounded-lg bg-gray-50 dark:bg-[#0F2A44] p-4 text-center">
                <p className="text-2xl font-black text-[#0F2A44] dark:text-white">
                  {result.daysUntilBirthday === 0 ? 'Today' : result.daysUntilBirthday.toLocaleString('en-US')}
                </p>
                <p className={'mt-1 ' + MUTED}>{result.daysUntilBirthday === 0 ? 'Happy birthday' : 'Days until next birthday'}</p>
              </div>
            </div>
            <p className="mt-5 text-center leading-relaxed">
              {result.daysUntilBirthday === 0 ? (
                <>
                  The next birthday is <strong>today</strong>, turning {result.turningAge}.
                </>
              ) : (
                <>
                  Next birthday: <strong>{formatDateLong(result.nextBirthday)}</strong>, turning {result.turningAge}.
                </>
              )}
            </p>
          </div>
        )}
      </section>
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 3. Unit Converter
// ---------------------------------------------------------------------------

interface UnitDef {
  id: string
  label: string
  symbol: string
  toBase: number
}

type CategoryId = 'length' | 'temperature' | 'weight' | 'volume'

const CATEGORIES: { id: CategoryId; label: string; units: UnitDef[] }[] = [
  {
    id: 'length',
    label: 'Length',
    units: [
      { id: 'inch', label: 'Inches', symbol: 'in', toBase: 0.0254 },
      { id: 'foot', label: 'Feet', symbol: 'ft', toBase: 0.3048 },
      { id: 'yard', label: 'Yards', symbol: 'yd', toBase: 0.9144 },
      { id: 'mile', label: 'Miles', symbol: 'mi', toBase: 1609.344 },
      { id: 'centimeter', label: 'Centimeters', symbol: 'cm', toBase: 0.01 },
      { id: 'meter', label: 'Meters', symbol: 'm', toBase: 1 },
      { id: 'kilometer', label: 'Kilometers', symbol: 'km', toBase: 1000 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    units: [
      { id: 'fahrenheit', label: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'celsius', label: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'kelvin', label: 'Kelvin', symbol: 'K', toBase: 1 },
    ],
  },
  {
    id: 'weight',
    label: 'Weight',
    units: [
      { id: 'ounce', label: 'Ounces', symbol: 'oz', toBase: 28.349523125 },
      { id: 'pound', label: 'Pounds', symbol: 'lb', toBase: 453.59237 },
      { id: 'gram', label: 'Grams', symbol: 'g', toBase: 1 },
      { id: 'kilogram', label: 'Kilograms', symbol: 'kg', toBase: 1000 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    units: [
      { id: 'fluid-ounce', label: 'Fluid ounces', symbol: 'fl oz', toBase: 29.5735295625 },
      { id: 'cup', label: 'Cups', symbol: 'cup', toBase: 236.5882365 },
      { id: 'pint', label: 'Pints', symbol: 'pt', toBase: 473.176473 },
      { id: 'quart', label: 'Quarts', symbol: 'qt', toBase: 946.352946 },
      { id: 'gallon', label: 'Gallons', symbol: 'gal', toBase: 3785.411784 },
      { id: 'milliliter', label: 'Milliliters', symbol: 'mL', toBase: 1 },
      { id: 'liter', label: 'Liters', symbol: 'L', toBase: 1000 },
    ],
  },
]

const DEFAULT_PAIRS: Record<CategoryId, [string, string, string]> = {
  length: ['mile', 'kilometer', '1'],
  temperature: ['fahrenheit', 'celsius', '72'],
  weight: ['pound', 'kilogram', '1'],
  volume: ['gallon', 'liter', '1'],
}

const COMMON_CONVERSIONS: Record<CategoryId, [number, string, string][]> = {
  length: [
    [1, 'inch', 'centimeter'],
    [1, 'foot', 'meter'],
    [1, 'yard', 'meter'],
    [1, 'mile', 'kilometer'],
    [1, 'kilometer', 'mile'],
    [100, 'meter', 'foot'],
    [5, 'kilometer', 'mile'],
    [10, 'mile', 'kilometer'],
  ],
  temperature: [
    [32, 'fahrenheit', 'celsius'],
    [68, 'fahrenheit', 'celsius'],
    [98.6, 'fahrenheit', 'celsius'],
    [212, 'fahrenheit', 'celsius'],
    [0, 'celsius', 'fahrenheit'],
    [20, 'celsius', 'fahrenheit'],
    [37, 'celsius', 'fahrenheit'],
    [100, 'celsius', 'fahrenheit'],
  ],
  weight: [
    [1, 'ounce', 'gram'],
    [1, 'pound', 'kilogram'],
    [1, 'kilogram', 'pound'],
    [16, 'ounce', 'pound'],
    [100, 'gram', 'ounce'],
    [5, 'pound', 'kilogram'],
    [10, 'kilogram', 'pound'],
    [150, 'pound', 'kilogram'],
  ],
  volume: [
    [1, 'fluid-ounce', 'milliliter'],
    [1, 'cup', 'milliliter'],
    [1, 'pint', 'milliliter'],
    [1, 'quart', 'liter'],
    [1, 'gallon', 'liter'],
    [1, 'liter', 'fluid-ounce'],
    [500, 'milliliter', 'cup'],
    [2, 'liter', 'gallon'],
  ],
}

function toCelsius(value: number, unitId: string): number {
  if (unitId === 'fahrenheit') return ((value - 32) * 5) / 9
  if (unitId === 'kelvin') return value - 273.15
  return value
}

function fromCelsius(value: number, unitId: string): number {
  if (unitId === 'fahrenheit') return (value * 9) / 5 + 32
  if (unitId === 'kelvin') return value + 273.15
  return value
}

function convertValue(category: CategoryId, value: number, from: UnitDef, to: UnitDef): number {
  if (category === 'temperature') return fromCelsius(toCelsius(value, from.id), to.id)
  return (value * from.toBase) / to.toBase
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '-'
  if (value === 0) return '0'
  const abs = Math.abs(value)
  if (abs < 0.0001 || abs >= 1e12) return value.toExponential(4).replace(/\.?0+e/, 'e')
  return value.toLocaleString('en-US', { maximumFractionDigits: 6 })
}

export function UnitConverter() {
  useSeo(
    'Unit Converter',
    'Free unit converter for length, temperature, weight, and volume. Convert miles to kilometers, Fahrenheit to Celsius, pounds to kilograms, gallons to liters, and more.',
    seoOptions('unit-converter', 'Unit Converter'),
  )
  const [category, setCategory] = useState<CategoryId>('length')
  const [fromId, setFromId] = useState(DEFAULT_PAIRS.length[0])
  const [toId, setToId] = useState(DEFAULT_PAIRS.length[1])
  const [value, setValue] = useState(DEFAULT_PAIRS.length[2])

  const units = CATEGORIES.find((c) => c.id === category)?.units ?? CATEGORIES[0].units
  const fromUnit = units.find((u) => u.id === fromId) ?? units[0]
  const toUnit = units.find((u) => u.id === toId) ?? units[1]
  const numericValue = Number(value)
  const hasValue = value.trim() !== '' && Number.isFinite(numericValue)
  const result = hasValue ? convertValue(category, numericValue, fromUnit, toUnit) : null
  const oneUnit = convertValue(category, 1, fromUnit, toUnit)

  const pickCategory = (id: CategoryId) => {
    setCategory(id)
    setFromId(DEFAULT_PAIRS[id][0])
    setToId(DEFAULT_PAIRS[id][1])
    setValue(DEFAULT_PAIRS[id][2])
  }

  const swap = () => {
    setFromId(toId)
    setToId(fromId)
    if (result !== null) setValue(String(Math.round(result * 1e6) / 1e6))
  }

  const unitOptions = units.map((u) => (
    <option key={u.id} value={u.id}>
      {u.label} ({u.symbol})
    </option>
  ))

  return (
    <ToolPage
      name="Unit Converter"
      intro="Convert between US and metric units for length, temperature, weight, and volume. Miles to kilometers, Fahrenheit to Celsius, pounds to kilograms, gallons to liters: pick a category, type a value, and the answer updates instantly."
      privacy="every conversion is calculated in your browser. Nothing you type is uploaded or saved."
      howTo={[
        'Choose a category: length, temperature, weight, or volume.',
        'Type the value you want to convert and pick the units on each side.',
        'Use the swap button to reverse the conversion.',
        'Check the common conversions table below for quick reference values.',
      ]}
      faqs={[
        [
          'Are these US or imperial units?',
          'US customary units. A US gallon is about 3.785 liters, which is smaller than the imperial gallon used in the UK (about 4.546 liters). US fluid ounces, pints, and quarts are used here too.',
        ],
        [
          'How many kilometers are in a mile?',
          'One mile is exactly 1.609344 kilometers, so 5 miles is about 8.05 kilometers and a 10K race is about 6.21 miles.',
        ],
        [
          'Why does the temperature conversion look different?',
          'Temperature scales have different zero points, so converting is not a simple multiplication. The converter uses the standard formulas, for example Celsius = (Fahrenheit - 32) x 5/9.',
        ],
      ]}
      related={['word-counter', 'age-calculator', 'password-generator', 'image-resizer']}
    >
      <section className={'mt-6 ' + CARD}>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Conversion category">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={category === c.id}
              onClick={() => pickCategory(c.id)}
              className={
                'border rounded-full px-4 py-1.5 text-sm font-bold ' +
                (category === c.id
                  ? 'bg-[#C8102E] text-white border-[#C8102E]'
                  : 'border-gray-300 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-[#24405E]')
              }
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
          <div>
            <label htmlFor="unit-value" className={LABEL}>
              Value
            </label>
            <input
              id="unit-value"
              type="number"
              inputMode="decimal"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className={INPUT}
            />
            <label htmlFor="unit-from" className={LABEL + ' mt-3'}>
              From
            </label>
            <select id="unit-from" value={fromId} onChange={(e) => setFromId(e.target.value)} className={INPUT}>
              {unitOptions}
            </select>
          </div>
          <button type="button" onClick={swap} aria-label="Swap units" className={BTN_NAVY + ' justify-self-center px-3'}>
            &#8646;
          </button>
          <div>
            <span className={LABEL}>Result</span>
            <p className="rounded border border-gray-200 dark:border-[#24405E] bg-gray-50 dark:bg-[#0F2A44] px-3 py-2 text-lg font-black text-[#0F2A44] dark:text-white break-all">
              {result === null ? '-' : formatNumber(result) + ' ' + toUnit.symbol}
            </p>
            <label htmlFor="unit-to" className={LABEL + ' mt-3'}>
              To
            </label>
            <select id="unit-to" value={toId} onChange={(e) => setToId(e.target.value)} className={INPUT}>
              {unitOptions}
            </select>
          </div>
        </div>

        {hasValue && result !== null && (
          <p className="mt-4 text-center leading-relaxed">
            {formatNumber(numericValue)} {fromUnit.label.toLowerCase()} ={' '}
            <strong className="text-[#C8102E]">
              {formatNumber(result)} {toUnit.label.toLowerCase()}
            </strong>
            {category !== 'temperature' && (
              <span className={MUTED}>
                {' '}
                (1 {fromUnit.symbol} = {formatNumber(oneUnit)} {toUnit.symbol})
              </span>
            )}
          </p>
        )}

        <h2 className="mt-7 text-lg font-bold">Common {CATEGORIES.find((c) => c.id === category)?.label.toLowerCase()} conversions</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <tbody>
              {COMMON_CONVERSIONS[category].map(([amount, from, to]) => {
                const fromU = units.find((u) => u.id === from)
                const toU = units.find((u) => u.id === to)
                if (!fromU || !toU) return null
                return (
                  <tr key={amount + from + to} className="border-b border-gray-200 dark:border-[#24405E]">
                    <td className="py-2 pr-3">
                      {formatNumber(amount)} {fromU.label.toLowerCase()}
                    </td>
                    <td className="py-2 font-bold">
                      {formatNumber(convertValue(category, amount, fromU, toU))} {toU.label.toLowerCase()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 4. Password Generator
// ---------------------------------------------------------------------------

const PASSWORD_SETS = [
  { id: 'lowercase', label: 'Lowercase (a-z)', chars: 'abcdefghijklmnopqrstuvwxyz' },
  { id: 'uppercase', label: 'Uppercase (A-Z)', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { id: 'numbers', label: 'Numbers (0-9)', chars: '0123456789' },
  { id: 'symbols', label: 'Symbols (!@#$...)', chars: '!@#$%^&*()-_=+[]{};:,.<>?' },
] as const

type PasswordSetId = (typeof PASSWORD_SETS)[number]['id']

// Unbiased random index in [0, max) using rejection sampling, so no
// character is more likely than another.
function randomIndex(max: number): number {
  const limit = Math.floor(0x100000000 / max) * max
  const buffer = new Uint32Array(1)
  let value = 0
  do {
    crypto.getRandomValues(buffer)
    value = buffer[0]
  } while (value >= limit)
  return value % max
}

function generatePassword(length: number, sets: string[]): string {
  const pool = sets.join('')
  const chars: string[] = sets.map((set) => set[randomIndex(set.length)])
  while (chars.length < length) {
    chars.push(pool[randomIndex(pool.length)])
  }
  // Fisher-Yates shuffle so the guaranteed characters are not up front.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1)
    const temp = chars[i]
    chars[i] = chars[j]
    chars[j] = temp
  }
  return chars.join('')
}

export function PasswordGenerator() {
  useSeo(
    'Password Generator',
    'Free strong password generator. Create a random password of 8 to 64 characters with letters, numbers, and symbols. Passwords are created in your browser and never sent anywhere.',
    seoOptions('password-generator', 'Password Generator'),
  )
  const [length, setLength] = useState(16)
  const [enabled, setEnabled] = useState<Record<PasswordSetId, boolean>>({
    lowercase: true,
    uppercase: true,
    numbers: true,
    symbols: true,
  })
  const [password, setPassword] = useState('')
  const [copied, setCopied] = useState(false)

  const activeSets = PASSWORD_SETS.filter((s) => enabled[s.id])
  const poolSize = activeSets.reduce((sum, s) => sum + s.chars.length, 0)
  const entropy = poolSize > 0 ? Math.round(length * Math.log2(poolSize)) : 0
  const strength =
    entropy === 0
      ? { label: 'Pick at least one character type', color: '#6B7280', width: 0 }
      : entropy < 40
        ? { label: 'Weak', color: '#C8102E', width: 20 }
        : entropy < 60
          ? { label: 'Fair', color: '#D97706', width: 40 }
          : entropy < 80
            ? { label: 'Good', color: '#65A30D', width: 60 }
            : entropy < 100
              ? { label: 'Strong', color: '#16A34A', width: 80 }
              : { label: 'Excellent', color: '#15803D', width: 100 }

  const regenerate = useCallback(() => {
    const sets = PASSWORD_SETS.filter((s) => enabled[s.id]).map((s) => s.chars)
    setPassword(sets.length === 0 ? '' : generatePassword(length, sets))
    setCopied(false)
  }, [enabled, length])

  useEffect(() => {
    regenerate()
  }, [regenerate])

  const copyPassword = async () => {
    if (password === '') return
    try {
      await navigator.clipboard.writeText(password)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = password
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <ToolPage
      name="Password Generator"
      intro="Create a strong, random password in one click. Choose the length and character types, then copy it into your password manager. A long random password is one of the simplest ways to protect your accounts."
      privacy="passwords are created in your browser using its built-in secure random generator, and are never sent anywhere, stored, or seen by us. Close the tab and the password is gone, so save it in a password manager."
      howTo={[
        'Set the length with the slider. 16 characters or more is a good choice for important accounts.',
        'Turn character types on or off. Keeping all four on gives the strongest mix.',
        'Press Regenerate until you get a password you like. A new one is also created whenever you change a setting.',
        'Press Copy and paste the password into your password manager or the sign-up form.',
      ]}
      faqs={[
        [
          'Is it safe to generate a password on a website?',
          'This generator runs entirely in your browser and never sends the password over the internet, which is what makes it safe. Avoid any generator that asks you to create an account or that seems to save your passwords.',
        ],
        [
          'How long should my password be?',
          'At least 12 characters, and 16 or more for email, banking, and other important accounts. Length matters more than complexity, so a long password beats a short one full of symbols.',
        ],
        [
          'What does the strength meter mean?',
          'It estimates the password entropy in bits, based on the length and how many possible characters each position can be. Around 80 bits or more is strong enough for everyday accounts, and over 100 bits is excellent.',
        ],
      ]}
      related={['qr-code-generator', 'word-counter', 'unit-converter', 'age-calculator']}
    >
      <section className={'mt-6 ' + CARD}>
        <div className="rounded-lg bg-[#0F2A44] p-4">
          <p className="break-all font-mono text-lg text-white" aria-live="polite">
            {password === '' ? 'Turn on at least one character type below.' : password}
          </p>
        </div>
        <div className="mt-3">
          <div className="h-2.5 rounded-full bg-gray-200 dark:bg-[#0F2A44]" role="img" aria-label={'Password strength: ' + strength.label}>
            <div className="h-full rounded-full transition-all" style={{ width: strength.width + '%', backgroundColor: strength.color }} />
          </div>
          <p className={'mt-2 ' + MUTED}>
            Strength: <strong style={{ color: strength.color }}>{strength.label}</strong>
            {entropy > 0 && <> (about {entropy} bits of entropy)</>}
          </p>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={() => void copyPassword()} disabled={password === ''} className={BTN_RED}>
            {copied ? 'Copied' : 'Copy password'}
          </button>
          <button type="button" onClick={regenerate} disabled={activeSets.length === 0} className={BTN_NAVY}>
            Regenerate
          </button>
        </div>

        <div className="mt-6">
          <label htmlFor="password-length" className={LABEL}>
            Length: {length} characters
          </label>
          <input
            id="password-length"
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="w-full accent-[#C8102E]"
          />
          <div className={'flex justify-between ' + MUTED}>
            <span>8</span>
            <span>64</span>
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className="font-bold text-sm">Character types</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {PASSWORD_SETS.map((set) => (
              <label key={set.id} className="flex items-center gap-2 rounded border border-gray-200 dark:border-[#24405E] px-3 py-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabled[set.id]}
                  onChange={(e) => setEnabled({ ...enabled, [set.id]: e.target.checked })}
                  className="h-4 w-4 accent-[#C8102E]"
                />
                <span className="text-sm font-bold">{set.label}</span>
              </label>
            ))}
          </div>
          <p className={'mt-2 ' + MUTED}>Every password includes at least one character from each type you leave on.</p>
        </fieldset>
      </section>
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 5. QR Code Generator
// ---------------------------------------------------------------------------

type QrLevel = 'L' | 'M' | 'Q' | 'H'

const QR_LEVELS: { id: QrLevel; label: string }[] = [
  { id: 'L', label: 'Low (7% damage recovery)' },
  { id: 'M', label: 'Medium (15%, recommended)' },
  { id: 'Q', label: 'Quartile (25%)' },
  { id: 'H', label: 'High (30%, best for print)' },
]

export function QrCodeGenerator() {
  useSeo(
    'QR Code Generator',
    'Free QR code generator: turn a website link, Wi-Fi details, or any text into a QR code and download it as a PNG. Created in your browser, with no sign-up and no expiry.',
    seoOptions('qr-code-generator', 'QR Code Generator'),
  )
  const [text, setText] = useState('')
  const [size, setSize] = useState(512)
  const [level, setLevel] = useState<QrLevel>('M')
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    if (text.trim() === '') {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      setError('')
      setReady(false)
      return
    }
    try {
      // Make sure non-English characters (accents, emoji) encode correctly.
      const utf8 = qrcode.stringToBytesFuncs['UTF-8']
      if (utf8) qrcode.stringToBytes = utf8
      const qr = qrcode(0, level)
      qr.addData(text)
      qr.make()
      const count = qr.getModuleCount()
      const quiet = 4
      const cell = size / (count + quiet * 2)
      canvas.width = size
      canvas.height = size
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, size, size)
      ctx.fillStyle = '#000000'
      for (let row = 0; row < count; row++) {
        for (let col = 0; col < count; col++) {
          if (!qr.isDark(row, col)) continue
          const x = Math.floor((col + quiet) * cell)
          const y = Math.floor((row + quiet) * cell)
          const w = Math.floor((col + quiet + 1) * cell) - x
          const h = Math.floor((row + quiet + 1) * cell) - y
          ctx.fillRect(x, y, w, h)
        }
      }
      setError('')
      setReady(true)
    } catch {
      setError('That text is too long for a QR code at this error correction level. Shorten it, or pick a lower level.')
      setReady(false)
    }
  }, [text, size, level])

  const downloadPng = () => {
    const canvas = canvasRef.current
    if (!canvas || !ready) return
    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, 'qr-code.png')
    }, 'image/png')
  }

  return (
    <ToolPage
      name="QR Code Generator"
      intro="Turn a website link, a phone number, Wi-Fi details, or any short text into a QR code you can download as a PNG and print or share. The code never expires, because the text is stored inside the code itself."
      privacy="the QR code is drawn in your browser. The link or text you enter is never uploaded or saved."
      howTo={[
        'Type or paste a link or text. For a website, include the full address starting with https://',
        'Pick a size. 512 pixels suits most uses; choose 1024 for print.',
        'Leave error correction on Medium, or choose High if the code will be printed small or may get scuffed.',
        'Press Download PNG, then test the code with your phone camera before you share it.',
      ]}
      faqs={[
        [
          'Do these QR codes expire?',
          'No. This is a static QR code, so the text or link is built into the pattern itself. It will keep working as long as the destination link works, with no account and no tracking.',
        ],
        [
          'How much text fits in a QR code?',
          'A short link works best. QR codes can hold a few hundred characters, but the more text you add, the denser the pattern gets and the harder it is for phones to scan, especially in print.',
        ],
        [
          'What is error correction?',
          'It lets a QR code still scan when part of it is damaged, dirty, or covered. Higher levels survive more damage but make the pattern denser, so Medium is a good balance for most uses.',
        ],
      ]}
      related={['password-generator', 'image-resizer', 'heic-to-jpg-converter', 'word-counter']}
    >
      <section className={'mt-6 ' + CARD}>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="qr-text" className={LABEL}>
              Link or text
            </label>
            <textarea
              id="qr-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={4}
              placeholder="https://example.com"
              className={INPUT + ' leading-relaxed'}
            />
            <p className={'mt-1 ' + MUTED}>{text.length} characters</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="qr-size" className={LABEL}>
                  Size
                </label>
                <select id="qr-size" value={size} onChange={(e) => setSize(Number(e.target.value))} className={INPUT}>
                  <option value={256}>256 x 256 px</option>
                  <option value={512}>512 x 512 px</option>
                  <option value={1024}>1024 x 1024 px</option>
                </select>
              </div>
              <div>
                <label htmlFor="qr-level" className={LABEL}>
                  Error correction
                </label>
                <select id="qr-level" value={level} onChange={(e) => setLevel(e.target.value as QrLevel)} className={INPUT}>
                  {QR_LEVELS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {error !== '' && <p className="mt-4 font-bold text-[#C8102E]">{error}</p>}
            <button type="button" onClick={downloadPng} disabled={!ready} className={BTN_RED + ' mt-5'}>
              Download PNG
            </button>
          </div>
          <div className="flex items-start justify-center">
            <div className="rounded-lg border border-gray-200 dark:border-[#24405E] bg-white p-3">
              <canvas ref={canvasRef} width={512} height={512} className="block h-auto w-full max-w-[320px]" aria-label="QR code preview" />
              {!ready && error === '' && <p className={'py-16 text-center ' + MUTED}>Your QR code will appear here.</p>}
            </div>
          </div>
        </div>
      </section>
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 6. Image Resizer
// ---------------------------------------------------------------------------

type ResizeFormat = 'image/jpeg' | 'image/png' | 'image/webp'

interface ResizeSource {
  name: string
  size: number
  url: string
  width: number
  height: number
}

export function ImageResizer() {
  useSeo(
    'Image Resizer',
    'Free image resizer: resize a photo to exact pixel dimensions or a percentage, and download it as JPG, PNG, or WebP. Works in your browser, your files never leave your device.',
    seoOptions('image-resizer', 'Image Resizer'),
  )
  const [source, setSource] = useState<ResizeSource | null>(null)
  const [width, setWidth] = useState('')
  const [height, setHeight] = useState('')
  const [lockAspect, setLockAspect] = useState(true)
  const [format, setFormat] = useState<ResizeFormat>('image/jpeg')
  const [quality, setQuality] = useState(90)
  const [dragOver, setDragOver] = useState(false)
  const [notice, setNotice] = useState('')
  const [lastOutput, setLastOutput] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const sourceRef = useRef<ResizeSource | null>(null)
  sourceRef.current = source

  useEffect(() => {
    return () => {
      if (sourceRef.current) URL.revokeObjectURL(sourceRef.current.url)
    }
  }, [])

  const addFile = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setNotice('Please choose an image file, such as a JPG, PNG, or WebP photo.')
      return
    }
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImage(url)
      if (sourceRef.current) URL.revokeObjectURL(sourceRef.current.url)
      setSource({ name: file.name, size: file.size, url, width: img.naturalWidth, height: img.naturalHeight })
      setWidth(String(img.naturalWidth))
      setHeight(String(img.naturalHeight))
      setNotice('')
      setLastOutput('')
    } catch {
      URL.revokeObjectURL(url)
      setNotice('Your browser could not open that image. If it is an iPhone HEIC photo, convert it to JPG first with our HEIC to JPG tool.')
    }
  }, [])

  const changeWidth = (value: string) => {
    setWidth(value)
    if (lockAspect && source && Number(value) > 0) {
      setHeight(String(Math.max(1, Math.round((Number(value) * source.height) / source.width))))
    }
  }

  const changeHeight = (value: string) => {
    setHeight(value)
    if (lockAspect && source && Number(value) > 0) {
      setWidth(String(Math.max(1, Math.round((Number(value) * source.width) / source.height))))
    }
  }

  const applyPreset = (percent: number) => {
    if (!source) return
    setWidth(String(Math.max(1, Math.round((source.width * percent) / 100))))
    setHeight(String(Math.max(1, Math.round((source.height * percent) / 100))))
  }

  const targetWidth = Math.round(Number(width))
  const targetHeight = Math.round(Number(height))
  const targetValid = targetWidth > 0 && targetHeight > 0 && targetWidth <= 20000 && targetHeight <= 20000

  const downloadResized = async () => {
    if (!source || !targetValid) return
    try {
      const img = await loadImage(source.url)
      const canvas = document.createElement('canvas')
      canvas.width = targetWidth
      canvas.height = targetHeight
      const ctx = canvas.getContext('2d')
      if (!ctx) throw new Error('no context')
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, targetWidth, targetHeight)
      }
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100),
      )
      if (!blob) throw new Error('no blob')
      const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp'
      const base = source.name.replace(/\.[^.]+$/, '') || 'image'
      downloadBlob(blob, base + '-' + targetWidth + 'x' + targetHeight + '.' + ext)
      setLastOutput('Downloaded ' + targetWidth + ' x ' + targetHeight + ' px, ' + formatBytes(blob.size) + '.')
      setNotice('')
    } catch {
      setNotice('Resizing failed for this image. Try a smaller size or a different format.')
    }
  }

  return (
    <ToolPage
      name="Image Resizer"
      intro="Resize a photo to the exact pixel dimensions a form, website, or profile picture asks for, or shrink it to 25, 50, or 75 percent of its original size. Download the result as JPG, PNG, or WebP."
      privacy="your photo never leaves your device. Resizing happens in your browser, and nothing is uploaded to our servers."
      howTo={[
        'Drag a photo into the box, or press Choose image.',
        'Type the new width or height in pixels. With "Lock aspect ratio" on, the other side updates to keep the photo from stretching.',
        'Or use a percentage preset for a quick shrink.',
        'Pick JPG for photos, PNG for graphics with transparency, or WebP for the smallest file, then press Download resized image.',
      ]}
      faqs={[
        [
          'Will resizing make my photo blurry?',
          'Making a photo smaller usually stays sharp, because detail is being removed. Making it larger than the original will look soft, since the browser has to invent pixels that were never there.',
        ],
        [
          'What size should I use for a profile picture?',
          'Most sites display profile pictures at 400 x 400 pixels or smaller, so uploading 800 x 800 gives a crisp result on high-resolution screens. Check the site requirements if it asks for an exact size.',
        ],
        [
          'What is the difference between resizing and compressing?',
          'Resizing changes the pixel dimensions, while compressing reduces the file size at the same dimensions. If your photo is the right size but the file is too large, use our Image Compressor instead.',
        ],
      ]}
      related={['image-compressor', 'heic-to-jpg-converter', 'qr-code-generator', 'unit-converter']}
    >
      <div
        className={
          'mt-6 border-2 border-dashed rounded-lg p-8 text-center ' +
          (dragOver ? 'border-[#C8102E] bg-red-50 dark:bg-[#1a2f47]' : 'border-gray-300 dark:border-[#24405E]')
        }
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          const file = e.dataTransfer.files[0]
          if (file) void addFile(file)
        }}
      >
        <p className="font-bold text-lg">Drag an image here, or</p>
        <button type="button" onClick={() => inputRef.current?.click()} className={BTN_RED + ' mt-3'}>
          Choose image
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void addFile(file)
            e.target.value = ''
          }}
        />
        <p className={'mt-3 ' + MUTED}>JPG, PNG, WebP, and most other image types your browser can open.</p>
      </div>

      {notice !== '' && <p className="mt-4 font-bold text-[#C8102E]">{notice}</p>}

      {source && (
        <section className={'mt-6 ' + CARD}>
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <img src={source.url} alt={source.name} className="w-full max-h-72 object-contain bg-gray-100 dark:bg-[#0F2A44] rounded" />
              <p className={'mt-3 break-all ' + MUTED}>
                {source.name}
                <br />
                Original: {source.width} x {source.height} px, {formatBytes(source.size)}
              </p>
            </div>
            <div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="resize-width" className={LABEL}>
                    Width (px)
                  </label>
                  <input
                    id="resize-width"
                    type="number"
                    min={1}
                    max={20000}
                    value={width}
                    onChange={(e) => changeWidth(e.target.value)}
                    className={INPUT}
                  />
                </div>
                <div>
                  <label htmlFor="resize-height" className={LABEL}>
                    Height (px)
                  </label>
                  <input
                    id="resize-height"
                    type="number"
                    min={1}
                    max={20000}
                    value={height}
                    onChange={(e) => changeHeight(e.target.value)}
                    className={INPUT}
                  />
                </div>
              </div>
              <label className="mt-3 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockAspect}
                  onChange={(e) => setLockAspect(e.target.checked)}
                  className="h-4 w-4 accent-[#C8102E]"
                />
                <span className="text-sm font-bold">Lock aspect ratio</span>
              </label>

              <span className={LABEL + ' mt-5'}>Quick presets</span>
              <div className="flex flex-wrap gap-2">
                {[25, 50, 75, 100].map((percent) => (
                  <button
                    key={percent}
                    type="button"
                    onClick={() => applyPreset(percent)}
                    className="border rounded-full px-4 py-1.5 text-sm font-bold border-gray-300 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-[#24405E]"
                  >
                    {percent}%
                  </button>
                ))}
              </div>

              <span className={LABEL + ' mt-5'}>Output format</span>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['image/jpeg', 'JPG'],
                    ['image/png', 'PNG'],
                    ['image/webp', 'WebP'],
                  ] as [ResizeFormat, string][]
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFormat(value)}
                    aria-pressed={format === value}
                    className={
                      'border rounded-full px-4 py-1.5 text-sm font-bold ' +
                      (format === value
                        ? 'bg-[#C8102E] text-white border-[#C8102E]'
                        : 'border-gray-300 hover:border-[#C8102E] hover:text-[#C8102E] dark:border-[#24405E]')
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>

              {format !== 'image/png' && (
                <div className="mt-5">
                  <label htmlFor="resize-quality" className={LABEL}>
                    Quality: {quality}%
                  </label>
                  <input
                    id="resize-quality"
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="w-full accent-[#C8102E]"
                  />
                  <p className={MUTED}>Lower quality means a smaller file. 90% keeps photos looking sharp.</p>
                </div>
              )}

              {!targetValid && <p className="mt-4 font-bold text-[#C8102E]">Enter a width and height between 1 and 20,000 pixels.</p>}
              <button type="button" onClick={() => void downloadResized()} disabled={!targetValid} className={BTN_RED + ' mt-5'}>
                Download resized image
              </button>
              {lastOutput !== '' && <p className={'mt-3 ' + MUTED}>{lastOutput}</p>}
            </div>
          </div>
        </section>
      )}
    </ToolPage>
  )
}

// ---------------------------------------------------------------------------
// 7. HEIC to JPG Converter
// ---------------------------------------------------------------------------

interface HeicItem {
  id: string
  name: string
  originalSize: number
  status: 'waiting' | 'converting' | 'done' | 'error'
  url: string | null
  convertedSize: number | null
  error: string | null
}

function isHeicFile(file: File): boolean {
  return /\.(heic|heif)$/i.test(file.name) || file.type === 'image/heic' || file.type === 'image/heif'
}

export function HeicToJpgConverter() {
  useSeo(
    'HEIC to JPG Converter',
    'Free HEIC to JPG converter: turn iPhone HEIC photos into JPG files that open anywhere. Convert several photos at once, right in your browser. Nothing is uploaded.',
    seoOptions('heic-to-jpg-converter', 'HEIC to JPG Converter'),
  )
  const [items, setItems] = useState<HeicItem[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef<HeicItem[]>([])
  itemsRef.current = items

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        if (item.url) URL.revokeObjectURL(item.url)
      }
    }
  }, [])

  const updateItem = useCallback((id: string, patch: Partial<HeicItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)))
  }, [])

  const addFiles = useCallback(
    async (files: FileList | File[]) => {
      const picked = Array.from(files)
      const heicFiles = picked.filter(isHeicFile)
      if (heicFiles.length === 0) {
        setNotice('Please choose HEIC or HEIF photos, the format iPhones save by default.')
        return
      }
      setNotice(
        heicFiles.length < picked.length ? 'Some files were skipped: only HEIC and HEIF photos can be converted here.' : '',
      )
      const fresh: HeicItem[] = heicFiles.map((file) => ({
        id: newId(),
        name: file.name,
        originalSize: file.size,
        status: 'waiting',
        url: null,
        convertedSize: null,
        error: null,
      }))
      setItems((prev) => [...prev, ...fresh])
      setBusy(true)
      try {
        // Loaded on demand so the converter code only downloads when needed.
        const heic2any = (await import('heic2any')).default
        for (let i = 0; i < heicFiles.length; i++) {
          const file = heicFiles[i]
          const item = fresh[i]
          updateItem(item.id, { status: 'converting' })
          try {
            const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.9 })
            const blob = Array.isArray(converted) ? converted[0] : converted
            if (!blob) throw new Error('empty result')
            updateItem(item.id, {
              status: 'done',
              url: URL.createObjectURL(blob),
              convertedSize: blob.size,
              error: null,
            })
          } catch {
            updateItem(item.id, {
              status: 'error',
              error: 'This photo could not be converted. It may be damaged, or saved in a newer HEIC variant. Try exporting it as JPG from the Photos app instead.',
            })
          }
        }
      } catch {
        for (const item of fresh) {
          updateItem(item.id, { status: 'error', error: 'The converter failed to load. Check your connection and try again.' })
        }
      } finally {
        setBusy(false)
      }
    },
    [updateItem],
  )

  const removeItem = (id: string) => {
    const item = itemsRef.current.find((i) => i.id === id)
    if (item?.url) URL.revokeObjectURL(item.url)
    setItems(itemsRef.current.filter((i) => i.id !== id))
  }

  const downloadItem = async (item: HeicItem) => {
    if (!item.url) return
    const res = await fetch(item.url)
    const blob = await res.blob()
    const base = item.name.replace(/\.[^.]+$/, '') || 'photo'
    downloadBlob(blob, base + '.jpg')
  }

  const readyItems = items.filter((i) => i.status === 'done' && i.url)
  const downloadAll = () => {
    readyItems.forEach((item, index) => {
      setTimeout(() => void downloadItem(item), index * 400)
    })
  }

  return (
    <ToolPage
      name="HEIC to JPG Converter"
      intro="iPhones save photos in HEIC format, which many Windows PCs, websites, and older apps cannot open. Convert your HEIC photos to standard JPG files here, several at a time, without installing anything."
      privacy="conversion happens in your browser, on your own device. Your photos are never uploaded to our servers, which matters for personal pictures."
      howTo={[
        'Drag your HEIC photos into the box, or press Choose HEIC photos. You can select several at once.',
        'Wait while each photo converts. Large photos may take a few seconds each, especially on a phone.',
        'Press Download JPG under each converted photo, or Download all to save them one after another.',
      ]}
      faqs={[
        [
          'Why can I not open HEIC photos on my computer?',
          'HEIC is Apple\'s photo format. It saves space on iPhones, but Windows and many websites need extra software to open it. JPG opens everywhere, which is why converting is the simplest fix.',
        ],
        [
          'Will the JPG look as good as the original?',
          'Yes, for everyday use. Photos are converted at 90% JPG quality, which looks the same as the original to the eye. The JPG file is usually larger than the HEIC original, because HEIC compresses more efficiently.',
        ],
        [
          'How do I stop my iPhone from saving HEIC photos?',
          'Open Settings, then Camera, then Formats, and choose "Most Compatible". New photos will be saved as JPG. This uses a little more storage, and it does not change photos you already took.',
        ],
      ]}
      related={['image-compressor', 'image-resizer', 'qr-code-generator', 'password-generator']}
    >
      <div
        className={
          'mt-6 border-2 border-dashed rounded-lg p-8 text-center ' +
          (dragOver ? 'border-[#C8102E] bg-red-50 dark:bg-[#1a2f47]' : 'border-gray-300 dark:border-[#24405E]')
        }
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files.length > 0) void addFiles(e.dataTransfer.files)
        }}
      >
        <p className="font-bold text-lg">Drag HEIC photos here, or</p>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={BTN_RED + ' mt-3'}>
          {busy ? 'Converting...' : 'Choose HEIC photos'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".heic,.heif,image/heic,image/heif"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <p className={'mt-3 ' + MUTED}>
          HEIC or HEIF, several at a time. Conversion happens in your browser and may take a few seconds per large photo.
        </p>
      </div>

      {notice !== '' && <p className="mt-4 font-bold text-[#C8102E]">{notice}</p>}

      {items.length > 0 && (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Your photos ({items.length})</h2>
            {readyItems.length > 1 && (
              <button type="button" onClick={downloadAll} className={BTN_NAVY}>
                Download all ({readyItems.length})
              </button>
            )}
          </div>
          <div className="grid gap-4 md:grid-cols-2 mt-4">
            {items.map((item) => (
              <article key={item.id} className="bg-white border rounded-lg p-4 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-bold break-all">{item.name}</p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={'Remove ' + item.name}
                    className="shrink-0 text-sm font-bold text-[#6B7280] hover:text-[#C8102E]"
                  >
                    Remove
                  </button>
                </div>
                {item.url && (
                  <img src={item.url} alt={item.name} className="mt-3 w-full max-h-56 object-contain bg-gray-100 dark:bg-[#0F2A44] rounded" />
                )}
                <p className={'mt-3 ' + MUTED}>Original HEIC: {formatBytes(item.originalSize)}</p>
                {item.status === 'waiting' && <p className={'mt-1 ' + MUTED}>Waiting to convert...</p>}
                {item.status === 'converting' && <p className={'mt-1 ' + MUTED}>Converting, this can take a few seconds...</p>}
                {item.status === 'error' && <p className="mt-1 text-sm font-bold text-[#C8102E]">{item.error}</p>}
                {item.status === 'done' && item.convertedSize !== null && (
                  <>
                    <p className="mt-1 text-sm">
                      JPG: <strong>{formatBytes(item.convertedSize)}</strong>
                    </p>
                    <button type="button" onClick={() => void downloadItem(item)} className={BTN_RED + ' mt-3 px-4'}>
                      Download JPG
                    </button>
                  </>
                )}
              </article>
            ))}
          </div>
        </section>
      )}
    </ToolPage>
  )
}
