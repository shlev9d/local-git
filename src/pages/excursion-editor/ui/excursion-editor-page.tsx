import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown'
import KeyboardArrowUpIcon from '@mui/icons-material/KeyboardArrowUp'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { createLocalDraft } from '@entities/excursion/lib'
import {
  getExcursion,
  saveExcursion,
  type Excursion,
} from '@entities/excursion/model'
import {
  assetUrl,
  createEmptyPlace,
  getSortedPlaces,
  nextPlaceId,
  nextSortOrder,
} from '@entities/place/lib'
import type { Place, PlaceImage, UsefulLink } from '@entities/place/model'
import {
  commitPendingImages,
  filesToPlaceImages,
} from '@features/upload-image/model'
import {
  estimateDataUrlBytes,
  formatBytes,
  isDataUrl,
} from '@shared/lib/compress-image'

export function ExcursionEditorPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return <MissingExcursion />
  }
  return <ExcursionEditorLoader key={id} id={id} />
}

function MissingExcursion() {
  return (
    <Container maxWidth="md" sx={{ py: 6 }}>
      <Alert severity="warning" sx={{ mb: 2 }}>
        Экскурсия не найдена.
      </Alert>
      <Button component={RouterLink} to="/cabinet" startIcon={<ArrowBackIcon />}>
        К списку
      </Button>
    </Container>
  )
}

function ExcursionEditorLoader({ id }: { id: string }) {
  const navigate = useNavigate()
  const isNew = id === 'new'
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [savedFlash, setSavedFlash] = useState(false)

  useEffect(() => {
    if (isNew) {
      setExcursion(createLocalDraft())
      setLoadError(false)
      setLoading(false)
      return
    }

    let cancelled = false
    void (async () => {
      setLoading(true)
      setLoadError(false)
      try {
        const found = await getExcursion(id)
        if (cancelled) return
        if (!found) {
          setLoadError(true)
          setExcursion(null)
        } else {
          setExcursion(structuredClone(found))
        }
      } catch {
        if (!cancelled) {
          setLoadError(true)
          setExcursion(null)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [id, isNew])

  useEffect(() => {
    if (!savedFlash) return
    const timer = window.setTimeout(() => setSavedFlash(false), 2000)
    return () => window.clearTimeout(timer)
  }, [savedFlash])

  if (loading) {
    return (
      <Box sx={{ minHeight: '40vh', display: 'grid', placeItems: 'center' }}>
        <CircularProgress size={32} />
      </Box>
    )
  }

  if (loadError || !excursion) {
    return <MissingExcursion />
  }

  return (
    <ExcursionEditor
      excursion={excursion}
      setExcursion={setExcursion}
      savedFlash={savedFlash}
      isNew={isNew}
      onSaved={(saved) => {
        setSavedFlash(true)
        if (isNew) {
          navigate(`/cabinet/excursions/${saved.id}`, { replace: true })
        }
      }}
      onCancel={() => navigate('/cabinet')}
    />
  )
}

type EditorProps = {
  excursion: Excursion
  setExcursion: Dispatch<SetStateAction<Excursion | null>>
  savedFlash: boolean
  isNew: boolean
  onSaved: (saved: Excursion) => void
  onCancel: () => void
}

function ExcursionEditor({
  excursion,
  setExcursion,
  savedFlash,
  isNew,
  onSaved,
  onCancel,
}: EditorProps) {
  const places = getSortedPlaces(excursion.places)
  const [uploadingPlaceId, setUploadingPlaceId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadErrorPlaceId, setUploadErrorPlaceId] = useState<string | null>(
    null,
  )
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadTargetRef = useRef<string | null>(null)

  function updateMeta(
    patch: Partial<Pick<Excursion, 'title' | 'durationMinutes' | 'routeMapUrl'>>,
  ) {
    setExcursion((prev) => (prev ? { ...prev, ...patch } : prev))
  }

  function updatePlace(placeId: string, patch: Partial<Place>) {
    setExcursion((prev) => {
      if (!prev) return prev
      const current = prev.places[placeId]
      if (!current) return prev
      return {
        ...prev,
        places: {
          ...prev.places,
          [placeId]: { ...current, ...patch },
        },
      }
    })
  }

  function addPlace() {
    setExcursion((prev) => {
      if (!prev) return prev
      const placeId = nextPlaceId()
      const sortOrder = nextSortOrder(prev.places)
      return {
        ...prev,
        places: {
          ...prev.places,
          [placeId]: createEmptyPlace(sortOrder),
        },
        placesCount: prev.placesCount + 1,
      }
    })
  }

  function removePlace(placeId: string) {
    setExcursion((prev) => {
      if (!prev) return prev
      if (Object.keys(prev.places).length <= 1) return prev
      const nextPlaces = { ...prev.places }
      delete nextPlaces[placeId]
      return {
        ...prev,
        places: nextPlaces,
        placesCount: Object.keys(nextPlaces).length,
      }
    })
  }

  function movePlace(placeId: string, direction: -1 | 1) {
    setExcursion((prev) => {
      if (!prev) return prev
      const ordered = getSortedPlaces(prev.places)
      const index = ordered.findIndex((item) => item.id === placeId)
      const swapIndex = index + direction
      if (index < 0 || swapIndex < 0 || swapIndex >= ordered.length) return prev

      const a = ordered[index]
      const b = ordered[swapIndex]
      const orderA = a.place.sortOrder
      const orderB = b.place.sortOrder

      return {
        ...prev,
        places: {
          ...prev.places,
          [a.id]: { ...a.place, sortOrder: orderB },
          [b.id]: { ...b.place, sortOrder: orderA },
        },
      }
    })
  }

  function openFilePicker(placeId: string) {
    uploadTargetRef.current = placeId
    setUploadError(null)
    setUploadErrorPlaceId(null)
    fileInputRef.current?.click()
  }

  async function handleFilesSelected(event: ChangeEvent<HTMLInputElement>) {
    const placeId = uploadTargetRef.current
    // Важно: скопировать File[] до очистки value — иначе FileList обнуляется.
    const selected = event.target.files
      ? Array.from(event.target.files)
      : []
    event.target.value = ''
    if (!placeId || selected.length === 0) return

    setUploadingPlaceId(placeId)
    setUploadError(null)
    setUploadErrorPlaceId(null)
    try {
      const added = await filesToPlaceImages(selected)
      setExcursion((prev) => {
        if (!prev) return prev
        const current = prev.places[placeId]
        if (!current) return prev
        return {
          ...prev,
          places: {
            ...prev.places,
            [placeId]: {
              ...current,
              images: [...current.images, ...added],
            },
          },
        }
      })
    } catch (error) {
      setUploadErrorPlaceId(placeId)
      setUploadError(
        error instanceof Error ? error.message : 'Не удалось загрузить фото',
      )
    } finally {
      setUploadingPlaceId(null)
      uploadTargetRef.current = null
    }
  }

  function updateImage(
    placeId: string,
    imageIndex: number,
    patch: Partial<PlaceImage>,
  ) {
    const images = [...(excursion.places[placeId]?.images ?? [])]
    images[imageIndex] = { ...images[imageIndex], ...patch }
    updatePlace(placeId, { images })
  }

  function removeImage(placeId: string, imageIndex: number) {
    const images = (excursion.places[placeId]?.images ?? []).filter(
      (_, i) => i !== imageIndex,
    )
    updatePlace(placeId, { images })
  }

  function addLink(placeId: string) {
    const links = excursion.places[placeId]?.links ?? []
    const nextId = links.reduce((max, item) => Math.max(max, item.id), 0) + 1
    updatePlace(placeId, {
      links: [...links, { id: nextId, title: '', link: '' }],
    })
  }

  function updateLink(
    placeId: string,
    linkIndex: number,
    patch: Partial<UsefulLink>,
  ) {
    const links = [...(excursion.places[placeId]?.links ?? [])]
    links[linkIndex] = { ...links[linkIndex], ...patch }
    updatePlace(placeId, { links })
  }

  function removeLink(placeId: string, linkIndex: number) {
    const links = (excursion.places[placeId]?.links ?? []).filter(
      (_, i) => i !== linkIndex,
    )
    updatePlace(placeId, { links })
  }

  async function handleSave() {
    setSaveError(null)
    setSaving(true)
    try {
      const withRemoteImages = await commitPendingImages(excursion)
      setExcursion(withRemoteImages)
      const saved = await saveExcursion(withRemoteImages)
      setExcursion(saved)
      onSaved(saved)
    } catch (e) {
      setSaveError(
        e instanceof Error
          ? e.message
          : 'Не удалось сохранить экскурсию. Попробуйте ещё раз.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 3, md: 5 }, pb: 10 }}>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={handleFilesSelected}
      />

      <Stack spacing={1} sx={{ mb: 3 }}>
        <Button
          component={RouterLink}
          to="/cabinet"
          startIcon={<ArrowBackIcon />}
          sx={{ alignSelf: 'flex-start' }}
        >
          К списку
        </Button>
        <Typography variant="overline" color="secondary.main">
          {isNew ? 'Новая экскурсия' : 'Редактирование'}
        </Typography>
        <Typography variant="h3" component="h1">
          {excursion.title || 'Без названия'}
        </Typography>
      </Stack>

      {savedFlash ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          Сохранено
        </Alert>
      ) : null}
      {uploadError ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setUploadError(null)}>
          {uploadError}
        </Alert>
      ) : null}
      {saveError ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
          {saveError}
        </Alert>
      ) : null}

      <Stack spacing={2} sx={{ mb: 4 }}>
        <TextField
          label="Название экскурсии"
          value={excursion.title}
          onChange={(e) => updateMeta({ title: e.target.value })}
          fullWidth
        />
        <TextField
          label="Общее время, минуты"
          type="number"
          value={excursion.durationMinutes}
          onChange={(e) =>
            updateMeta({
              durationMinutes: Math.max(1, Number(e.target.value) || 1),
            })
          }
          slotProps={{ htmlInput: { min: 1 } }}
          helperText="Для напоминания за 30 минут до конца (в следующей итерации)"
          sx={{ maxWidth: 280 }}
        />
        <TextField
          label="Общий маршрут (ссылка)"
          value={excursion.routeMapUrl}
          onChange={(e) => updateMeta({ routeMapUrl: e.target.value })}
          fullWidth
          placeholder="https://yandex.ru/maps/…"
          helperText="Кнопка «Общий маршрут» в меню посетителя; пусто — скрыта"
        />
      </Stack>

      <Stack
        direction="row"
        sx={{
          mb: 2,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Typography variant="h5" component="h2">
          Точки маршрута
        </Typography>
        <Button variant="outlined" onClick={addPlace}>
          Добавить точку
        </Button>
      </Stack>

      <Stack spacing={3} divider={<Divider />}>
        {places.map(({ id: placeId, place }, index) => (
          <Box key={placeId} sx={{ py: 1 }}>
            <Stack
              direction="row"
              sx={{
                mb: 2,
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="h6">Точка {index + 1}</Typography>
              <Stack direction="row" spacing={0.5}>
                <IconButton
                  aria-label="Выше"
                  size="small"
                  disabled={index === 0}
                  onClick={() => movePlace(placeId, -1)}
                >
                  <KeyboardArrowUpIcon />
                </IconButton>
                <IconButton
                  aria-label="Ниже"
                  size="small"
                  disabled={index === places.length - 1}
                  onClick={() => movePlace(placeId, 1)}
                >
                  <KeyboardArrowDownIcon />
                </IconButton>
                <IconButton
                  aria-label="Удалить точку"
                  size="small"
                  color="inherit"
                  disabled={places.length <= 1}
                  onClick={() => removePlace(placeId)}
                >
                  <DeleteOutlinedIcon />
                </IconButton>
              </Stack>
            </Stack>

            <Stack spacing={2}>
              <TextField
                label="Название"
                value={place.title}
                onChange={(e) => updatePlace(placeId, { title: e.target.value })}
                fullWidth
              />
              <TextField
                label="Ссылка на карту"
                value={place.link}
                onChange={(e) => updatePlace(placeId, { link: e.target.value })}
                fullWidth
              />
              <TextField
                label="Описание"
                value={place.description ?? ''}
                onChange={(e) =>
                  updatePlace(placeId, {
                    description: e.target.value.trim() ? e.target.value : null,
                  })
                }
                fullWidth
                multiline
                minRows={3}
              />
              <TextField
                label="Подсказки гиду"
                value={place.hints}
                onChange={(e) =>
                  updatePlace(placeId, { hints: e.target.value })
                }
                fullWidth
                multiline
                minRows={3}
                helperText="Видно только на экране гида при запуске; посетителю не показывается"
              />

              <Box>
                <Stack
                  direction="row"
                  sx={{
                    mb: 1,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 1,
                  }}
                >
                  <Box>
                    <Typography variant="subtitle2">Фото</Typography>
                    <Typography variant="caption" color="text.secondary">
                      С ПК: сжатие до ~1280px; на сервер — только после
                      «Сохранить»
                    </Typography>
                  </Box>
                  <Button
                    size="small"
                    startIcon={
                      uploadingPlaceId === placeId ? (
                        <CircularProgress size={16} color="inherit" />
                      ) : (
                        <UploadFileIcon />
                      )
                    }
                    disabled={uploadingPlaceId !== null || saving}
                    onClick={() => openFilePicker(placeId)}
                  >
                    {uploadingPlaceId === placeId ? 'Сжатие…' : 'Добавить'}
                  </Button>
                </Stack>
                {uploadError && uploadErrorPlaceId === placeId ? (
                  <Alert
                    severity="error"
                    sx={{ mb: 1.5 }}
                    onClose={() => {
                      setUploadError(null)
                      setUploadErrorPlaceId(null)
                    }}
                  >
                    {uploadError}
                  </Alert>
                ) : null}
                <Stack spacing={1.5}>
                  {place.images.map((image, imageIndex) => (
                    <Stack
                      key={imageIndex}
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      sx={{ alignItems: { sm: 'center' } }}
                    >
                      {image.link ? (
                        <Box
                          component="img"
                          src={assetUrl(image.link)}
                          alt={image.title || 'Превью'}
                          sx={{
                            width: 96,
                            height: 72,
                            objectFit: 'cover',
                            borderRadius: 1,
                            bgcolor: 'action.hover',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <Box
                          sx={{
                            width: 96,
                            height: 72,
                            borderRadius: 1,
                            bgcolor: 'action.hover',
                            flexShrink: 0,
                          }}
                        />
                      )}
                      <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
                        <TextField
                          label="Подпись"
                          value={image.title}
                          onChange={(e) =>
                            updateImage(placeId, imageIndex, {
                              title: e.target.value,
                            })
                          }
                          fullWidth
                          size="small"
                        />
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ wordBreak: 'break-all' }}
                        >
                          {isDataUrl(image.link)
                            ? `Черновик · ${formatBytes(estimateDataUrlBytes(image.link))}`
                            : image.link
                              ? 'В Storage'
                              : 'Нет файла'}
                        </Typography>
                      </Stack>
                      <IconButton
                        aria-label="Удалить фото"
                        onClick={() => removeImage(placeId, imageIndex)}
                      >
                        <DeleteOutlinedIcon />
                      </IconButton>
                    </Stack>
                  ))}
                  {place.images.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      Нет фото — нажмите «Загрузить»
                    </Typography>
                  ) : null}
                </Stack>
              </Box>

              <Box>
                <Stack
                  direction="row"
                  sx={{
                    mb: 1,
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Typography variant="subtitle2">Полезные ссылки</Typography>
                  <Button size="small" onClick={() => addLink(placeId)}>
                    Добавить ссылку
                  </Button>
                </Stack>
                <Stack spacing={1.5}>
                  {place.links.map((link, linkIndex) => (
                    <Stack
                      key={link.id}
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1}
                      sx={{ alignItems: { sm: 'flex-start' } }}
                    >
                      <TextField
                        label="Название"
                        value={link.title}
                        onChange={(e) =>
                          updateLink(placeId, linkIndex, {
                            title: e.target.value,
                          })
                        }
                        fullWidth
                        size="small"
                      />
                      <TextField
                        label="URL"
                        value={link.link}
                        onChange={(e) =>
                          updateLink(placeId, linkIndex, {
                            link: e.target.value,
                          })
                        }
                        fullWidth
                        size="small"
                      />
                      <IconButton
                        aria-label="Удалить ссылку"
                        onClick={() => removeLink(placeId, linkIndex)}
                      >
                        <DeleteOutlinedIcon />
                      </IconButton>
                    </Stack>
                  ))}
                  {place.links.length === 0 ? (
                    <Typography variant="body2" color="text.secondary">
                      Нет ссылок
                    </Typography>
                  ) : null}
                </Stack>
              </Box>
            </Stack>
          </Box>
        ))}
      </Stack>

      <Box
        sx={{
          position: 'sticky',
          bottom: 0,
          mt: 4,
          py: 2,
          bgcolor: 'background.default',
          borderTop: 1,
          borderColor: 'divider',
          display: 'flex',
          gap: 1.5,
        }}
      >
        <Button
          variant="contained"
          size="large"
          disabled={saving || uploadingPlaceId !== null}
          startIcon={
            saving ? <CircularProgress size={18} color="inherit" /> : undefined
          }
          onClick={() => void handleSave()}
        >
          {saving ? 'Сохранение…' : 'Сохранить'}
        </Button>
        <Button size="large" onClick={onCancel} disabled={saving}>
          Отмена
        </Button>
      </Box>
    </Container>
  )
}
