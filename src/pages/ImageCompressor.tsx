import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { SITE_URL } from '../data/site'
import { useSeo } from '../App'
import { AppIcon, toolMetaByName } from './toolIcons'

type OutputFormat = 'original' | 'image/jpeg' | 'image/webp' | 'image/png'

interface ImageItem {
  id: string
  name: string
  type: string
  originalSize: number
  originalUrl: string
  width: number
  height: number
  compressedUrl: string | null
  compressedSize: number | null
  error: string | null
}

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const EXTENSION_FOR_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB'
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read this image.'))
    img.src = url
  })
}

function compressImage(
  img: HTMLImageElement,
  mime: string,
  quality: number,
  maxWidth: number,
  maxHeight: number,
): Promise<Blob> {
  let width = img.naturalWidth
  let height = img.naturalHeight
  const scale = Math.min(1, maxWidth / width, maxHeight / height)
  if (scale < 1) {
    width = Math.max(1, Math.round(width * scale))
    height = Math.max(1, Math.round(height * scale))
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return Promise.reject(new Error('Your browser could not process this image.'))
  // JPEG has no transparency: paint white behind images with an alpha channel.
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, width, height)
  }
  ctx.drawImage(img, 0, 0, width, height)
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed for this image.'))),
      mime,
      mime === 'image/png' ? undefined : quality,
    )
  })
}

function outputName(name: string, mime: string): string {
  const base = name.replace(/\.[^.]+$/, '') || 'image'
  return base + '-compressed.' + (EXTENSION_FOR_MIME[mime] ?? 'jpg')
}

export default function ImageCompressor() {
  useSeo(
    'Image Compressor',
    'Compress JPG, PNG, and WebP images free in your browser. Shrink file sizes, resize, and convert formats. No uploads needed, your files never leave your device.',
    {
      canonical: SITE_URL + '/tools/image-compressor',
      ogUrl: SITE_URL + '/tools/image-compressor',
      ogType: 'website',
      breadcrumbs: [
        { name: 'Home', url: SITE_URL + '/' },
        { name: 'Image Compressor', url: SITE_URL + '/tools/image-compressor' },
      ],
    },
  )
  const [items, setItems] = useState<ImageItem[]>([])
  const [quality, setQuality] = useState(80)
  const [maxWidth, setMaxWidth] = useState(1920)
  const [maxHeight, setMaxHeight] = useState(1920)
  const [format, setFormat] = useState<OutputFormat>('original')
  const [dragOver, setDragOver] = useState(false)
  const [notice, setNotice] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const itemsRef = useRef<ImageItem[]>([])
  itemsRef.current = items

  const compressAll = useCallback(async (list: ImageItem[]) => {
    const updated = await Promise.all(
      list.map(async (item) => {
        try {
          const img = await loadImage(item.originalUrl)
          const mime = format === 'original' ? item.type : format
          const blob = await compressImage(img, mime, quality / 100, maxWidth, maxHeight)
          if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
          return { ...item, compressedUrl: URL.createObjectURL(blob), compressedSize: blob.size, error: null }
        } catch (e) {
          return { ...item, error: e instanceof Error ? e.message : 'Compression failed.', compressedUrl: null, compressedSize: null }
        }
      }),
    )
    setItems(updated)
  }, [format, quality, maxWidth, maxHeight])

  // Re-compress from the originals whenever a setting changes.
  useEffect(() => {
    if (itemsRef.current.length === 0) return
    void compressAll(itemsRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality, maxWidth, maxHeight, format])

  // Free object URLs when the page unmounts.
  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.originalUrl)
        if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
      }
    }
  }, [])

  const addFiles = useCallback(async (files: FileList | File[]) => {
    const picked = Array.from(files)
    const images = picked.filter((f) => ACCEPTED_TYPES.includes(f.type))
    if (images.length === 0) {
      setNotice('Please choose JPG, PNG, or WebP images.')
      return
    }
    if (images.length < picked.length) {
      setNotice('Some files were skipped: only JPG, PNG, and WebP images are supported.')
    } else {
      setNotice('')
    }
    const fresh: ImageItem[] = images.map((file) => ({
      id: Math.random().toString(36).slice(2) + Date.now().toString(36),
      name: file.name,
      type: file.type,
      originalSize: file.size,
      originalUrl: URL.createObjectURL(file),
      width: 0,
      height: 0,
      compressedUrl: null,
      compressedSize: null,
      error: null,
    }))
    const withDims = await Promise.all(
      fresh.map(async (item) => {
        try {
          const img = await loadImage(item.originalUrl)
          return { ...item, width: img.naturalWidth, height: img.naturalHeight }
        } catch {
          return { ...item, error: 'Could not read this image.' }
        }
      }),
    )
    const combined = [...itemsRef.current, ...withDims]
    setItems(combined)
    void compressAll(combined)
  }, [compressAll])

  const removeItem = (id: string) => {
    const item = itemsRef.current.find((i) => i.id === id)
    if (item) {
      URL.revokeObjectURL(item.originalUrl)
      if (item.compressedUrl) URL.revokeObjectURL(item.compressedUrl)
    }
    setItems(itemsRef.current.filter((i) => i.id !== id))
  }

  const downloadItem = async (item: ImageItem) => {
    if (!item.compressedUrl) return
    const res = await fetch(item.compressedUrl)
    const blob = await res.blob()
    const mime = format === 'original' ? item.type : format
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = outputName(item.name, mime)
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const downloadAll = () => {
    const ready = items.filter((i) => i.compressedUrl)
    ready.forEach((item, index) => {
      setTimeout(() => void downloadItem(item), index * 400)
    })
  }

  const totalSaved = items.reduce((sum, i) => sum + (i.compressedSize != null ? i.originalSize - i.compressedSize : 0), 0)
  const totalOriginal = items.reduce((sum, i) => sum + i.originalSize, 0)
  const readyCount = items.filter((i) => i.compressedUrl).length

  return (
    <div>
      <div className="flex items-center gap-4">
        {toolMetaByName('Image Compressor') && <AppIcon tool={toolMetaByName('Image Compressor')!} size={56} />}
        <div>
          <p className="text-xs font-bold tracking-wide text-[#C8102E]">FREE TOOL</p>
          <h1 className="text-3xl md:text-4xl font-black mt-1 leading-tight">Image Compressor</h1>
        </div>
      </div>
      <p className="text-[#6B7280] mt-3 leading-relaxed">
        Shrink your JPG, PNG, and WebP images to smaller files without uploading them anywhere.
        Pick a quality, set a maximum size, and download the result.
      </p>

      <div
        className={
          'mt-6 border-2 border-dashed rounded-lg p-8 text-center ' +
          (dragOver ? 'border-[#C8102E] bg-red-50 dark:bg-[#1a2f47]' : 'border-gray-300 dark:border-[#24405E]')
        }
        onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragOver(false)
          if (e.dataTransfer.files.length > 0) void addFiles(e.dataTransfer.files)
        }}
      >
        <p className="font-bold text-lg">Drag images here, or</p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-3 inline-block bg-[#C8102E] text-white font-bold px-5 py-2 rounded hover:bg-[#A50D26]"
        >
          Choose images
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files)
            e.target.value = ''
          }}
        />
        <p className="text-sm text-[#6B7280] mt-3">JPG, PNG, or WebP. You can add more than one image at a time.</p>
      </div>

      {notice && <p className="mt-4 text-sm text-[#C8102E] font-bold">{notice}</p>}

      {items.length > 0 && (
        <section className="mt-6 bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
          <h2 className="text-xl font-bold">Settings</h2>
          <div className="mt-4 space-y-5">
            <div>
              <label htmlFor="quality" className="block font-bold text-sm">
                Quality: {quality}%
              </label>
              <input
                id="quality"
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-[#C8102E]"
              />
              <p className="text-sm text-[#6B7280]">Lower quality means a smaller file. 80% looks good for most photos.</p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="max-width" className="block font-bold text-sm">Max width (px)</label>
                <input
                  id="max-width"
                  type="number"
                  min={100}
                  max={8000}
                  step={10}
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Math.max(100, Number(e.target.value) || 1920))}
                  className="mt-1 w-full border rounded px-3 py-2 dark:bg-[#0F2A44] dark:border-[#24405E]"
                />
              </div>
              <div>
                <label htmlFor="max-height" className="block font-bold text-sm">Max height (px)</label>
                <input
                  id="max-height"
                  type="number"
                  min={100}
                  max={8000}
                  step={10}
                  value={maxHeight}
                  onChange={(e) => setMaxHeight(Math.max(100, Number(e.target.value) || 1920))}
                  className="mt-1 w-full border rounded px-3 py-2 dark:bg-[#0F2A44] dark:border-[#24405E]"
                />
              </div>
            </div>
            <div>
              <span className="block font-bold text-sm">Output format</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ['original', 'Keep original'],
                    ['image/jpeg', 'JPEG'],
                    ['image/webp', 'WebP'],
                    ['image/png', 'PNG'],
                  ] as [OutputFormat, string][]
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
              <p className="text-sm text-[#6B7280] mt-2">
                WebP usually gives the smallest files. PNG keeps full quality but is often larger, and the quality slider does not apply to PNG.
              </p>
            </div>
          </div>
        </section>
      )}

      {items.length > 0 && (
        <section className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Your images ({items.length})</h2>
            {readyCount > 1 && (
              <button
                type="button"
                onClick={downloadAll}
                className="bg-[#0F2A44] text-white font-bold px-4 py-2 rounded hover:bg-[#1a3a5c] dark:bg-[#24405E]"
              >
                Download all ({readyCount})
              </button>
            )}
          </div>
          {totalOriginal > 0 && totalSaved !== 0 && (
            <p className="text-sm text-[#6B7280] mt-2">
              Total: {formatBytes(totalOriginal)} &rarr; {formatBytes(totalOriginal - totalSaved)}
              {totalSaved > 0 ? `, saved ${formatBytes(totalSaved)} (${Math.round((totalSaved / totalOriginal) * 100)}% smaller)` : ', no size saved yet. Try a lower quality or a smaller max size.'}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2 mt-4">
            {items.map((item) => {
              const savedPct =
                item.compressedSize != null && item.originalSize > 0
                  ? Math.round(((item.originalSize - item.compressedSize) / item.originalSize) * 100)
                  : null
              return (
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
                  <img src={item.originalUrl} alt={item.name} className="mt-3 w-full max-h-56 object-contain bg-gray-100 dark:bg-[#0F2A44] rounded" />
                  <p className="text-sm text-[#6B7280] mt-3">
                    {item.width > 0 ? `${item.width} x ${item.height} px | ` : ''}Original: {formatBytes(item.originalSize)}
                  </p>
                  {item.error ? (
                    <p className="text-sm text-[#C8102E] font-bold mt-1">{item.error}</p>
                  ) : item.compressedSize == null ? (
                    <p className="text-sm text-[#6B7280] mt-1">Compressing...</p>
                  ) : (
                    <>
                      <p className="text-sm mt-1">
                        Compressed: <strong>{formatBytes(item.compressedSize)}</strong>
                        {savedPct != null && savedPct > 0 && (
                          <span className="text-green-700 dark:text-green-400 font-bold"> ({savedPct}% smaller)</span>
                        )}
                        {savedPct != null && savedPct <= 0 && (
                          <span className="text-[#6B7280]"> (no size saved, try lower quality)</span>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() => void downloadItem(item)}
                        className="mt-3 inline-block bg-[#C8102E] text-white font-bold px-4 py-2 rounded hover:bg-[#A50D26]"
                      >
                        Download
                      </button>
                    </>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-8 bg-white border rounded-lg p-6 shadow-sm dark:bg-[#122840] dark:border-[#24405E]">
        <h2 className="text-xl font-bold">How it works</h2>
        <div className="mt-3 space-y-3 leading-relaxed">
          <p>Add your images, choose a quality and a maximum width or height, and the tool compresses each one. Smaller images load faster on your site and are easier to share by email or chat.</p>
          <p>WebP is a good default when you want the smallest file. JPEG is best for photos. PNG is best when you need sharp lines or transparency, but its files are usually larger.</p>
          <p><strong>Your privacy:</strong> your files never leave your device. Everything runs in your browser, and nothing is uploaded to our servers.</p>
        </div>
        <p className="mt-4"><Link to="/" className="text-[#C8102E] underline">&larr; Back to home</Link></p>
      </section>
    </div>
  )
}
