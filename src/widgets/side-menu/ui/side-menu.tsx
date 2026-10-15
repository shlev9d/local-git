import MenuIcon from '@mui/icons-material/Menu'
import NearMeOutlinedIcon from '@mui/icons-material/NearMeOutlined'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useEffect, useState } from 'react'
import { placeAnchorId } from '@entities/place/lib'
import type { PlaceEntry } from '@entities/place/model'

type Props = {
  places: PlaceEntry[]
  /** Опциональная ссылка на общий маршрут (из данных экскурсии, не хардкод) */
  routeMapUrl?: string | null
}

function MenuContent({
  places,
  activeId,
  onNavigate,
  routeMapUrl,
}: {
  places: PlaceEntry[]
  activeId: string | null
  onNavigate: () => void
  routeMapUrl?: string | null
}) {
  return (
    <Stack sx={{ height: '100%', py: 2, px: 1.5 }} spacing={1}>
      <Typography
        variant="overline"
        sx={{ px: 1.5, letterSpacing: '0.16em', color: 'text.secondary' }}
      >
        Меню
      </Typography>

      <List dense sx={{ flex: 1, overflow: 'auto', py: 0 }}>
        {places.map(({ id, place }, index) => (
          <ListItemButton
            key={id}
            component="a"
            href={`#${placeAnchorId(id)}`}
            selected={activeId === id}
            onClick={onNavigate}
            sx={{
              borderRadius: 1.5,
              mb: 0.25,
              '&.Mui-selected': {
                bgcolor: 'primary.main',
                color: 'primary.contrastText',
                '&:hover': { bgcolor: 'primary.light' },
              },
            }}
          >
            <ListItemText
              primary={`${index + 1}. ${place.title || 'Точка'}`}
              slotProps={{
                primary: {
                  variant: 'body2',
                  noWrap: true,
                },
              }}
            />
          </ListItemButton>
        ))}
      </List>

      {routeMapUrl ? (
        <Button
          component="a"
          href={routeMapUrl}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<NearMeOutlinedIcon />}
          fullWidth
          sx={{ mt: 'auto' }}
        >
          Общий маршрут
        </Button>
      ) : null}
    </Stack>
  )
}

export function SideMenu({ places, routeMapUrl }: Props) {
  const [activeId, setActiveId] = useState<string | null>(places[0]?.id ?? null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    const nodes = places
      .map(({ id }) => document.getElementById(placeAnchorId(id)))
      .filter((node): node is HTMLElement => Boolean(node))

    if (nodes.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id.replace('place-', ''))
        }
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0.15, 0.4, 0.7],
      },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [places])

  return (
    <>
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'sticky',
          top: 24,
          alignSelf: 'flex-start',
          width: 280,
          maxHeight: 'calc(100vh - 48px)',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: 'background.paper',
          overflow: 'hidden',
        }}
      >
        <MenuContent
          places={places}
          activeId={activeId}
          routeMapUrl={routeMapUrl}
          onNavigate={() => undefined}
        />
      </Box>

      <IconButton
        onClick={() => setMobileOpen(true)}
        aria-label="Открыть меню"
        sx={{
          display: { xs: 'inline-flex', md: 'none' },
          position: 'fixed',
          right: 16,
          bottom: 16,
          zIndex: (t) => t.zIndex.speedDial,
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          boxShadow: 3,
          '&:hover': { bgcolor: 'primary.light' },
        }}
      >
        <MenuIcon />
      </IconButton>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        slotProps={{ paper: { sx: { width: 300 } } }}
      >
        <MenuContent
          places={places}
          activeId={activeId}
          routeMapUrl={routeMapUrl}
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>
    </>
  )
}
