import { createEmptyPlace } from '@entities/place/lib'
import type { PlacesData } from '@entities/place/model'
import placesData from './seed-data.json'
import type { Excursion } from './types'

const EXCURSIONS_KEY = 'musy.excursions'
const SEEDED_KEY = 'musy.excursions.seeded'
const RUNNING_KEY = 'musy.runningExcursionId'

const DEFAULT_DURATION_MINUTES = 90

function readAll(): Excursion[] {
  try {
    const raw = localStorage.getItem(EXCURSIONS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Excursion[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeAll(excursions: Excursion[]): void {
  localStorage.setItem(EXCURSIONS_KEY, JSON.stringify(excursions))
}

function createId(): string {
  return crypto.randomUUID()
}

export function ensureSeeded(): void {
  if (localStorage.getItem(SEEDED_KEY) === '1') return
  if (readAll().length > 0) {
    localStorage.setItem(SEEDED_KEY, '1')
    return
  }

  const seed: Excursion = {
    id: createId(),
    title: 'Музы Зильбера',
    durationMinutes: DEFAULT_DURATION_MINUTES,
    places: placesData as PlacesData,
    updatedAt: new Date().toISOString(),
  }
  writeAll([seed])
  localStorage.setItem(SEEDED_KEY, '1')
}

export function listExcursions(): Excursion[] {
  ensureSeeded()
  return readAll().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )
}

export function getExcursion(id: string): Excursion | null {
  ensureSeeded()
  return readAll().find((item) => item.id === id) ?? null
}

export function saveExcursion(excursion: Excursion): Excursion {
  ensureSeeded()
  const next: Excursion = {
    ...excursion,
    updatedAt: new Date().toISOString(),
  }
  const all = readAll()
  const index = all.findIndex((item) => item.id === next.id)
  if (index === -1) {
    all.push(next)
  } else {
    all[index] = next
  }
  try {
    writeAll(all)
  } catch {
    throw new Error('localStorage quota exceeded')
  }
  return next
}

export function createExcursion(title = 'Новая экскурсия'): Excursion {
  ensureSeeded()
  const excursion: Excursion = {
    id: createId(),
    title,
    durationMinutes: DEFAULT_DURATION_MINUTES,
    places: { '1': createEmptyPlace() },
    updatedAt: new Date().toISOString(),
  }
  const all = readAll()
  all.push(excursion)
  writeAll(all)
  return excursion
}

export function removeExcursion(id: string): void {
  ensureSeeded()
  if (getRunningExcursionId() === id) {
    stopExcursionRun()
  }
  writeAll(readAll().filter((item) => item.id !== id))
}

export function getRunningExcursionId(): string | null {
  return localStorage.getItem(RUNNING_KEY)
}

export function isExcursionRunning(id: string): boolean {
  return getRunningExcursionId() === id
}

export function startExcursionRun(id: string): void {
  localStorage.setItem(RUNNING_KEY, id)
}

export function stopExcursionRun(): void {
  localStorage.removeItem(RUNNING_KEY)
}
