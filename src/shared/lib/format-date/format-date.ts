function safeFormat(iso: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', options).format(new Date(iso))
  } catch {
    return iso
  }
}

/** 22 окт. 2026 г., 14:18 */
export function formatDateTime(iso: string): string {
  return safeFormat(iso, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** 22 октября 2026 г., 14:18 — заголовок сессии в stats */
export function formatSessionTitle(iso: string): string {
  return safeFormat(iso, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** 22.10.26 */
export function formatCompactDate(iso: string): string {
  try {
    const d = new Date(iso)
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const yy = String(d.getFullYear()).slice(-2)
    return `${dd}.${mm}.${yy}`
  } catch {
    return iso
  }
}

/** 14:18 */
export function formatClock(iso: string): string {
  return safeFormat(iso, {
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** 22 окт., 14:18 — без года (QR) */
export function formatDateTimeNoYear(iso: string): string {
  return safeFormat(iso, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** 22 окт., 14:18:05 — таймлайн */
export function formatDateTimeWithSeconds(iso: string): string {
  return safeFormat(iso, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/** Живой счётчик от старта: `m:ss` или `h:mm:ss` */
export function formatElapsed(startedAt: string, nowMs: number): string {
  const started = new Date(startedAt).getTime()
  const totalSec = Math.max(0, Math.floor((nowMs - started) / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${m}:${String(s).padStart(2, '0')}`
}
