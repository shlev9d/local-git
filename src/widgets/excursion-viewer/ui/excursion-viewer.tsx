import MyLocationOutlinedIcon from '@mui/icons-material/MyLocationOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Fab from '@mui/material/Fab'
import Typography from '@mui/material/Typography'
import { useEffect, useState, type ReactNode } from 'react'
import type { PlaceEntry } from '@entities/place/model'
import { PlaceSection } from '@widgets/place-section'
import { SideMenu } from '@widgets/side-menu'

type Props = {
  title: string
  subtitle?: string
  places: PlaceEntry[]
  routeMapUrl?: string | null
  menuFooter?: ReactNode
  /** Актуальная точка группы (маяк гида) */
  currentPlaceId?: string | null
}

export function ExcursionViewer({
  title,
  subtitle,
  places,
  routeMapUrl,
  menuFooter,
  currentPlaceId = null,
}: Props) {
  const [activeId, setActiveId] = useState(
    () => currentPlaceId && places.some((p) => p.id === currentPlaceId)
      ? currentPlaceId
      : (places[0]?.id ?? ''),
  )

  useEffect(() => {
    if (places.length === 0) {
      setActiveId('')
      return
    }
    if (!places.some((entry) => entry.id === activeId)) {
      const fallback =
        currentPlaceId && places.some((p) => p.id === currentPlaceId)
          ? currentPlaceId
          : places[0].id
      setActiveId(fallback)
    }
  }, [places, activeId, currentPlaceId])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeId])

  const activeIndex = places.findIndex((entry) => entry.id === activeId)
  const active =
    activeIndex >= 0 ? places[activeIndex] : (places[0] ?? null)

  const focusId =
    currentPlaceId && places.some((p) => p.id === currentPlaceId)
      ? currentPlaceId
      : null
  const awayFromFocus = Boolean(focusId) && focusId !== activeId

  function handleSelect(placeId: string) {
    setActiveId(placeId)
  }

  function jumpToFocus() {
    if (focusId) setActiveId(focusId)
  }

  const jumpControl = awayFromFocus ? (
    <Button
      variant="contained"
      color="secondary"
      fullWidth
      startIcon={<MyLocationOutlinedIcon />}
      onClick={jumpToFocus}
    >
      К актуальной точке
    </Button>
  ) : null

  return (
    <Container maxWidth="lg" sx={{ py: { xs: 3, md: 5 }, px: { xs: 2, md: 3 } }}>
      <Box sx={{ mb: { xs: 3, md: 4 }, maxWidth: 720 }}>
        <Typography
          variant="overline"
          color="secondary.main"
          sx={{ letterSpacing: '0.18em' }}
        >
          Авторская экскурсия
        </Typography>
        <Typography variant="h2" component="h1" sx={{ mt: 0.5, mb: 1.5 }}>
          {title || 'Без названия'}
        </Typography>
        {subtitle ? (
          <Typography
            variant="body1"
            color="text.secondary"
            sx={{ lineHeight: 1.7 }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 280px' },
          gap: { xs: 2, md: 4 },
          alignItems: 'start',
        }}
      >
        <Box component="main">
          {active ? (
            <PlaceSection
              id={active.id}
              place={active.place}
              index={activeIndex >= 0 ? activeIndex + 1 : 1}
            />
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
          footer={
            <>
              {jumpControl}
              {menuFooter}
            </>
          }
        />
      </Box>

      {awayFromFocus ? (
        <Fab
          color="secondary"
          variant="extended"
          onClick={jumpToFocus}
          aria-label="К актуальной точке"
          sx={{
            display: { xs: 'inline-flex', md: 'none' },
            position: 'fixed',
            left: 16,
            bottom: 16,
            zIndex: (t) => t.zIndex.speedDial,
          }}
        >
          <MyLocationOutlinedIcon sx={{ mr: 1 }} />
          Актуально
        </Fab>
      ) : null}
    </Container>
  )
}
