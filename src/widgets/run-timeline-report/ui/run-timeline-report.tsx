import Divider from '@mui/material/Divider'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { formatTimelineLabel, type RunTimelineEvent } from '@entities/excursion'
import { formatDateTimeWithSeconds } from '@shared/lib/format-date'

type Props = {
  events: RunTimelineEvent[]
  emptyText?: string
}

export function RunTimelineReport({
  events,
  emptyText = 'Нет событий в этой сессии.',
}: Props) {
  if (events.length === 0) {
    return (
      <Typography variant="body2" color="text.secondary">
        {emptyText}
      </Typography>
    )
  }

  return (
    <Stack divider={<Divider />} spacing={0}>
      {events.map((event) => (
        <Stack
          key={event.id}
          direction="row"
          spacing={2}
          sx={{
            py: 1.5,
            justifyContent: 'space-between',
            alignItems: 'baseline',
            gap: 2,
          }}
        >
          <Typography variant="body1">{formatTimelineLabel(event)}</Typography>
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ flexShrink: 0 }}
          >
            {formatDateTimeWithSeconds(event.occurredAt)}
          </Typography>
        </Stack>
      ))}
    </Stack>
  )
}
