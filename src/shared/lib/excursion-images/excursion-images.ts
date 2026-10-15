import { supabase } from '@shared/api/supabase'

export const EXCURSION_IMAGES_BUCKET = 'excursion-images'

const PUBLIC_MARKER = `/storage/v1/object/public/${EXCURSION_IMAGES_BUCKET}/`

export function storageObjectPathFromPublicUrl(publicUrl: string): string | null {
  const idx = publicUrl.indexOf(PUBLIC_MARKER)
  if (idx === -1) return null
  const raw = publicUrl.slice(idx + PUBLIC_MARKER.length).split('?')[0] ?? ''
  const path = decodeURIComponent(raw)
  return path || null
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) {
    throw new Error('Нужна авторизация для работы с фото')
  }
  return data.user.id
}

async function listObjectPaths(folder: string): Promise<string[]> {
  const { data, error } = await supabase.storage
    .from(EXCURSION_IMAGES_BUCKET)
    .list(folder, { limit: 1000 })

  if (error) {
    throw new Error(error.message || 'Не удалось прочитать файлы в Storage')
  }

  return (data ?? [])
    .filter((item) => Boolean(item.name) && item.id != null)
    .map((item) => `${folder}/${item.name}`)
}

async function removeObjectPaths(paths: string[]): Promise<void> {
  if (paths.length === 0) return

  const { error } = await supabase.storage
    .from(EXCURSION_IMAGES_BUCKET)
    .remove(paths)

  if (error) {
    throw new Error(error.message || 'Не удалось удалить файлы из Storage')
  }
}

/** Удаляет файлы экскурсии в Storage, которых нет в keepUrls. */
export async function removeUnusedExcursionImages(
  excursionId: string,
  keepUrls: string[],
): Promise<void> {
  const userId = await requireUserId()
  const folder = `${userId}/${excursionId}`
  const existing = await listObjectPaths(folder)

  const keepPaths = new Set(
    keepUrls
      .map(storageObjectPathFromPublicUrl)
      .filter((path): path is string => Boolean(path)),
  )

  const toRemove = existing.filter((path) => !keepPaths.has(path))
  await removeObjectPaths(toRemove)
}

/** Удаляет все файлы экскурсии в Storage (`{userId}/{excursionId}/…`). */
export async function removeAllExcursionImages(
  excursionId: string,
): Promise<void> {
  const userId = await requireUserId()
  const folder = `${userId}/${excursionId}`
  const existing = await listObjectPaths(folder)
  await removeObjectPaths(existing)
}
