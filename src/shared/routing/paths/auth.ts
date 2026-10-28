import { AppRoute as R } from '../app-route'

export const authPaths = {
  login: new R('/auth/login'),
  register: new R('/auth/register'),
  forgotPassword: new R('/auth/forgot-password'),
  resetPassword: new R('/auth/reset-password'),
  callback: new R('/auth/callback'),
}
