import ContentCopyIcon from '@mui/icons-material/ContentCopy'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

type Props = {
  url: string
  startedAt?: string
  endsAt?: string
}

function formatTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function RunQrPanel({ url, startedAt, endsAt }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={2.5}
      sx={{
        mt: 2.5,
        p: 2,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
        alignItems: { sm: 'center' },
      }}
    >
      <Box
        sx={{
          p: 1.5,
          bgcolor: '#fff',
          borderRadius: 1,
          lineHeight: 0,
          alignSelf: { xs: 'center', sm: 'flex-start' },
        }}
      >
        <QRCodeSVG value={url} size={168} marginSize={1} />
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          QR для посетителей
        </Typography>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5, mb: 1 }}
        >
          Уникальная ссылка этой сессии. Работает у всех, пока запуск активен.
        </Typography>
        {startedAt && endsAt ? (
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
            {formatTime(startedAt)} — {formatTime(endsAt)}
          </Typography>
        ) : null}
        <Stack
          direction="row"
          spacing={1}
          useFlexGap
          sx={{ flexWrap: 'wrap', alignItems: 'center' }}
        >
          <Link
            href={url}
            target="_blank"
            rel="noreferrer"
            variant="body2"
            sx={{ wordBreak: 'break-all' }}
          >
            {url}
          </Link>
          <IconButton
            size="small"
            aria-label="Скопировать ссылку"
            onClick={() => void handleCopy()}
          >
            <ContentCopyIcon fontSize="small" />
          </IconButton>
          {copied ? (
            <Typography variant="caption" color="secondary.main">
              скопировано
            </Typography>
          ) : null}
        </Stack>
      </Box>
    </Stack>
  )
}
