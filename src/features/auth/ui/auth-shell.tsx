import { Container, Paper, Stack, Typography, Box } from '@mui/material'
import type { ReactNode } from 'react'

type Props = {
  title: string
  subtitle?: ReactNode
  children: ReactNode
}

export function AuthShell({ title, subtitle, children }: Props) {
  return (
    <Container maxWidth={false} sx={{ py: 6, maxWidth: '400px' }}>
      <Paper
        elevation={0}
        sx={{
          p: 2,
          border: 1,
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Stack spacing={1}>
          <Box>
            <Typography variant='h6' component='h1'>
              {title}
            </Typography>
            {subtitle ? (
              <Typography variant='body2' color='text.secondary'>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          {children}
        </Stack>
      </Paper>
    </Container>
  )
}
