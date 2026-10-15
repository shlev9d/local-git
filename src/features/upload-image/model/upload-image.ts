import type { PlaceImage } from '@entities/place/model'
import type { Excursion } from '@entities/excursion/model'
import {
  compressImageToDataUrl,
  isDataUrl,
} from '@shared/lib/compress-image'
import { EXCURSION_IMAGES_BUCKET } from '@shared/lib/excursion-images'
import { supabase } from '@shared/api/supabase'
import { getSortedPlaces } from '@entities/place/lib'

export function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, '').trim() || 'Фото'
}

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) {
    throw new Error('Нужна авторизация для загрузки фото')
  }
  return data.user.id
}

function extensionForContentType(contentType: string): 'webp' | 'jpg' | 'png' {
  if (contentType.includes('webp')) return 'webp'
  if (contentType.includes('png')) return 'png'
  return 'jpg'
}

/**
 * Сжимает файл в data URL — только черновик в редакторе.
 * В Storage уходит при commitPendingImages / «Сохранить».
 */
export async function fileToPlaceImage(file: File): Promise<PlaceImage> {
  const dataUrl = await compressImageToDataUrl(file)
  return {
    link: dataUrl,
    title: titleFromFileName(file.name),
  }
}

export async function filesToPlaceImages(files: File[]): Promise<PlaceImage[]> {
  const images: PlaceImage[] = []
  for (const file of files) {
    images.push(await fileToPlaceImage(file))
  }
  return images
}

async function uploadDataUrl(
  dataUrl: string,
  excursionId: string,
  userId: string,
): Promise<string> {
  const response = await fetch(dataUrl)
  const blob = await response.blob()
  const contentType = blob.type || 'image/jpeg'
  const extension = extensionForContentType(contentType)
  const objectPath = `${userId}/${excursionId}/${crypto.randomUUID()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from(EXCURSION_IMAGES_BUCKET)
    .upload(objectPath, blob, {
      contentType,
      upsert: false,
    })

  if (uploadError) {
    throw new Error(uploadError.message || 'Не удалось загрузить фото в Storage')
  }

  const { data } = supabase.storage
    .from(EXCURSION_IMAGES_BUCKET)
    .getPublicUrl(objectPath)

  return data.publicUrl
}

/**
 * Все data URL в экскурсии → upload в Storage → публичные URL.
 * Уже загруженные (http) не трогает.
 */
export async function commitPendingImages(
  excursion: Excursion,
): Promise<Excursion> {
  const userId = await requireUserId()
  const nextPlaces = { ...excursion.places }

  for (const { id: placeId, place } of getSortedPlaces(excursion.places)) {
    let changed = false
    const images: PlaceImage[] = []

    for (const image of place.images) {
      if (!image.link || !isDataUrl(image.link)) {
        images.push(image)
        continue
      }
      const publicUrl = await uploadDataUrl(image.link, excursion.id, userId)
      images.push({ ...image, link: publicUrl })
      changed = true
    }

    if (changed) {
      nextPlaces[placeId] = { ...place, images }
    }
  }

  return { ...excursion, places: nextPlaces }
}
