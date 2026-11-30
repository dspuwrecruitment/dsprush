export const APP_PASSWORD = import.meta.env.VITE_APP_PASSWORD ?? ''
export const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD ?? ''

export const DEMO_PASSWORD = 'MatthewOnly'

const APP_KEY = 'dsprush_unlocked'
const ADMIN_KEY = 'dsprush_admin_unlocked'
const DEMO_KEY = 'dsprush_demo_unlocked'

export function isAppUnlocked(): boolean {
  return sessionStorage.getItem(APP_KEY) === '1'
}

export function unlockApp(): void {
  sessionStorage.setItem(APP_KEY, '1')
}

export function isAdminUnlocked(): boolean {
  return sessionStorage.getItem(ADMIN_KEY) === '1'
}

export function unlockAdmin(): void {
  sessionStorage.setItem(ADMIN_KEY, '1')
}

export function isDemoUnlocked(): boolean {
  return sessionStorage.getItem(DEMO_KEY) === '1'
}

export function unlockDemo(): void {
  sessionStorage.setItem(DEMO_KEY, '1')
}
