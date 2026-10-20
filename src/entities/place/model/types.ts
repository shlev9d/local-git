export type PlaceImage = {
  link: string
  title: string
}

export type UsefulLink = {
  id: number
  title: string
  link: string
}

export type Place = {
  title: string
  link: string
  images: PlaceImage[]
  description: string | null
  /** Текст для гида на экране запуска; посетителю не показываем */
  hints: string
  links: UsefulLink[]
  /** Порядок точки в маршруте (храним в БД как sort_order) */
  sortOrder: number
}

export type PlacesData = Record<string, Place>

export type PlaceEntry = {
  id: string
  place: Place
}
