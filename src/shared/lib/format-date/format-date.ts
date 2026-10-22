function parseDate(iso: string): Date | null {
  try {
    const d = new Date(iso)
    return Number.isNaN(d.getTime()) ? null : d
  } catch {
    return null
  }
}

/** 22.10.26 */
function formatCompactDate(iso: string): string {
  const d = parseDate(iso)
  if (!d) return iso
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yy = String(d.getFullYear()).slice(-2)
  return `${dd}.${mm}.${yy}`
}

/** 14:18 */
export function formatClock(iso: string): string {
  const d = parseDate(iso)
  if (!d) return iso
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  return `${hh}:${mm}`
}

/** 22.10.26 / 14:18 — единый формат момента времени */
export function formatDateTime(iso: string): string {
  return `${formatCompactDate(iso)} / ${formatClock(iso)}`
}

/** 22.10.26 / 14:18 – 15:40 — интервал сессии */
export function formatDateTimeRange(startIso: string, endIso: string): string {
  return `${formatCompactDate(startIso)} / ${formatClock(startIso)} – ${formatClock(endIso)}`
}

/** Длительность интервала: `00:06`, `01:30` (ЧЧ:ММ) */
export function formatDuration(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) return '00:00'
  const totalMin = Math.round(ms / 60_000)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/** Живой счётчик от старта: `00:06` или `01:06:05` */
export function formatElapsed(startedAt: string, nowMs: number): string {
  const started = new Date(startedAt).getTime()
  const totalSec = Math.max(0, Math.floor((nowMs - started) / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
