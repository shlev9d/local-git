const ALLOWED_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'MARK',
  'SPAN',
  'BR',
  'P',
  'DIV',
])

function parseStyle(style: string): Record<string, string> {
  const result: Record<string, string> = {}
  for (const part of style.split(';')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    const colon = trimmed.indexOf(':')
    if (colon <= 0) continue
    const prop = trimmed.slice(0, colon).trim().toLowerCase()
    const value = trimmed.slice(colon + 1).trim()
    if (prop && value) result[prop] = value
  }
  return result
}

function isBoldValue(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  if (normalized === 'bold' || normalized === 'bolder') return true
  const weight = Number(normalized)
  return Number.isFinite(weight) && weight >= 600
}

function isItalicValue(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  return normalized === 'italic' || normalized === 'oblique'
}

function isUnderlineValue(value: string): boolean {
  return value
    .toLowerCase()
    .split(/\s+/)
    .some(token => token === 'underline')
}

function isHighlightValue(value: string): boolean {
  const normalized = value.trim().toLowerCase()
  if (!normalized || normalized === 'transparent') return false
  if (normalized === 'rgba(0, 0, 0, 0)' || normalized === 'rgb(0, 0, 0, 0)') return false
  if (normalized === 'white' || normalized === '#fff' || normalized === '#ffffff') return false
  if (normalized === 'rgb(255, 255, 255)' || normalized === 'rgba(255, 255, 255, 1)') return false
  return true
}

/** Оборачивает узел в strong/em/u/mark по CSS со span (styleWithCSS). */
function wrapByStyles(styles: Record<string, string>, inner: DocumentFragment): Node {
  let node: Node = inner

  if (styles['font-weight'] && isBoldValue(styles['font-weight'])) {
    const strong = document.createElement('strong')
    strong.appendChild(node)
    node = strong
  }

  if (styles['font-style'] && isItalicValue(styles['font-style'])) {
    const em = document.createElement('em')
    em.appendChild(node)
    node = em
  }

  if (styles['text-decoration'] && isUnderlineValue(styles['text-decoration'])) {
    const u = document.createElement('u')
    u.appendChild(node)
    node = u
  }

  const bg = styles['background-color']
  if (bg && isHighlightValue(bg)) {
    const mark = document.createElement('mark')
    mark.style.backgroundColor = bg
    mark.appendChild(node)
    node = mark
  }

  return node
}

function sanitizeChildren(el: HTMLElement): DocumentFragment {
  const fragment = document.createDocumentFragment()
  Array.from(el.childNodes).forEach(child => sanitizeNode(child, fragment))
  return fragment
}

function sanitizeNode(node: Node, out: DocumentFragment | Element) {
  if (node.nodeType === Node.TEXT_NODE) {
    out.appendChild(document.createTextNode(node.textContent ?? ''))
    return
  }

  if (node.nodeType !== Node.ELEMENT_NODE) return

  const el = node as HTMLElement
  const tag = el.tagName

  if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME') return

  if (!ALLOWED_TAGS.has(tag)) {
    Array.from(el.childNodes).forEach(child => sanitizeNode(child, out))
    return
  }

  if (tag === 'SPAN') {
    const styles = parseStyle(el.getAttribute('style') ?? '')
    const children = sanitizeChildren(el)
    out.appendChild(wrapByStyles(styles, children))
    return
  }

  if (tag === 'MARK') {
    const clean = document.createElement('mark')
    const styles = parseStyle(el.getAttribute('style') ?? '')
    const bg = styles['background-color']
    if (bg && isHighlightValue(bg)) {
      clean.style.backgroundColor = bg
    } else if (!bg) {
      clean.style.backgroundColor = '#FFE082'
    }
    Array.from(el.childNodes).forEach(child => sanitizeNode(child, clean))
    out.appendChild(clean)
    return
  }

  const clean = document.createElement(tag.toLowerCase())
  Array.from(el.childNodes).forEach(child => sanitizeNode(child, clean))
  out.appendChild(clean)
}

/** Безопасный HTML для подсказок: bold/italic/фон → strong/em/mark. */
export function sanitizeRichText(html: string): string {
  if (!html) return ''
  const doc = new DOMParser().parseFromString(html, 'text/html')
  const fragment = document.createDocumentFragment()
  Array.from(doc.body.childNodes).forEach(child => sanitizeNode(child, fragment))

  const wrap = document.createElement('div')
  wrap.appendChild(fragment)
  return wrap.innerHTML
}

export function looksLikeHtml(value: string): boolean {
  return /<[a-z][\s\S]*>/i.test(value)
}

/** Plain text → HTML для редактора (переносы → br). */
export function plainTextToEditorHtml(value: string): string {
  if (!value) return ''
  if (looksLikeHtml(value)) return sanitizeRichText(value)
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br>')
}

export function richTextToPlainText(html: string): string {
  if (!html) return ''
  if (!looksLikeHtml(html)) return html
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent ?? '').replace(/\u00a0/g, ' ')
}

export function isEmptyRichText(value: string): boolean {
  return richTextToPlainText(value).trim().length === 0
}
