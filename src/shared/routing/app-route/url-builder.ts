export type ParamRecord = Record<string, string | number | undefined | null>
export type QueryRecord = Record<string, string | number | boolean | null | undefined>

export function buildUrl(
  path: string,
  params?: ParamRecord,
  queryParams?: QueryRecord,
): string {
  let url = path

  if (params) {
    for (const [name, value] of Object.entries(params)) {
      if (value === undefined || value === null) continue
      const paramRegex = new RegExp(`:${name}(\\([^)]*\\))?\\??`)
      url = url.replace(paramRegex, String(value))
    }
  }

  const query = toQueryString(queryParams)
  return query ? `${url}?${query}` : url
}

function toQueryString(source?: QueryRecord): string {
  if (!source) return ''

  const parts: string[] = []
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined || value === null) continue
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
  }
  return parts.join('&')
}

/** `?a=1&b=2` / `a=1&b=2` → объект для `.url(params, query)`. */
export function queryFromSearch(search?: string): QueryRecord | undefined {
  if (!search) return undefined
  const raw = search.startsWith('?') ? search.slice(1) : search
  if (!raw) return undefined

  const query: QueryRecord = {}
  for (const [key, value] of new URLSearchParams(raw).entries()) {
    query[key] = value
  }
  return Object.keys(query).length > 0 ? query : undefined
}
