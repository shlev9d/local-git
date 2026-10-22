/** Блокирует нативный pinch/double-tap zoom страницы (в т.ч. Safari gesture*). */
export function disablePageZoom(): () => void {
  const prevent = (event: Event) => {
    event.preventDefault()
  }

  const gestureTypes = ['gesturestart', 'gesturechange', 'gestureend'] as const
  for (const type of gestureTypes) {
    document.addEventListener(type, prevent, { passive: false })
  }

  return () => {
    for (const type of gestureTypes) {
      document.removeEventListener(type, prevent)
    }
  }
}
