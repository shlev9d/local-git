/** Публичная ссылка посетителя — id сессии запуска (run), не экскурсии */
export function visitorUrl(runId: string): string {
  return `${window.location.origin}/e/${runId}`
}
