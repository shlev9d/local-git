import Link from '@mui/material/Link'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import type { UsefulLink } from '@entities/place/model'

type Props = {
  links: UsefulLink[]
}

export function UsefulLinks({ links }: Props) {
  if (links.length === 0) return null

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" color="text.secondary">
        Полезные ссылки
      </Typography>
      <Stack component="ul" spacing={0.75} sx={{ m: 0, pl: 2.5 }}>
        {links.map((item) => (
          <Typography component="li" key={item.id} variant="body2" noWrap>
            <Link href={item.link} target="_blank" rel="noopener noreferrer">
              {item.title}
            </Link>
          </Typography>
        ))}
      </Stack>
    </Stack>
  )
}
