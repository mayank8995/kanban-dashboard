import { useCallback, useState, type ReactNode } from 'react'
import { AnnounceContext } from './announce'

const REPEAT_MARKER = String.fromCharCode(160)

type LiveAnnouncerProps = {
  children: ReactNode
}

export function LiveAnnouncer({ children }: LiveAnnouncerProps) {
  const [message, setMessage] = useState('')

  const announce = useCallback((text: string) => {
    setMessage((previous) => (previous === text ? `${text}${REPEAT_MARKER}` : text))
  }, [])

  return (
    <AnnounceContext value={announce}>
      {children}
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {message}
      </div>
    </AnnounceContext>
  )
}
