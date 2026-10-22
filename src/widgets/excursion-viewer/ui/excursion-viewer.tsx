import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { isExternalUrl, warmExcursionImages } from '@entities/place/lib'
import type { PlaceEntry } from '@entities/place/model'
import { hideScrollbarSx } from '@shared/lib/hide-scrollbar'
import { PlaceSection } from '@widgets/place-section'
import { SideMenu } from '@widgets/side-menu'

type Props = {
  places: PlaceEntry[]
  routeMapUrl?: string | null
  menuFooter?: ReactNode
  /** Актуальная точка группы (маяк гида) */
  currentPlaceId?: string | null
}

export function ExcursionViewer({ places, routeMapUrl, menuFooter, currentPlaceId = null }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(() =>
    currentPlaceId && places.some(p => p.id === currentPlaceId) ? currentPlaceId : (places[0]?.id ?? ''),
  )

  useEffect(() => {
    if (places.length === 0) {
      setActiveId('')
      return
    }
    if (!places.some(entry => entry.id === activeId)) {
      const fallback = currentPlaceId && places.some(p => p.id === currentPlaceId) ? currentPlaceId : places[0].id
      setActiveId(fallback)
    }
  }, [places, activeId, currentPlaceId])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeId])

  const placesWarmKey = places
    .map((entry) => `${entry.id}:${entry.place.images.map((image) => image.link).join(',')}`)
    .join('|')

  /** При смене точки догреваем её фото (+ дальше по маршруту) из кэша/сети. */
  useEffect(() => {
    if (!activeId || places.length === 0) return
    const abort = new AbortController()
    void warmExcursionImages(places, activeId, {
      timeoutMs: 0,
      signal: abort.signal,
    })
    return () => abort.abort()
    // places берём актуальные при смене activeId / набора URL
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, placesWarmKey])

  const activeIndex = places.findIndex(entry => entry.id === activeId)
  const active = activeIndex >= 0 ? places[activeIndex] : (places[0] ?? null)
  const placeNumber = activeIndex >= 0 ? activeIndex + 1 : 1

  const focusId = currentPlaceId && places.some(p => p.id === currentPlaceId) ? currentPlaceId : null
  const awayFromFocus = Boolean(focusId) && focusId !== activeId

  function handleSelect(placeId: string) {
    setActiveId(placeId)
  }

  const mapHref = active?.place.link
    ? isExternalUrl(active.place.link)
      ? active.place.link
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(active.place.link)}`
    : null

  return (
    <Container
      maxWidth="lg"
      sx={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        pt: { xs: 2, md: 3 },
        pb: { xs: 2, md: 3 },
        px: { xs: 2, md: 3 },
        overflow: 'hidden',
      }}
    >
      <Box sx={{ flexShrink: 0, pb: 1 }}>
        {active ? (
          <Typography
            variant="overline"
            color="secondary.main"
            id={`place-title-${active.id}`}
            sx={{ letterSpacing: '0.12em' }}
          >
            Точка {placeNumber} - {active.place.title || 'Точка'}
          </Typography>
        ) : null}
      </Box>

      <Box
        ref={scrollRef}
        sx={{
          flex: 1,
          minHeight: 0,
          overflow: 'auto',
          // место под карту + бургер на телефоне
          pb: { xs: 10, md: 0 },
          ...hideScrollbarSx,
        }}
      >
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
            gap: { xs: 2, md: 4 },
            alignItems: 'start',
          }}
        >
          <Box sx={{ maxWidth: 720 }}>
            {active ? (
              <PlaceSection id={active.id} place={active.place} />
            ) : (
              <Typography color="text.secondary">Нет точек маршрута.</Typography>
            )}
          </Box>

          <SideMenu
            places={places}
            activeId={active?.id ?? ''}
            focusId={focusId}
            onSelect={handleSelect}
            routeMapUrl={routeMapUrl}
            mapHref={mapHref}
            mapLabel={active ? `Открыть на карте: ${active.place.title}` : 'Открыть на карте'}
            footer={menuFooter}
          />
        </Box>
      </Box>

      {awayFromFocus ? (
        <Stack
          direction="row"
          spacing={1.5}
          sx={{
            flexShrink: 0,
            pt: 2,
            // карта (если есть) + бургер; 48 ≈ FAB+gap, +16 под right inset
            pr: { xs: mapHref ? `${16 + 2 * 48}px` : `${16 + 48}px`, md: 0 },
            alignItems: 'center',
          }}
        >
          <Button variant="outlined" onClick={() => focusId && handleSelect(focusId)}>
            К актуальной точке
          </Button>
        </Stack>
      ) : null}
    </Container>
  )
}
