import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useRef, type ReactNode } from 'react'
import { isExternalUrl, usePlaceBrowser } from '@entities/place/lib'
import type { PlaceEntry } from '@entities/place/model'
import { PageShell } from '@shared/ui/page-shell'
import { PlaceSection } from '@widgets/place-section'
import {
  countMobileFabs,
  mobileFabClearancePb,
  mobileFabClearancePr,
  SideMenu,
  SideMenuLayout,
} from '@widgets/side-menu'

type Props = {
  places: PlaceEntry[]
  routeMapUrl?: string | null
  menuFooter?: ReactNode
  /** Актуальная точка группы (маяк гида) */
  currentPlaceId?: string | null
}

export function ExcursionViewer({ places, routeMapUrl, menuFooter, currentPlaceId = null }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const {
    browsePlace,
    active,
    activeIndex,
    resolvedFocusId,
    awayFromFocus,
  } = usePlaceBrowser({
    places,
    focusId: currentPlaceId,
    scrollRef,
  })

  const placeNumber = activeIndex >= 0 ? activeIndex + 1 : 1

  const mapHref = active?.place.link
    ? isExternalUrl(active.place.link)
      ? active.place.link
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(active.place.link)}`
    : null

  const mobileFabCount = countMobileFabs({ map: Boolean(mapHref) })

  return (
    <PageShell
      maxWidth="lg"
      contentRef={scrollRef}
      contentSx={{ pb: { xs: mobileFabClearancePb(mobileFabCount), md: 0 } }}
      header={
        active ? (
          <Typography
            variant="overline"
            color="secondary.main"
            id={`place-title-${active.id}`}
            noWrap
            sx={{ letterSpacing: '0.12em', pb: 1, display: 'block' }}
          >
            Точка {placeNumber} - {active.place.title || 'Точка'}
          </Typography>
        ) : null
      }
      footer={
        awayFromFocus ? (
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              pr: { xs: mobileFabClearancePr(mobileFabCount), md: 0 },
              alignItems: 'center',
            }}
          >
            <Button
              variant="outlined"
              onClick={() => resolvedFocusId && browsePlace(resolvedFocusId)}
            >
              К актуальной точке
            </Button>
          </Stack>
        ) : null
      }
    >
      <SideMenuLayout
        mainSx={{ maxWidth: 720 }}
        menu={
          <SideMenu
            places={places}
            activeId={active?.id ?? ''}
            focusId={resolvedFocusId}
            onSelect={browsePlace}
            routeMapUrl={routeMapUrl}
            mapHref={mapHref}
            mapLabel={active ? `Открыть на карте: ${active.place.title}` : 'Открыть на карте'}
            footer={menuFooter}
          />
        }
      >
        {active ? (
          <PlaceSection id={active.id} place={active.place} />
        ) : (
          <Typography color="text.secondary">Нет точек маршрута.</Typography>
        )}
      </SideMenuLayout>
    </PageShell>
  )
}
