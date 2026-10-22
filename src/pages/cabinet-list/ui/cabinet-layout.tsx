import { Outlet } from 'react-router-dom'
import { CabinetDataProvider } from '../model'

/** Держит стейт списка, пока открыты вложенные экраны кабинета. */
export function CabinetLayout() {
  return (
    <CabinetDataProvider>
      <Outlet />
    </CabinetDataProvider>
  )
}
