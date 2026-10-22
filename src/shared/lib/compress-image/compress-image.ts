/** Максимальная сторона перед upload в Storage (телефон / планшет гида) */
const MAX_EDGE = 1080
const JPEG_QUALITY = 0.68
const WEBP_QUALITY = 0.68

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

type CompressedImage = {
  blob: Blob
  contentType: 'image/webp' | 'image/jpeg'
  extension: 'webp' | 'jpg'
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Не удалось сжатить изображение'))
          return
        }
        resolve(blob)
      },
      type,
      quality,
    )
  })
}

/** Сжимает файл → Blob (WebP/JPEG) для upload в Storage */
export async function compressImageToBlob(file: File): Promise<CompressedImage> {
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
    const blob = await canvasToBlob(canvas, 'image/webp', WEBP_QUALITY)
    return { blob, contentType: 'image/webp', extension: 'webp' }
  }

  const blob = await canvasToBlob(canvas, 'image/jpeg', JPEG_QUALITY)
  return { blob, contentType: 'image/jpeg', extension: 'jpg' }
}

/** Сжатие в data URL для черновика в редакторе (до «Сохранить»). */
export async function compressImageToDataUrl(file: File): Promise<string> {
  const { blob, contentType } = await compressImageToBlob(file)
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('Не удалось прочитать изображение'))
    }
    reader.onerror = () => reject(new Error('Не удалось прочитать изображение'))
    reader.readAsDataURL(new File([blob], 'image', { type: contentType }))
  })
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
