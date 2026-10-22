import { useEffect, useId, useRef } from 'react'

type OverlayEntry = {
  id: string
  close: () => void
}

const OVERLAY_KEY = '__gidOverlay'
const STAY_KEY = '__gidStay'

const stack: OverlayEntry[] = []
let ignorePopCount = 0
let listening = false
let stayEnabled = false
/** push после UI-close в том же тике (меню → отзыв/QR), иначе back съест новый entry */
const deferredPushes: Array<() => void> = []

function historyState(): Record<string, unknown> {
  return typeof window.history.state === 'object' && window.history.state !== null
    ? (window.history.state as Record<string, unknown>)
    : {}
}

function flushDeferredPushes() {
  if (ignorePopCount > 0 || deferredPushes.length === 0) return
  const queue = deferredPushes.splice(0, deferredPushes.length)
  for (const push of queue) push()
}

/** Запасная запись: «назад» остаётся на том же URL, не уходит на referrer. */
function pushStayEntry() {
  window.history.pushState({ ...historyState(), [STAY_KEY]: true }, '')
}

function ensureListener() {
  if (listening) return
  listening = true
  window.addEventListener('popstate', () => {
    if (ignorePopCount > 0) {
      ignorePopCount -= 1
      flushDeferredPushes()
      return
    }
    const top = stack.pop()
    if (top) {
      top.close()
      return
    }
    // Оверлеев нет — не отдаём браузеру уход с сайта
    if (stayEnabled) {
      pushStayEntry()
    }
  })
}

function pushOverlay(id: string, close: () => void) {
  stack.push({ id, close })
  window.history.pushState({ ...historyState(), [OVERLAY_KEY]: id }, '')
}

/**
 * Ловит системный «назад», когда стек оверлеев пуст:
 * остаёмся на текущем экране вместо ухода на referrer / закрытия вкладки.
 * Нужен начальный push — иначе первый back уходит до нашего listener.
 */
export function enableStayInApp() {
  stayEnabled = true
  ensureListener()
  pushStayEntry()
  return () => {
    stayEnabled = false
  }
}

/**
 * Синхронизирует открытый оверлей с history:
 * open → pushState (merge state RR); «назад» → onClose;
 * UI-close верхнего → history.back(); unmount — только JS-стек (без back).
 */
export function useHistoryOverlay(open: boolean, onClose: () => void) {
  const id = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const activeRef = useRef(false)

  useEffect(() => {
    ensureListener()

    if (open) {
      if (activeRef.current) return
      activeRef.current = true
      const close = () => onCloseRef.current()
      if (ignorePopCount > 0) {
        deferredPushes.push(() => {
          if (!activeRef.current) return
          pushOverlay(id, close)
        })
      } else {
        pushOverlay(id, close)
      }
      return
    }

    if (!activeRef.current) return
    activeRef.current = false

    const idx = stack.findIndex(entry => entry.id === id)
    if (idx === -1) return

    const isTop = idx === stack.length - 1
    stack.splice(idx, 1)
    if (isTop) {
      ignorePopCount += 1
      window.history.back()
    }
  }, [open, id])

  useEffect(() => {
    return () => {
      if (!activeRef.current) return
      activeRef.current = false
      const idx = stack.findIndex(entry => entry.id === id)
      if (idx === -1) return
      // Без history.back(): иначе откатываем navigate() React Router
      stack.splice(idx, 1)
    }
  }, [id])
}
