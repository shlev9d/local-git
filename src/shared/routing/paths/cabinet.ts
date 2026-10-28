import { AppRoute as R } from '../app-route'
import type { ExcursionParams, ExcursionRunParams, RunParams } from './params'

const root = new R('/cabinet')
const edit = root.child<ExcursionParams>('excursions/:id')
const statsRoot = edit.child<ExcursionParams>('stats')

export const cabinetPaths = {
  root,
  excursions: {
    new: root.child('excursions/new'),
    edit,
    reports: edit.child<ExcursionParams>('reports'),
    stats: {
      root: statsRoot,
      reviews: statsRoot.child<ExcursionParams>('reviews'),
      chronology: statsRoot.child<ExcursionParams>('chronology'),
      run: statsRoot.child<ExcursionRunParams>(':runId'),
    },
  },
  runs: {
    live: root.child<RunParams>('runs/:runId'),
  },
}
