import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { useEffect, useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { createLocalDraft } from '@entities/excursion/lib'
import { getExcursion, type Excursion } from '@entities/excursion/model'
import { PageLoading } from '@shared/ui/page-loading'
import { PageShell } from '@shared/ui/page-shell'
import { ExcursionForm } from './excursion-form'

export function ExcursionEditorPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return <MissingExcursion />
  }
  return <ExcursionEditorLoader key={id} id={id} />
}

function MissingExcursion() {
  return (
    <PageShell>
      <Alert severity='warning' sx={{ mb: 2 }}>
        Экскурсия не найдена.
      </Alert>
      <Button component={RouterLink} to='/cabinet' startIcon={<ArrowBackIcon />}>
        К списку
      </Button>
    </PageShell>
  )
}

function ExcursionEditorLoader({ id }: { id: string }) {
  const navigate = useNavigate()
  const isNew = id === 'new'
  const [excursion, setExcursion] = useState<Excursion | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)

  useEffect(() => {
    if (isNew) {
      setExcursion(createLocalDraft())
      setLoading(false)
      setLoadError(false)
      return
    }

    let cancelled = false
    void (async () => {
      setLoading(true)
      setLoadError(false)
      try {
        const found = await getExcursion(id)
        if (cancelled) return
        if (!found) {
          setExcursion(null)
          setLoadError(true)
        } else {
          setExcursion(found)
        }
      } catch {
        if (!cancelled) {
          setExcursion(null)
          setLoadError(true)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [id, isNew])

  if (loading) {
    return <PageLoading />
  }

  if (loadError || !excursion) {
    return <MissingExcursion />
  }

  return (
    <ExcursionForm
      excursion={excursion}
      setExcursion={setExcursion}
      isNew={isNew}
      onSaved={() => {
        navigate('/cabinet', { state: { saved: true } })
      }}
      onCancel={() => navigate('/cabinet')}
    />
  )
}
