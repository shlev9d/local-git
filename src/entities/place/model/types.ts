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
  links: UsefulLink[]
}

export type PlacesData = Record<string, Place>

export type PlaceEntry = {
  id: string
  place: Place
}
