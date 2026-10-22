const DEFAULT_CRITICAL_TIMEOUT_MS = 8_000

export function preloadImage(url: string, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'))
  }

  return new Promise((resolve, reject) => {
    const img = new Image()

    const onAbort = () => {
      img.src = ''
      reject(new DOMException('Aborted', 'AbortError'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })

    img.onload = () => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }
    img.onerror = () => {
      signal?.removeEventListener('abort', onAbort)
      reject(new Error(`Не удалось загрузить изображение: ${url}`))
    }
    img.src = url
  })
}

export async function preloadImages(
  urls: string[],
  signal?: AbortSignal,
): Promise<void> {
  const unique = [...new Set(urls.filter(Boolean))]
  if (unique.length === 0) return
  await Promise.allSettled(unique.map((url) => preloadImage(url, signal)))
}

function raceTimeout(promise: Promise<void>, timeoutMs: number): Promise<void> {
  if (timeoutMs <= 0) return promise
  return new Promise((resolve) => {
    const timer = window.setTimeout(() => resolve(), timeoutMs)
    void promise.finally(() => {
      window.clearTimeout(timer)
      resolve()
    })
  })
}

type WarmOptions = {
  /** Сколько ждать критичные URL до показа UI */
  timeoutMs?: number
  signal?: AbortSignal
}

/**
 * Ждёт первую группу URL (или timeout), остальные группы греет в фоне по порядку.
 * Повторные вызовы дёшевы: браузер берёт из HTTP-кэша.
 */
export async function warmImageUrlGroups(
  groups: string[][],
  options: WarmOptions = {},
): Promise<void> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_CRITICAL_TIMEOUT_MS
  const signal = options.signal
  if (groups.length === 0) return

  const [critical, ...rest] = groups
  await raceTimeout(preloadImages(critical ?? [], signal), timeoutMs)
  if (signal?.aborted) return

  void (async () => {
    for (const urls of rest) {
      if (signal?.aborted) return
      await preloadImages(urls, signal)
    }
  })()
}
