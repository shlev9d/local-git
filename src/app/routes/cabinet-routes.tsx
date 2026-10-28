import { Navigate, useParams, type RouteObject } from 'react-router-dom'
import { RequireAuth } from '@features/auth'
import { CabinetLayout, CabinetListPage } from '@pages/cabinet-list'
import { ExcursionEditorPage } from '@pages/excursion-editor'
import {
  ChronologyStatsPage,
  ExcursionStatsPage,
  ReviewsStatsPage,
  RunStatsPage,
} from '@pages/excursion-stats'
import { GuideRunPage } from '@pages/guide-run'
import { paths } from '@shared/routing/paths'

function RedirectReportsToStats() {
  const { id } = useParams<{ id: string }>()
  if (!id) {
    return <Navigate to={paths.cabinet.root.url()} replace />
  }
  return <Navigate to={paths.cabinet.excursions.stats.root.url({ id })} replace />
}

/** Кабинет гида — только с сессией. */
export const cabinetRoutes: RouteObject[] = [
  {
    path: paths.cabinet.root.path,
    element: (
      <RequireAuth>
        <CabinetLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: <CabinetListPage /> },
      {
        path: paths.cabinet.excursions.stats.reviews.relativePath,
        element: <ReviewsStatsPage />,
      },
      {
        path: paths.cabinet.excursions.stats.chronology.relativePath,
        element: <ChronologyStatsPage />,
      },
      {
        path: paths.cabinet.excursions.stats.run.relativePath,
        element: <RunStatsPage />,
      },
      {
        path: paths.cabinet.excursions.stats.root.relativePath,
        element: <ExcursionStatsPage />,
      },
      {
        path: paths.cabinet.excursions.reports.relativePath,
        element: <RedirectReportsToStats />,
      },
      {
        path: paths.cabinet.excursions.edit.relativePath,
        element: <ExcursionEditorPage />,
      },
      { path: paths.cabinet.runs.live.relativePath, element: <GuideRunPage /> },
      { path: '*', element: <Navigate to={paths.cabinet.root.url()} replace /> },
    ],
  },
]
