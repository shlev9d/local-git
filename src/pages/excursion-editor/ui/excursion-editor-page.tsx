import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import CheckOutlinedIcon from '@mui/icons-material/CheckOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Container from '@mui/material/Container'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { createLocalDraft } from '@entities/excursion/lib'
import { getExcursion, saveExcursion, type Excursion } from '@entities/excursion/model'
import { assetUrl, createEmptyPlace, getSortedPlaces, nextPlaceId, nextSortOrder } from '@entities/place/lib'
import type { Place, PlaceImage, UsefulLink } from '@entities/place/model'
import { commitPendingImages, filesToPlaceImages } from '@features/upload-image/model'
import { FormInput } from '@shared/ui/form-input'
import { FormSelect } from '@shared/ui/form-select'

export function ExcursionEditorPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return <MissingExcursion />
  }
  return <ExcursionEditorLoader key={id} id={id} />
}

function MissingExcursion() {
  return (
    <Container maxWidth='md' sx={{ py: 6 }}>
      <Alert severity='warning' sx={{ mb: 2 }}>
        Экскурсия не найдена.
      </Alert>
      <Button component={RouterLink} to='/cabinet' startIcon={<ArrowBackIcon />}>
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
      onSaved={saved => {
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

function ExcursionEditor({ excursion, setExcursion, savedFlash, isNew, onSaved, onCancel }: EditorProps) {
  const places = getSortedPlaces(excursion.places)
  const [expandedPlaceId, setExpandedPlaceId] = useState<string | null>(null)
  const [uploadingPlaceId, setUploadingPlaceId] = useState<string | null>(null)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadErrorPlaceId, setUploadErrorPlaceId] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  /** `${placeId}:${linkId}` — какая ссылка сейчас в режиме правки полей */
  const [editingLinkKey, setEditingLinkKey] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadTargetRef = useRef<string | null>(null)

  function linkEditKey(placeId: string, linkId: number) {
    return `${placeId}:${linkId}`
  }

  function updateMeta(patch: Partial<Pick<Excursion, 'title' | 'durationMinutes' | 'routeMapUrl'>>) {
    setExcursion(prev => (prev ? { ...prev, ...patch } : prev))
  }

  function updatePlace(placeId: string, patch: Partial<Place>) {
    setExcursion(prev => {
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
    const placeId = nextPlaceId()
    setExcursion(prev => {
      if (!prev) return prev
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
    setExpandedPlaceId(placeId)
  }

  function removePlace(placeId: string) {
    setExcursion(prev => {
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
    setExpandedPlaceId(prev => (prev === placeId ? null : prev))
  }

  /** Переставить точку на позицию `toIndex` (0-based) и перенумеровать sortOrder. */
  function reorderPlace(placeId: string, toIndex: number) {
    setExcursion(prev => {
      if (!prev) return prev
      const ordered = getSortedPlaces(prev.places)
      const fromIndex = ordered.findIndex(item => item.id === placeId)
      if (fromIndex < 0 || toIndex < 0 || toIndex >= ordered.length || fromIndex === toIndex) {
        return prev
      }

      const nextOrdered = [...ordered]
      const [moved] = nextOrdered.splice(fromIndex, 1)
      nextOrdered.splice(toIndex, 0, moved)

      const nextPlaces = { ...prev.places }
      nextOrdered.forEach((entry, index) => {
        nextPlaces[entry.id] = { ...entry.place, sortOrder: index }
      })

      return { ...prev, places: nextPlaces }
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
    const selected = event.target.files ? Array.from(event.target.files) : []
    event.target.value = ''
    if (!placeId || selected.length === 0) return

    setUploadingPlaceId(placeId)
    setUploadError(null)
    setUploadErrorPlaceId(null)
    try {
      const added = await filesToPlaceImages(selected)
      setExcursion(prev => {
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
      setUploadError(error instanceof Error ? error.message : 'Не удалось загрузить фото')
    } finally {
      setUploadingPlaceId(null)
      uploadTargetRef.current = null
    }
  }

  function updateImage(placeId: string, imageIndex: number, patch: Partial<PlaceImage>) {
    const images = [...(excursion.places[placeId]?.images ?? [])]
    images[imageIndex] = { ...images[imageIndex], ...patch }
    updatePlace(placeId, { images })
  }

  function removeImage(placeId: string, imageIndex: number) {
    const images = (excursion.places[placeId]?.images ?? []).filter((_, i) => i !== imageIndex)
    updatePlace(placeId, { images })
  }

  function addLink(placeId: string) {
    const links = excursion.places[placeId]?.links ?? []
    const nextId = links.reduce((max, item) => Math.max(max, item.id), 0) + 1
    updatePlace(placeId, {
      links: [...links, { id: nextId, title: '', link: '' }],
    })
    setEditingLinkKey(linkEditKey(placeId, nextId))
  }

  function updateLink(placeId: string, linkIndex: number, patch: Partial<UsefulLink>) {
    const links = [...(excursion.places[placeId]?.links ?? [])]
    links[linkIndex] = { ...links[linkIndex], ...patch }
    updatePlace(placeId, { links })
  }

  function removeLink(placeId: string, linkIndex: number) {
    const links = excursion.places[placeId]?.links ?? []
    const removed = links[linkIndex]
    updatePlace(placeId, { links: links.filter((_, i) => i !== linkIndex) })
    if (removed && editingLinkKey === linkEditKey(placeId, removed.id)) {
      setEditingLinkKey(null)
    }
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
      setSaveError(e instanceof Error ? e.message : 'Не удалось сохранить экскурсию. Попробуйте ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void handleSave()
  }

  return (
    <Container maxWidth='md' sx={{ pt: { xs: 3, md: 5 }, pb: { xs: 8, md: 10 } }}>
      <input ref={fileInputRef} type='file' accept='image/*' multiple hidden onChange={handleFilesSelected} />

      <Stack spacing={1} sx={{ mb: 3 }} direction='row'>
        <Button component={RouterLink} to='/cabinet' sx={{ alignSelf: 'flex-start' }} variant='outlined'>
          <ArrowBackIcon />
        </Button>
        <Typography variant='overline' color='secondary.main'>
          {isNew ? 'Новая экскурсия' : 'Редактирование'}
        </Typography>
      </Stack>

      {savedFlash && (
        <Alert severity='success' sx={{ mb: 2 }}>
          Сохранено
        </Alert>
      )}
      {uploadError && (
        <Alert severity='error' sx={{ mb: 2 }} onClose={() => setUploadError(null)}>
          {uploadError}
        </Alert>
      )}
      {saveError && (
        <Alert severity='error' sx={{ mb: 2 }} onClose={() => setSaveError(null)}>
          {saveError}
        </Alert>
      )}

      <Box component='form' id='excursion-editor-form' onSubmit={handleSubmit}>
        <Stack spacing={1} sx={{ mb: 3 }}>
          <FormInput
            label='Название экскурсии'
            required
            value={excursion.title}
            onChange={e => updateMeta({ title: e.target.value })}
            placeholder='Введите название экскурсии'
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <FormInput
              label='Общее время, минуты'
              required
              value={excursion.durationMinutes}
              onChange={e => updateMeta({ durationMinutes: Math.max(1, Number(e.target.value) || 1) })}
              placeholder='Введите общее время, минуты'
              type='number'
              inputProps={{ min: 1 }}
              helperText='Для напоминания за 30 минут до конца'
            />
            <FormInput
              label='Общий маршрут (ссылка)'
              value={excursion.routeMapUrl}
              onChange={e => updateMeta({ routeMapUrl: e.target.value })}
              placeholder='https://yandex.ru/maps/…'
              helperText='Кнопка «Общий маршрут» в меню посетителя'
            />
          </Stack>
        </Stack>

        <Stack
          direction='row'
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography component='h2'>Точки маршрута</Typography>
          <Button variant='outlined' onClick={addPlace}>
            Добавить точку
          </Button>
        </Stack>

        <Stack spacing={1} sx={{ mt: 1 }}>
          {places.map(({ id: placeId, place }, index) => {
            const placeTitle = place.title.trim() || `Точка ${index + 1}`
            const isExpanded = expandedPlaceId === placeId

            return (
              <Accordion
                key={placeId}
                disableGutters
                elevation={0}
                expanded={isExpanded}
                onChange={(_, expanded) => setExpandedPlaceId(expanded ? placeId : null)}
                sx={{
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  '&:before': { display: 'none' },
                  overflow: 'hidden',
                }}
              >
                <AccordionSummary
                  expandIcon={<ExpandMoreIcon />}
                  sx={{
                    px: 1.5,
                    flexDirection: 'row-reverse',
                    gap: 1,
                    '& .MuiAccordionSummary-content': {
                      my: 1,
                      alignItems: 'center',
                      gap: 1,
                      minWidth: 0,
                    },
                  }}
                >
                  <Typography sx={{ flex: 1, minWidth: 0 }} noWrap>
                    {placeTitle}
                  </Typography>
                  <FormSelect
                    value={index + 1}
                    onChange={e => reorderPlace(placeId, Number(e.target.value) - 1)}
                    onClick={e => e.stopPropagation()}
                    onMouseDown={e => e.stopPropagation()}
                    onFocus={e => e.stopPropagation()}
                    fullWidth={false}
                    aria-label='Позиция в очереди'
                    sx={{ width: 88, flexShrink: 0 }}
                  >
                    {places.map((_, optionIndex) => (
                      <MenuItem key={optionIndex} value={optionIndex + 1}>
                        {optionIndex + 1}
                      </MenuItem>
                    ))}
                  </FormSelect>
                  <IconButton
                    aria-label='Удалить точку'
                    color='inherit'
                    disabled={places.length <= 1}
                    onClick={e => {
                      e.stopPropagation()
                      removePlace(placeId)
                    }}
                    onMouseDown={e => e.stopPropagation()}
                    sx={{ flexShrink: 0 }}
                  >
                    <DeleteOutlinedIcon />
                  </IconButton>
                </AccordionSummary>
                <Divider sx={{ mx: -1.5, width: 'auto' }} />
                <AccordionDetails sx={{ px: 1 }}>
                  <Stack spacing={1}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                      <FormInput
                        label='Название'
                        value={place.title}
                        onChange={e => updatePlace(placeId, { title: e.target.value })}
                        fullWidth
                      />
                      <FormInput
                        label='Ссылка на карту'
                        value={place.link}
                        onChange={e => updatePlace(placeId, { link: e.target.value })}
                        fullWidth
                      />
                    </Stack>

                    <FormInput
                      label='Описание'
                      value={place.description ?? ''}
                      onChange={e =>
                        updatePlace(placeId, {
                          description: e.target.value.trim() ? e.target.value : null,
                        })
                      }
                      fullWidth
                      multiline
                      minRows={3}
                      maxRows={10}
                    />
                    <FormInput
                      label='Подсказки гиду'
                      value={place.hints}
                      onChange={e => updatePlace(placeId, { hints: e.target.value })}
                      fullWidth
                      multiline
                      minRows={3}
                      maxRows={10}
                      helperText='Видно только на экране гида при запуске'
                    />
                    <Box>
                      <Divider sx={{ mx: -1 }} />
                    </Box>
                    <Stack spacing={1}>
                      <Typography variant='subtitle2' sx={{ mb: 1 }}>
                        Фото
                      </Typography>

                      {uploadError && uploadErrorPlaceId === placeId ? (
                        <Alert
                          severity='error'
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
                          <Stack key={imageIndex} direction='row' spacing={1} sx={{ alignItems: 'center' }}>
                            {image.link ? (
                              <Box
                                component='img'
                                src={assetUrl(image.link)}
                                alt={image.title || 'Превью'}
                                sx={{
                                  width: 40,
                                  height: 40,
                                  objectFit: 'cover',
                                  borderRadius: 1,
                                  bgcolor: 'action.hover',
                                  flexShrink: 0,
                                }}
                              />
                            ) : (
                              <Box
                                sx={{
                                  width: 40,
                                  height: 40,
                                  borderRadius: 1,
                                  bgcolor: 'action.hover',
                                  flexShrink: 0,
                                }}
                              />
                            )}
                            <FormInput
                              value={image.title}
                              placeholder='Введите подпись'
                              onChange={e =>
                                updateImage(placeId, imageIndex, {
                                  title: e.target.value,
                                })
                              }
                              fullWidth
                            />
                            <Button
                              aria-label='Удалить фото'
                              variant='outlined'
                              onClick={() => removeImage(placeId, imageIndex)}
                            >
                              <DeleteOutlinedIcon />
                            </Button>
                          </Stack>
                        ))}
                        {place.images.length === 0 ? (
                          <Typography variant='body2' color='text.secondary'>
                            Нет фото — нажмите «Добавить»
                          </Typography>
                        ) : null}
                      </Stack>
                      <Button
                        startIcon={
                          uploadingPlaceId === placeId ? (
                            <CircularProgress size={16} color='inherit' />
                          ) : (
                            <UploadFileIcon />
                          )
                        }
                        disabled={uploadingPlaceId !== null || saving}
                        variant='outlined'
                        onClick={() => openFilePicker(placeId)}
                        sx={{ alignSelf: 'center', width: { xs: '100%', sm: 'auto' } }}
                      >
                        {uploadingPlaceId === placeId ? 'Сжатие…' : 'Добавить'}
                      </Button>
                    </Stack>
                    <Box>
                      <Divider sx={{ mx: -1 }} />
                    </Box>
                    <Box>
                      <Typography variant='subtitle2' sx={{ mb: 1 }}>
                        Полезные ссылки
                      </Typography>

                      <Stack spacing={1.5}>
                        {place.links.map((link, linkIndex) => {
                          const isEditing = editingLinkKey === linkEditKey(placeId, link.id)
                          const displayTitle = link.title.trim() || link.link.trim() || 'Без названия'

                          if (isEditing) {
                            return (
                              <Stack key={link.id} spacing={1}>
                                <FormInput
                                  label='Название'
                                  value={link.title}
                                  onChange={e =>
                                    updateLink(placeId, linkIndex, {
                                      title: e.target.value,
                                    })
                                  }
                                  fullWidth
                                />
                                <FormInput
                                  label='URL'
                                  value={link.link}
                                  onChange={e =>
                                    updateLink(placeId, linkIndex, {
                                      link: e.target.value,
                                    })
                                  }
                                  fullWidth
                                />
                                <Stack direction='row' spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                                  <IconButton aria-label='Готово' onClick={() => setEditingLinkKey(null)}>
                                    <CheckOutlinedIcon />
                                  </IconButton>
                                  <IconButton
                                    aria-label='Удалить ссылку'
                                    onClick={() => removeLink(placeId, linkIndex)}
                                  >
                                    <DeleteOutlinedIcon />
                                  </IconButton>
                                </Stack>
                              </Stack>
                            )
                          }

                          return (
                            <Stack
                              key={link.id}
                              direction='row'
                              spacing={1}
                              sx={{
                                alignItems: 'center',
                                border: 1,
                                borderColor: 'divider',
                                borderRadius: 1,
                                px: 1,
                                py: 0.5,
                              }}
                            >
                              <Typography sx={{ flex: 1, minWidth: 0 }} noWrap>
                                {displayTitle}
                              </Typography>
                              <IconButton
                                aria-label='Редактировать ссылку'
                                onClick={() => setEditingLinkKey(linkEditKey(placeId, link.id))}
                              >
                                <EditOutlinedIcon />
                              </IconButton>
                              <IconButton aria-label='Удалить ссылку' onClick={() => removeLink(placeId, linkIndex)}>
                                <DeleteOutlinedIcon />
                              </IconButton>
                            </Stack>
                          )
                        })}
                        {place.links.length === 0 ? (
                          <Typography variant='body2' color='text.secondary'>
                            Нет ссылок
                          </Typography>
                        ) : null}

                        <Button
                          variant='outlined'
                          onClick={() => addLink(placeId)}
                          sx={{ alignSelf: 'center', width: { xs: '100%', sm: 'auto' } }}
                        >
                          Добавить ссылку
                        </Button>
                      </Stack>
                    </Box>
                  </Stack>
                </AccordionDetails>
              </Accordion>
            )
          })}
        </Stack>
      </Box>

      <Box
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: theme => theme.zIndex.appBar,
          bgcolor: 'background.default',
          borderTop: 1,
          borderColor: 'divider',
          pb: 'env(safe-area-inset-bottom)',
        }}
      >
        <Container
          maxWidth='md'
          sx={{
            py: { xs: 1, md: 2 },
            display: 'flex',
            gap: { xs: 1, md: 1.5 },
            justifyContent: { xs: 'space-between', md: 'flex-end' },
          }}
        >
          <Button
            type='submit'
            form='excursion-editor-form'
            variant='contained'
            disabled={saving || uploadingPlaceId !== null}
            startIcon={saving ? <CircularProgress size={18} color='inherit' /> : undefined}
          >
            {saving ? 'Сохранение…' : 'Сохранить'}
          </Button>
          <Button type='button' variant='outlined' onClick={onCancel} disabled={saving}>
            Отмена
          </Button>
        </Container>
      </Box>
    </Container>
  )
}
