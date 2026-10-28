import type { RouteObject } from 'react-router-dom'
import { RequireGuest } from '@features/auth'
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@pages/auth'
import { paths } from '@shared/routing/paths'

export const authRoutes: RouteObject[] = [
  {
    path: paths.auth.login.path,
    element: (
      <RequireGuest>
        <LoginPage />
      </RequireGuest>
    ),
  },
  {
    path: paths.auth.register.path,
    element: (
      <RequireGuest>
        <RegisterPage />
      </RequireGuest>
    ),
  },
  {
    path: paths.auth.forgotPassword.path,
    element: (
      <RequireGuest>
        <ForgotPasswordPage />
      </RequireGuest>
    ),
  },
  // recovery выдаёт сессию — без RequireGuest
  { path: paths.auth.resetPassword.path, element: <ResetPasswordPage /> },
  { path: paths.auth.callback.path, element: <AuthCallbackPage /> },
]
