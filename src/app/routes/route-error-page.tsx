import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { isRouteErrorResponse, Link as RouterLink, useRouteError } from 'react-router-dom'
import { paths } from '@shared/routing/paths'
import { PageShell } from '@shared/ui/page-shell'

function errorMessage(error: unknown): string {
  if (isRouteErrorResponse(error)) {
    return error.statusText || `Ошибка ${error.status}`
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'Неизвестная ошибка'
}

/** Ловит падения роутов через errorElement. */
export function RouteErrorPage() {
  const error = useRouteError()

  return (
    <PageShell maxWidth="sm">
      <Stack spacing={2}>
        <Alert severity="error">Что-то сломалось на этой странице.</Alert>
        <Typography variant="body2" color="text.secondary">
          {errorMessage(error)}
        </Typography>
        <Button component={RouterLink} to={paths.home.root.url()} variant="contained">
          На главную
        </Button>
      </Stack>
    </PageShell>
  )
}
