const SESSION_KEY = 'musy.cabinet.session'

export const DEMO_LOGIN = 'alisa'
export const DEMO_PASSWORD = 'demo'

export function isCabinetAuthenticated(): boolean {
  return localStorage.getItem(SESSION_KEY) === '1'
}

export function loginCabinet(login: string, password: string): boolean {
  const ok =
    login.trim().toLowerCase() === DEMO_LOGIN && password === DEMO_PASSWORD
  if (ok) {
    localStorage.setItem(SESSION_KEY, '1')
  }
  return ok
}

export function logoutCabinet(): void {
  localStorage.removeItem(SESSION_KEY)
}
