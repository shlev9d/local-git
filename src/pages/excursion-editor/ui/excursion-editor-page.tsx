import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import { useState } from 'react'
import { Link as RouterLink, useNavigate, useParams } from 'react-router-dom'
import { createLocalDraft } from '@entities/excursion/lib'
import type { Excursion } from '@entities/excursion/model'
import { useCabinetData } from '@pages/cabinet-list/model'
import { paths } from '@shared/routing/paths'
import { PageShell } from '@shared/ui/page-shell'
import { ExcursionForm } from './excursion-form'

export function ExcursionEditorPage() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return <MissingExcursion />
  }
  return <ExcursionEditorBody key={id} id={id} />
}

function MissingExcursion() {
  return (
    <PageShell>
      <Alert severity='warning' sx={{ mb: 2 }}>
        Экскурсия не найдена.
      </Alert>
      <Button component={RouterLink} to={paths.cabinet.root.url()} startIcon={<ArrowBackIcon />}>
        К списку
      </Button>
    </PageShell>
  )
}

function ExcursionEditorBody({ id }: { id: string }) {
  const navigate = useNavigate()
  const { excursions, upsertExcursion } = useCabinetData()
  const isNew = id === 'new'
  const [excursion, setExcursion] = useState<Excursion | null>(() => {
    if (isNew) return createLocalDraft()
    const found = excursions.find(item => item.id === id)
    return found ? structuredClone(found) : null
  })

  if (!excursion) {
    return <MissingExcursion />
  }

  return (
    <ExcursionForm
      excursion={excursion}
      setExcursion={setExcursion}
      isNew={isNew}
      onSaved={saved => {
        upsertExcursion(saved)
        navigate(paths.cabinet.root.url(), { state: { saved: true } })
      }}
      onCancel={() => navigate(paths.cabinet.root.url())}
    />
  )
}
