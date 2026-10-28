import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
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
import { Link as RouterLink } from 'react-router-dom'
import { saveExcursion, type Excursion } from '@entities/excursion/model'
import { createEmptyPlace, getSortedPlaces, nextPlaceId, nextSortOrder } from '@entities/place/lib'
import type { Place, PlaceImage, UsefulLink } from '@entities/place/model'
import { commitPendingImages, filesToPlaceImages } from '@features/upload-image/model'
import { paths } from '@shared/routing/paths'
import { FormInput } from '@shared/ui/form-input'
import { PageShell } from '@shared/ui/page-shell'
import { PlaceEditorAccordion } from './place-editor-accordion'
import AddIcon from '@mui/icons-material/Add'

export type ExcursionFormProps = {
  excursion: Excursion
  setExcursion: Dispatch<SetStateAction<Excursion | null>>
  isNew: boolean
  onSaved: (saved: Excursion) => void
  onCancel: () => void
}

export function ExcursionForm({ excursion, setExcursion, isNew, onSaved, onCancel }: ExcursionFormProps) {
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
  const contentRef = useRef<HTMLDivElement>(null)
  /** После «Добавить точку» — проскроллить к новой карточке. */
  const scrollToPlaceIdRef = useRef<string | null>(null)
  /** На один кадр: Collapse без анимации, чтобы закрытие предыдущей точки не тянуло скролл вверх. */
  const [accordionTransitionMs, setAccordionTransitionMs] = useState<number | undefined>(undefined)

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
    scrollToPlaceIdRef.current = placeId
    // Мгновенно закрыть предыдущую / открыть новую — без анимации высоты.
    setAccordionTransitionMs(0)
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

  useEffect(() => {
    const placeId = scrollToPlaceIdRef.current
    if (!placeId || expandedPlaceId !== placeId) return

    function scrollPlaceBelowHeader() {
      const root = contentRef.current
      const el = document.getElementById(`place-editor-${placeId}`)
      if (!root || !el) return
      const top = el.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop
      root.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    }

    // Два rAF: дождаться layout после мгновенного Collapse, затем скролл.
    let raf2 = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        scrollToPlaceIdRef.current = null
        scrollPlaceBelowHeader()
        setAccordionTransitionMs(undefined)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
    }
  }, [expandedPlaceId, places.length])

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
    <PageShell
      contentRef={contentRef}
      header={
        <Stack spacing={1} direction='row'>
          <Button
            component={RouterLink}
            to={paths.cabinet.root.url()}
            disabled={saving}
            sx={{ alignSelf: 'flex-start' }}
            variant='outlined'
          >
            <ArrowBackIcon />
          </Button>
          <Typography variant='overline' color='secondary.main'>
            {isNew ? 'Новая экскурсия' : 'Редактирование'}
          </Typography>
        </Stack>
      }
      contentGap={2}
      footerSx={{ borderTop: 1, borderColor: 'divider' }}
      footer={
        <Stack
          direction='row'
          spacing={{ xs: 1, md: 1.5 }}
          sx={{
            justifyContent: { xs: 'space-between', md: 'flex-end' },
            pb: 'env(safe-area-inset-bottom)',
          }}
        >
          <Button
            type='submit'
            form='excursion-editor-form'
            variant='contained'
            disabled={saving || uploadingPlaceId !== null}
            startIcon={saving ? <CircularProgress size={18} color='inherit' /> : undefined}
          >
            Сохранить
          </Button>
          <Button type='button' variant='outlined' onClick={onCancel} disabled={saving}>
            Отмена
          </Button>
        </Stack>
      }
    >
      <input ref={fileInputRef} type='file' accept='image/*' multiple hidden onChange={handleFilesSelected} />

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
        </Stack>

        <Stack spacing={1} sx={{ my: 1 }}>
          {places.map(({ id: placeId, place }, index) => (
            <PlaceEditorAccordion
              key={placeId}
              placeId={placeId}
              place={place}
              index={index}
              placesCount={places.length}
              expanded={expandedPlaceId === placeId}
              onExpandedChange={expanded => setExpandedPlaceId(expanded ? placeId : null)}
              onReorder={toIndex => reorderPlace(placeId, toIndex)}
              onRemove={() => removePlace(placeId)}
              onUpdatePlace={patch => updatePlace(placeId, patch)}
              onUpdateImage={(imageIndex, patch) => updateImage(placeId, imageIndex, patch)}
              onRemoveImage={imageIndex => removeImage(placeId, imageIndex)}
              onOpenFilePicker={() => openFilePicker(placeId)}
              uploading={uploadingPlaceId === placeId}
              uploadBusy={uploadingPlaceId !== null}
              saving={saving}
              uploadError={uploadErrorPlaceId === placeId ? uploadError : null}
              onClearUploadError={() => {
                setUploadError(null)
                setUploadErrorPlaceId(null)
              }}
              editingLinkKey={editingLinkKey}
              linkEditKey={linkId => linkEditKey(placeId, linkId)}
              onEditLink={setEditingLinkKey}
              onUpdateLink={(linkIndex, patch) => updateLink(placeId, linkIndex, patch)}
              onRemoveLink={linkIndex => removeLink(placeId, linkIndex)}
              onAddLink={() => addLink(placeId)}
              transitionTimeout={accordionTransitionMs}
            />
          ))}
        </Stack>
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 1 }}>
          <Button
            variant='outlined'
            onClick={addPlace}
            startIcon={<AddIcon />}
            disabled={saving || uploadingPlaceId !== null}
          >
            Добавить точку
          </Button>
        </Box>
      </Box>
    </PageShell>
  )
}
