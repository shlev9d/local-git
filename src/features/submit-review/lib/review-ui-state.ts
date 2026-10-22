/** UI-состояние отзыва на устройстве (после reload в окне 10 мин). */
export type ReviewUiState = 'done' | 'dismissed'

function storageKey(runId: string): string {
  return `gid.review_ui.${runId}`
}

export function readReviewUiState(runId: string): ReviewUiState | null {
  try {
    const value = window.localStorage.getItem(storageKey(runId))
    if (value === 'done' || value === 'dismissed') return value
  } catch {
    // private mode / недоступен storage
  }
  return null
}

export function writeReviewUiState(runId: string, state: ReviewUiState): void {
  try {
    window.localStorage.setItem(storageKey(runId), state)
  } catch {
    // ignore
  }
}

/** После конца сессии / окна отзыва — не оставляем след этого запуска. */
export function clearReviewUiState(runId: string): void {
  try {
    window.localStorage.removeItem(storageKey(runId))
  } catch {
    // ignore
  }
}
