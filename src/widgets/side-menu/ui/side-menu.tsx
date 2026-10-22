import MenuIcon from '@mui/icons-material/Menu'
import NearMeOutlinedIcon from '@mui/icons-material/NearMeOutlined'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import QrCode2Icon from '@mui/icons-material/QrCode2'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState, type ReactNode } from 'react'
import type { PlaceEntry } from '@entities/place/model'
import { useHistoryOverlay } from '@shared/lib/history-overlay'
import { MOBILE_FAB_BOTTOM_PX, MOBILE_FAB_INSET_PX, SIDE_MENU_WIDTH_PX } from '../lib'

type Props = {
  places: PlaceEntry[]
  /** Точка, которую пользователь сейчас смотрит */
  activeId: string
  onSelect: (placeId: string) => void
  /** Маяк группы (актуальная точка гида); подсветка в меню */
  focusId?: string | null
  routeMapUrl?: string | null
  /** Ссылка на карту текущей точки — иконка рядом с бургером (мобилка) */
  mapHref?: string | null
  mapLabel?: string
  footer?: ReactNode
  /** QR рядом с бургером (мобилка) и в сайдбаре (десктоп) */
  onQrClick?: () => void
  /** Галерея текущей точки (режим планшета гида) */
  onGalleryClick?: () => void
}

/** medium (40px) + spacing 1 → слот 48px; см. `mobileFabClearancePr` */
const fabSx = {
  bgcolor: 'primary.main',
  color: 'primary.contrastText',
  boxShadow: 3,
  '&:hover': { bgcolor: 'primary.light' },
} as const

const FAB_SIZE = 'medium' as const

function MenuContent({
  places,
  activeId,
  focusId,
  onSelect,
  onNavigate,
  routeMapUrl,
  mapHref,
  mapLabel,
  footer,
}: {
  places: PlaceEntry[]
  activeId: string
  focusId?: string | null
  onSelect: (placeId: string) => void
  onNavigate: () => void
  routeMapUrl?: string | null
  mapHref?: string | null
  mapLabel?: string
  footer?: ReactNode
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
        {places.map(({ id, place }, index) => {
          const isViewing = activeId === id
          const isFocus = Boolean(focusId) && focusId === id
          // Маяк отдельно от «смотрю» — хром маяка только если смотрим другую точку
          const showFocusMark = isFocus && !isViewing
          return (
            <ListItemButton
              key={id}
              selected={isViewing}
              onClick={() => {
                onSelect(id)
                onNavigate()
              }}
              sx={{
                borderRadius: 1.5,
                mb: 0.25,
                borderLeft: 3,
                borderColor: showFocusMark ? 'secondary.main' : 'transparent',
                pl: 1.25,
                '&.Mui-selected': {
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  '&:hover': { bgcolor: 'primary.light' },
                },
                ...(showFocusMark
                  ? {
                      bgcolor: 'action.selected',
                    }
                  : null),
              }}
            >
              <ListItemText
                primary={`${index + 1}. ${place.title || 'Точка'}`}
                secondary={showFocusMark ? 'сейчас группа' : undefined}
                slotProps={{
                  primary: {
                    variant: 'body2',
                    noWrap: true,
                    sx: { minWidth: 0 },
                  },
                  secondary: {
                    variant: 'caption',
                    sx: { color: 'secondary.main' },
                  },
                }}
                sx={{ minWidth: 0 }}
              />
              {showFocusMark ? (
                <PlaceOutlinedIcon
                  sx={{ ml: 0.5, color: 'secondary.main' }}
                />
              ) : null}
            </ListItemButton>
          )
        })}
      </List>

      <Stack spacing={1} sx={{ mt: 'auto' }}>
        {footer}
        {mapHref ? (
          <Button
            component="a"
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            startIcon={<NearMeOutlinedIcon />}
            fullWidth
            aria-label={mapLabel}
          >
            Точка на карте
          </Button>
        ) : null}
        {routeMapUrl ? (
          <Button
            component="a"
            href={routeMapUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="outlined"
            startIcon={<NearMeOutlinedIcon />}
            fullWidth
          >
            Общий маршрут
          </Button>
        ) : null}
      </Stack>
    </Stack>
  )
}

export function SideMenu({
  places,
  activeId,
  onSelect,
  focusId = null,
  routeMapUrl,
  mapHref = null,
  mapLabel = 'Открыть на карте',
  footer,
  onQrClick,
  onGalleryClick,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false)
  useHistoryOverlay(mobileOpen, () => setMobileOpen(false))

  const closeMenu = () => setMobileOpen(false)

  /** Сначала закрыть Drawer — в history не копим меню+QR/галерею/отзыв. */
  const openQr = () => {
    closeMenu()
    onQrClick?.()
  }

  const openGallery = () => {
    closeMenu()
    onGalleryClick?.()
  }

  const desktopFooter = (
    <>
      {onGalleryClick ? (
        <Button
          variant="outlined"
          startIcon={<PhotoLibraryOutlinedIcon />}
          fullWidth
          onClick={openGallery}
        >
          Фото точки
        </Button>
      ) : null}
      {onQrClick ? (
        <Button variant="contained" startIcon={<QrCode2Icon />} fullWidth onClick={openQr}>
          QR посетителям
        </Button>
      ) : null}
      {footer}
    </>
  )

  const mobileFooter = footer ? <Box onClick={closeMenu}>{footer}</Box> : null

  return (
    <>
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'sticky',
          top: 24,
          alignSelf: 'flex-start',
          width: SIDE_MENU_WIDTH_PX,
          maxHeight: 'calc(100dvh - 48px)',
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
          focusId={focusId}
          onSelect={onSelect}
          routeMapUrl={routeMapUrl}
          mapHref={mapHref}
          mapLabel={mapLabel}
          footer={desktopFooter}
          onNavigate={() => undefined}
        />
      </Box>

      <Stack
        direction="row"
        spacing={1}
        sx={{
          display: { xs: 'flex', md: 'none' },
          position: 'fixed',
          right: MOBILE_FAB_INSET_PX,
          bottom: MOBILE_FAB_BOTTOM_PX,
          zIndex: t => t.zIndex.speedDial,
        }}
      >
        {mapHref ? (
          <IconButton
            component="a"
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={mapLabel}
            size={FAB_SIZE}
            sx={fabSx}
          >
            <NearMeOutlinedIcon />
          </IconButton>
        ) : null}
        {onGalleryClick ? (
          <IconButton onClick={openGallery} aria-label="Фото точки" size={FAB_SIZE} sx={fabSx}>
            <PhotoLibraryOutlinedIcon />
          </IconButton>
        ) : null}
        {onQrClick ? (
          <IconButton onClick={openQr} aria-label="QR посетителям" size={FAB_SIZE} sx={fabSx}>
            <QrCode2Icon />
          </IconButton>
        ) : null}
        <IconButton
          onClick={() => setMobileOpen(true)}
          aria-label="Открыть меню"
          size={FAB_SIZE}
          sx={fabSx}
        >
          <MenuIcon />
        </IconButton>
      </Stack>

      <Drawer
        anchor="right"
        open={mobileOpen}
        onClose={closeMenu}
        slotProps={{ paper: { sx: { width: 300 } } }}
      >
        <MenuContent
          places={places}
          activeId={activeId}
          focusId={focusId}
          onSelect={onSelect}
          routeMapUrl={routeMapUrl}
          mapHref={mapHref}
          mapLabel={mapLabel}
          footer={mobileFooter}
          onNavigate={closeMenu}
        />
      </Drawer>
    </>
  )
}
