/** Максимальная сторона превью/фото для хранения в localStorage */
const MAX_EDGE = 1280
const JPEG_QUALITY = 0.72
const WEBP_QUALITY = 0.75

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Не удалось прочитать изображение'))
    }
    img.src = url
  })
}

function supportsWebp(): boolean {
  try {
    return document
      .createElement('canvas')
      .toDataURL('image/webp')
      .startsWith('data:image/webp')
  } catch {
    return false
  }
}

const IMAGE_EXT = /\.(jpe?g|png|gif|webp|bmp|avif)$/i

function looksLikeImage(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  return IMAGE_EXT.test(file.name)
}

/**
 * Сжимает файл изображения: уменьшает сторону до MAX_EDGE и кодирует в WebP/JPEG data URL.
 */
export async function compressImageToDataUrl(file: File): Promise<string> {
  if (!looksLikeImage(file)) {
    throw new Error('Выберите файл изображения (JPEG, PNG, WebP…)')
  }
  if (/heic|heif/i.test(file.type) || /\.heic$/i.test(file.name)) {
    throw new Error('HEIC не поддерживается — сохраните как JPEG или PNG')
  }

  const img = await loadImage(file)
  const scale = Math.min(1, MAX_EDGE / Math.max(img.width, img.height))
  const width = Math.max(1, Math.round(img.width * scale))
  const height = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Canvas недоступен')
  }
  ctx.drawImage(img, 0, 0, width, height)

  if (supportsWebp()) {
    return canvas.toDataURL('image/webp', WEBP_QUALITY)
  }
  return canvas.toDataURL('image/jpeg', JPEG_QUALITY)
}

export function isDataUrl(value: string): boolean {
  return value.startsWith('data:')
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',')
  if (comma === -1) return dataUrl.length
  const base64 = dataUrl.slice(comma + 1)
  return Math.round((base64.length * 3) / 4)
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
