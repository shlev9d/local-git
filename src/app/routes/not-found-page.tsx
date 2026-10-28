import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Link as RouterLink } from 'react-router-dom'
import { paths } from '@shared/routing/paths'
import { PageShell } from '@shared/ui/page-shell'

/** Неизвестный URL вне известных маршрутов. */
export function NotFoundPage() {
  return (
    <PageShell maxWidth="sm">
      <Stack spacing={2}>
        <Typography variant="h6" component="h1">
          Страница не найдена
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Такой адрес в приложении не используется.
        </Typography>
        <Button component={RouterLink} to={paths.home.root.url()} variant="contained">
          На главную
        </Button>
      </Stack>
    </PageShell>
  )
}
