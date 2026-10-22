import { assetUrl } from '@entities/place/lib'
import type { PlaceImage } from '@entities/place/model'

export function prefetchAdjacent(images: PlaceImage[], centerIndex: number) {
  for (const i of [centerIndex - 1, centerIndex + 1]) {
    if (i < 0 || i >= images.length) continue
    const preload = new window.Image()
    preload.src = assetUrl(images[i].link)
  }
}
