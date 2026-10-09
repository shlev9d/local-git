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
import type { PlaceEntry } from '../types'
import { placeAnchorId } from '../utils/places'

const ROUTE_MAP_URL =
  'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=%D0%BF%D0%BB%D0%BE%D1%89%D0%B0%D0%B4%D1%8C%20%D0%9B%D0%B5%D0%BD%D0%B8%D0%BD%D0%B0%2C%20%D0%93%D1%80%D0%BE%D0%B4%D0%BD%D0%BE&waypoints=%D0%9C%D0%BE%D1%81%D1%82%D0%BE%D0%B2%D0%B0%D1%8F%20%D1%83%D0%BB%D0%B8%D1%86%D0%B0%2C%2035%2C%20%D0%93%D1%80%D0%BE%D0%B4%D0%BD%D0%BE'

type Props = {
  places: PlaceEntry[]
}

function MenuContent({
  places,
  activeId,
  onNavigate,
}: {
  places: PlaceEntry[]
  activeId: string | null
  onNavigate: () => void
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
        {places.map(({ id, place }) => (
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
              primary={`${id}. ${place.title}`}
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

      <Button
        component="a"
        href={ROUTE_MAP_URL}
        target="_blank"
        rel="noopener noreferrer"
        variant="outlined"
        startIcon={<NearMeOutlinedIcon />}
        fullWidth
        sx={{ mt: 'auto' }}
      >
        Общий маршрут
      </Button>
    </Stack>
  )
}

export function SideMenu({ places }: Props) {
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
        <MenuContent places={places} activeId={activeId} onNavigate={() => undefined} />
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
          onNavigate={() => setMobileOpen(false)}
        />
      </Drawer>
    </>
  )
}
