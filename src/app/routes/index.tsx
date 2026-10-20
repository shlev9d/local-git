import { BrowserRouter, Navigate, Route, Routes, useParams } from 'react-router-dom'
import { AuthProvider, RequireAuth } from '@features/auth'
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
} from '@pages/auth'
import { CabinetListPage } from '@pages/cabinet-list'
import { ExcursionEditorPage } from '@pages/excursion-editor'
import { ExcursionStatsPage } from '@pages/excursion-stats'
import { GuideRunPage } from '@pages/guide-run'
import { VisitorPage } from '@pages/visitor'

function RedirectReportsToStats() {
  const { id } = useParams<{ id: string }>()
  return <Navigate to={`/cabinet/excursions/${id}/stats`} replace />
}

export function AppRoutes() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<Navigate to="/auth/login" replace />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/auth/register" element={<RegisterPage />} />
          <Route
            path="/auth/forgot-password"
            element={<ForgotPasswordPage />}
          />
          <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          {/* старые URL */}
          <Route path="/register" element={<Navigate to="/auth/register" replace />} />
          <Route
            path="/forgot-password"
            element={<Navigate to="/auth/forgot-password" replace />}
          />
          <Route
            path="/reset-password"
            element={<Navigate to="/auth/reset-password" replace />}
          />
          <Route path="/cabinet/login" element={<Navigate to="/auth/login" replace />} />

          <Route path="/e/:runId" element={<VisitorPage />} />
          <Route
            path="/cabinet"
            element={
              <RequireAuth>
                <CabinetListPage />
              </RequireAuth>
            }
          />
          <Route
            path="/cabinet/excursions/:id/stats"
            element={
              <RequireAuth>
                <ExcursionStatsPage />
              </RequireAuth>
            }
          />
          <Route
            path="/cabinet/excursions/:id/reports"
            element={<RedirectReportsToStats />}
          />
          <Route
            path="/cabinet/excursions/:id"
            element={
              <RequireAuth>
                <ExcursionEditorPage />
              </RequireAuth>
            }
          />
          <Route
            path="/cabinet/runs/:runId"
            element={
              <RequireAuth>
                <GuideRunPage />
              </RequireAuth>
            }
          />
          <Route path="/cabinet/*" element={<Navigate to="/cabinet" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
