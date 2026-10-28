import { paths } from '@shared/routing/paths'

/** Публичная ссылка посетителя — id сессии запуска (run), не экскурсии */
export function visitorUrl(runId: string): string {
  return paths.visitor.session.absoluteUrl({ runId })
}
