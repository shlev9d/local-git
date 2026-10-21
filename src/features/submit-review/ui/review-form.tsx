import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Rating from '@mui/material/Rating'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { submitRunReview } from '@entities/excursion'
import { writeReviewUiState } from '../lib'

const COMMENT_MAX = 500

type Props = {
  runId: string
  excursionId: string
  onSubmitted?: () => void
  onDismiss?: () => void
  /** Компактный вариант (диалог в меню) */
  dense?: boolean
}

export function ReviewForm({
  runId,
  excursionId,
  onSubmitted,
  onDismiss,
  dense = false,
}: Props) {
  const [rating, setRating] = useState<number | null>(null)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  if (done) {
    return (
      <Alert severity="success">
        Спасибо за отзыв! Мы уже получили вашу оценку.
      </Alert>
    )
  }

  async function handleSubmit() {
    if (rating == null) {
      setError('Поставьте оценку от 0 до 5')
      return
    }
    setSubmitting(true)
    setError(null)
    try {
      await submitRunReview({
        runId,
        excursionId,
        rating,
        comment,
      })
      writeReviewUiState(runId, 'done')
      setDone(true)
      onSubmitted?.()
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'Не удалось отправить отзыв'
      if (/уже оставили/i.test(message)) {
        writeReviewUiState(runId, 'done')
        setDone(true)
        onSubmitted?.()
        return
      }
      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Stack spacing={dense ? 1.5 : 2}>
      <Box>
        <Typography
          variant={dense ? 'subtitle2' : 'subtitle1'}
          sx={{ mb: 0.75, fontWeight: 600 }}
        >
          Ваша оценка
        </Typography>
        <Rating
          name="excursion-review"
          value={rating}
          precision={0.5}
          max={5}
          onChange={(_, value) => setRating(value)}
        />
        {rating != null ? (
          <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
            {rating.toFixed(1)}
          </Typography>
        ) : null}
      </Box>

      <TextField
        label="Комментарий"
        value={comment}
        onChange={(e) => setComment(e.target.value.slice(0, COMMENT_MAX))}
        multiline
        minRows={dense ? 2 : 3}
        fullWidth
        helperText={`${comment.length}/${COMMENT_MAX}`}
      />

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
        <Button
          variant="contained"
          disabled={submitting || rating == null}
          onClick={() => void handleSubmit()}
          fullWidth={dense}
        >
          {submitting ? 'Отправка…' : 'Отправить отзыв'}
        </Button>
        {onDismiss ? (
          <Button
            variant="text"
            color="inherit"
            disabled={submitting}
            onClick={onDismiss}
            fullWidth={dense}
          >
            Не сейчас
          </Button>
        ) : null}
      </Stack>
    </Stack>
  )
}
