import {
  getRunningExcursionId,
  startExcursionRun,
  stopExcursionRun,
} from '@entities/excursion'

export function visitorUrl(excursionId: string): string {
  return `${window.location.origin}/e/${excursionId}`
}

export function startExcursion(id: string): void {
  startExcursionRun(id)
}

export function stopExcursion(): void {
  stopExcursionRun()
}

export { getRunningExcursionId }
