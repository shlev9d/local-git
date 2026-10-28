import { paths } from '../paths'

/** Безопасный redirect после логина из `location.state.from` (только внутренние пути). */
export function resolvePostLoginRedirect(from: unknown): string {
  if (!from || typeof from !== 'object') {
    return paths.cabinet.root.url()
  }

  const loc = from as { pathname?: unknown; search?: unknown }
  if (typeof loc.pathname !== 'string') {
    return paths.cabinet.root.url()
  }

  const pathname = loc.pathname
  if (!pathname.startsWith('/') || pathname.startsWith('//')) {
    return paths.cabinet.root.url()
  }

  const search = typeof loc.search === 'string' ? loc.search : ''
  return `${pathname}${search}`
}
