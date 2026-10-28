import { AppRoute as R } from '../app-route'

export const homePaths = {
  root: new R('/'),
}

export const legacyPaths = {
  register: new R('/register'),
  forgotPassword: new R('/forgot-password'),
  resetPassword: new R('/reset-password'),
  cabinetLogin: new R('/cabinet/login'),
}
