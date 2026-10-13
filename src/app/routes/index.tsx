import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@features/auth/ui'
import { CabinetListPage } from '@pages/cabinet-list'
import { ExcursionEditorPage } from '@pages/excursion-editor'
import { LoginPage } from '@pages/login'
import { VisitorPage } from '@pages/visitor'

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/e/:excursionId" element={<VisitorPage />} />
        <Route path="/cabinet/login" element={<Navigate to="/" replace />} />
        <Route
          path="/cabinet"
          element={
            <RequireAuth>
              <CabinetListPage />
            </RequireAuth>
          }
        />
        <Route
          path="/cabinet/excursions/:id"
          element={
            <RequireAuth>
              <ExcursionEditorPage />
            </RequireAuth>
          }
        />
        <Route path="/cabinet/*" element={<Navigate to="/cabinet" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
