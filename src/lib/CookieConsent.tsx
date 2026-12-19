import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    try {
      if (!window.localStorage.getItem('newsroom-cookie-consent')) setVisible(true)
    } catch {
      setVisible(true)
    }
  }, [])

  if (!visible) return null

  const choose = (value: 'accepted' | 'declined') => {
    try {
      window.localStorage.setItem('newsroom-cookie-consent', value)
    } catch {
      // ignore storage errors
    }
    setVisible(false)
    if (value === 'accepted') {
      window.dispatchEvent(new Event('newsroom-consent-accepted'))
    }
  }

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      style={{
        position: 'fixed',
        left: 16,
        right: 16,
        bottom: 16,
        zIndex: 9999,
        maxWidth: 720,
        margin: '0 auto',
        background: '#111827',
        color: '#f9fafb',
        padding: '16px 20px',
        borderRadius: 12,
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <p style={{ margin: 0, flex: '1 1 320px', fontSize: 14, lineHeight: 1.5 }}>
        We use cookies for analytics to understand how readers use The Newsroom
        Daily. Analytics only runs if you accept. See our{' '}
        <Link
          to="/privacy"
          style={{ color: '#93c5fd', textDecoration: 'underline' }}
        >
          Privacy Policy
        </Link>
        .
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => choose('declined')}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border: '1px solid #4b5563',
            background: 'transparent',
            color: '#f9fafb',
            cursor: 'pointer',
          }}
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => choose('accepted')}
          style={{
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            background: '#2563eb',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Accept
        </button>
      </div>
    </div>
  )
}
