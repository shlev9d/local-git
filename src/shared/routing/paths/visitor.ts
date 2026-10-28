import { AppRoute as R } from '../app-route'
import type { VisitorParams } from './params'

export const visitorPaths = {
  session: new R<VisitorParams>('/e/:runId'),
}
