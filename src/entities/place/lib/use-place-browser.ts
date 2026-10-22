import { useEffect, useState, type RefObject } from 'react'
import type { PlaceEntry } from '../model'
import { warmExcursionImages } from './places'

type Options = {
  places: PlaceEntry[]
  /** Маяк группы (актуальная точка гида) */
  focusId?: string | null
  scrollRef?: RefObject<HTMLDivElement | null>
  /** false — не скроллить и не warm (напр. экран отчёта) */
  enabled?: boolean
}

function resolveInitialId(places: PlaceEntry[], focusId: string | null | undefined): string {
  if (focusId && places.some(p => p.id === focusId)) return focusId
  return places[0]?.id ?? ''
}

/**
 * Общий browse точек: activeId, sync, scroll-to-top, warm фото.
 * Гид и visitor расходятся только в UI поверх этого хука.
 */
export function usePlaceBrowser({
  places,
  focusId = null,
  scrollRef,
  enabled = true,
}: Options) {
  const [activeId, setActiveId] = useState(() => resolveInitialId(places, focusId))

  useEffect(() => {
    if (places.length === 0) {
      setActiveId('')
      return
    }
    if (!places.some(entry => entry.id === activeId)) {
      setActiveId(resolveInitialId(places, focusId))
    }
  }, [places, activeId, focusId])

  useEffect(() => {
    if (!enabled || !activeId) return
    scrollRef?.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeId, enabled, scrollRef])

  const placesWarmKey = places
    .map(entry => `${entry.id}:${entry.place.images.map(image => image.link).join(',')}`)
    .join('|')

  useEffect(() => {
    if (!enabled || !activeId || places.length === 0) return
    const abort = new AbortController()
    void warmExcursionImages(places, activeId, {
      timeoutMs: 0,
      signal: abort.signal,
    })
    return () => abort.abort()
    // places берём актуальные при смене activeId / набора URL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, placesWarmKey, enabled])

  const activeIndex = places.findIndex(entry => entry.id === activeId)
  const active = activeIndex >= 0 ? places[activeIndex] : (places[0] ?? null)
  const resolvedFocusId =
    focusId && places.some(entry => entry.id === focusId) ? focusId : null
  const awayFromFocus = Boolean(resolvedFocusId) && resolvedFocusId !== activeId

  function browsePlace(placeId: string) {
    setActiveId(placeId)
  }

  return {
    activeId,
    browsePlace,
    active,
    activeIndex,
    resolvedFocusId,
    awayFromFocus,
  }
}
