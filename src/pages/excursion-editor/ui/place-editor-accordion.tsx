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
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { assetUrl } from '@entities/place/lib'
import type { Place, PlaceImage, UsefulLink } from '@entities/place/model'
import { FormInput } from '@shared/ui/form-input'
import { FormSelect } from '@shared/ui/form-select'
import { RichTextInput } from '@shared/ui/rich-text-input'

export type PlaceEditorAccordionProps = {
  placeId: string
  place: Place
  index: number
  placesCount: number
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  onReorder: (toIndex: number) => void
  onRemove: () => void
  onUpdatePlace: (patch: Partial<Place>) => void
  onUpdateImage: (imageIndex: number, patch: Partial<PlaceImage>) => void
  onRemoveImage: (imageIndex: number) => void
  onOpenFilePicker: () => void
  uploading: boolean
  uploadBusy: boolean
  saving: boolean
  uploadError: string | null
  onClearUploadError: () => void
  editingLinkKey: string | null
  linkEditKey: (linkId: number) => string
  onEditLink: (key: string | null) => void
  onUpdateLink: (linkIndex: number, patch: Partial<UsefulLink>) => void
  onRemoveLink: (linkIndex: number) => void
  onAddLink: () => void
  /** 0 — без анимации Collapse (чтобы при «Добавить точку» не уезжал скролл). */
  transitionTimeout?: number
}

export function PlaceEditorAccordion({
  placeId,
  place,
  index,
  placesCount,
  expanded,
  onExpandedChange,
  onReorder,
  onRemove,
  onUpdatePlace,
  onUpdateImage,
  onRemoveImage,
  onOpenFilePicker,
  uploading,
  uploadBusy,
  saving,
  uploadError,
  onClearUploadError,
  editingLinkKey,
  linkEditKey,
  onEditLink,
  onUpdateLink,
  onRemoveLink,
  onAddLink,
  transitionTimeout,
}: PlaceEditorAccordionProps) {
  const placeTitle = place.title.trim() || `Точка ${index + 1}`

  return (
    <Accordion
      id={`place-editor-${placeId}`}
      disableGutters
      elevation={0}
      expanded={expanded}
      onChange={(_, next) => onExpandedChange(next)}
      slotProps={
        transitionTimeout === undefined ? undefined : { transition: { timeout: transitionTimeout } }
      }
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
                  <Typography noWrap sx={{ flex: 1, minWidth: 0 }}>
                    {placeTitle}
                  </Typography>
                  <FormSelect
                    value={index + 1}
                    onChange={e => onReorder(Number(e.target.value) - 1)}
                    onClick={e => e.stopPropagation()}
                    onMouseDown={e => e.stopPropagation()}
                    onFocus={e => e.stopPropagation()}
                    fullWidth={false}
                    aria-label='Позиция в очереди'
                    sx={{ width: 88, flexShrink: 0 }}
                  >
                    {Array.from({ length: placesCount }, (_, optionIndex) => (
                      <MenuItem key={optionIndex} value={optionIndex + 1}>
                        {optionIndex + 1}
                      </MenuItem>
                    ))}
                  </FormSelect>
                  <IconButton
                    component='span'
                    aria-label='Удалить точку'
                    color='inherit'
                    disabled={placesCount <= 1}
                    onClick={e => {
                      e.stopPropagation()
                      onRemove()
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
                        onChange={e => onUpdatePlace({ title: e.target.value })}
                        fullWidth
                      />
                      <FormInput
                        label='Ссылка на карту'
                        value={place.link}
                        onChange={e => onUpdatePlace({ link: e.target.value })}
                        fullWidth
                      />
                    </Stack>

                    <FormInput
                      label='Описание'
                      value={place.description ?? ''}
                      onChange={e =>
                        onUpdatePlace({
                          description: e.target.value.trim() ? e.target.value : null,
                        })
                      }
                      fullWidth
                      multiline
                      minRows={3}
                      maxRows={10}
                    />
                    <RichTextInput
                      label='Подсказки гиду'
                      value={place.hints}
                      onChange={hints => onUpdatePlace({ hints })}
                      fullWidth
                      minRows={3}
                      maxRows={10}
                      helperText='Видно только на экране гида при запуске. Можно выделить жирным, курсивом, подчёркиванием и фоном.'
                    />
                    <Box>
                      <Divider sx={{ mx: -1 }} />
                    </Box>
                    <Stack spacing={1}>
                      <Typography variant='subtitle2' sx={{ mb: 1 }}>
                        Фото
                      </Typography>

                      {uploadError ? (
                        <Alert
                          severity='error'
                          sx={{ mb: 1.5 }}
                          onClose={() => {
                            onClearUploadError()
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
                                onUpdateImage(imageIndex, {
                                  title: e.target.value,
                                })
                              }
                              fullWidth
                            />
                            <Button
                              aria-label='Удалить фото'
                              variant='outlined'
                              onClick={() => onRemoveImage(imageIndex)}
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
                          uploading ? (
                            <CircularProgress size={16} color='inherit' />
                          ) : (
                            <UploadFileIcon />
                          )
                        }
                        disabled={uploadBusy || saving}
                        variant='outlined'
                        onClick={() => onOpenFilePicker()}
                        sx={{ alignSelf: 'center', width: { xs: '100%', sm: 'auto' } }}
                      >
                        Добавить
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
                          const isEditing = editingLinkKey === linkEditKey(link.id)
                          const displayTitle = link.title.trim() || link.link.trim() || 'Без названия'

                          if (isEditing) {
                            return (
                              <Stack key={link.id} spacing={1}>
                                <FormInput
                                  label='Название'
                                  value={link.title}
                                  onChange={e =>
                                    onUpdateLink(linkIndex, {
                                      title: e.target.value,
                                    })
                                  }
                                  fullWidth
                                />
                                <FormInput
                                  label='URL'
                                  value={link.link}
                                  onChange={e =>
                                    onUpdateLink(linkIndex, {
                                      link: e.target.value,
                                    })
                                  }
                                  fullWidth
                                />
                                <Stack direction='row' spacing={0.5} sx={{ justifyContent: 'flex-end' }}>
                                  <IconButton aria-label='Готово' onClick={() => onEditLink(null)}>
                                    <CheckOutlinedIcon />
                                  </IconButton>
                                  <IconButton
                                    aria-label='Удалить ссылку'
                                    onClick={() => onRemoveLink(linkIndex)}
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
                              <Typography noWrap sx={{ flex: 1, minWidth: 0 }}>
                                {displayTitle}
                              </Typography>
                              <IconButton
                                aria-label='Редактировать ссылку'
                                onClick={() => onEditLink(linkEditKey(link.id))}
                              >
                                <EditOutlinedIcon />
                              </IconButton>
                              <IconButton aria-label='Удалить ссылку' onClick={() => onRemoveLink(linkIndex)}>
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
                          onClick={() => onAddLink()}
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
}
