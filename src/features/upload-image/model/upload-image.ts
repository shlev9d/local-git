import type { PlaceImage } from '@entities/place/model'
import { compressImageToDataUrl } from '@shared/lib/compress-image'

export function titleFromFileName(name: string): string {
  return name.replace(/\.[^.]+$/, '').trim() || 'Фото'
}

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
