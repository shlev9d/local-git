import { authPaths } from './auth'
import { cabinetPaths } from './cabinet'
import { homePaths, legacyPaths } from './misc'
import { visitorPaths } from './visitor'

export const paths = {
  auth: authPaths,
  cabinet: cabinetPaths,
  visitor: visitorPaths,
  home: homePaths,
  legacy: legacyPaths,
}

export type {
  ExcursionParams,
  ExcursionRunParams,
  RunParams,
  VisitorParams,
} from './params'
