import { buildUrl, type ParamRecord, type QueryRecord } from './url-builder'

type UrlArgs<TParams extends ParamRecord, TQParams extends QueryRecord> =
  [TParams] extends [never]
    ? [params?: ParamRecord, queryParams?: TQParams]
    : [params: TParams, queryParams?: TQParams]

/** Путь роутера + сборка URL (как в Nemesis). */
export class AppRoute<
  TParams extends ParamRecord = never,
  TQParams extends QueryRecord = QueryRecord,
> {
  /** Полный путь шаблона: `/cabinet/excursions/:id` */
  public readonly path: string
  /**
   * Относительно корня layout (для nested `<Route>`):
   * `/cabinet` + `excursions/:id/stats` → `excursions/:id/stats`.
   */
  public readonly relativePath: string
  private readonly rootPath: string

  constructor(path: string, rootPath: string = path) {
    this.path = path
    this.rootPath = rootPath
    this.relativePath =
      path === rootPath
        ? ''
        : path.startsWith(`${rootPath}/`)
          ? path.slice(rootPath.length + 1)
          : path.replace(/^\//, '')
  }

  /** Дочерний маршрут с тем же layout-корнем. */
  public child<
    TChildParams extends ParamRecord = never,
    TChildQuery extends QueryRecord = QueryRecord,
  >(segment: string): AppRoute<TChildParams, TChildQuery> {
    const childPath = `${this.path}/${segment.replace(/^\//, '')}`
    return new AppRoute<TChildParams, TChildQuery>(childPath, this.rootPath)
  }

  public url(...args: UrlArgs<TParams, TQParams>): string {
    const [params, queryParams] = args
    return buildUrl(this.path, params, queryParams)
  }

  public absoluteUrl(...args: UrlArgs<TParams, TQParams>): string {
    return `${window.location.origin}${this.url(...args)}`
  }
}
