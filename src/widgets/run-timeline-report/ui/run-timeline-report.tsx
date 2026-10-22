import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatTimelineLabel, type RunTimelineEvent } from '@entities/excursion'
import { formatClock, formatDuration } from '@shared/lib/format-date'

type Props = {
  events: RunTimelineEvent[]
  emptyText?: string
}

function stageDurationMs(events: RunTimelineEvent[], index: number): number | null {
  const next = events[index + 1]
  if (!next) return null
  const ms =
    new Date(next.occurredAt).getTime() - new Date(events[index].occurredAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null
  return ms
}

function totalDurationMs(events: RunTimelineEvent[]): number | null {
  const first = events[0]
  const last = events[events.length - 1]
  if (!first || !last || first === last) return null
  const ms = new Date(last.occurredAt).getTime() - new Date(first.occurredAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return null
  return ms
}

export function RunTimelineReport({ events, emptyText = 'Нет событий в этой сессии.' }: Props) {
  if (events.length === 0) {
    return (
      <Typography variant='caption' color='text.secondary'>
        {emptyText}
      </Typography>
    )
  }

  const totalMs = totalDurationMs(events)

  return (
    <Stack divider={<Divider />} spacing={0}>
      {events.map((event, index) => {
        const isLast = index === events.length - 1
        const durationMs = isLast ? totalMs : stageDurationMs(events, index)
        return (
          <Stack
            key={event.id}
            direction='row'
            spacing={1}
            sx={{
              py: 0.5,
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 1,
              minWidth: 0,
            }}
          >
            <Typography
              variant='body1'
              noWrap
              sx={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
            >
              {formatTimelineLabel(event)}
            </Typography>
            <Typography variant='body2' color='text.secondary' sx={{ flexShrink: 0 }}>
              {formatClock(event.occurredAt)}
              {durationMs != null
                ? isLast
                  ? ` · общее ${formatDuration(durationMs)}`
                  : ` · ${formatDuration(durationMs)}`
                : ''}
            </Typography>
          </Stack>
        )
      })}
    </Stack>
  )
}
