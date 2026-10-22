/** Правый inset FAB-стека (совпадает с `right: 16` в SideMenu). */
export const MOBILE_FAB_INSET_PX = 16

/**
 * Слот одной FAB: medium IconButton (40) + Stack spacing 1 (8).
 * Страницы считают `pr` футера / `pb` контента от этого значения.
 */
export const MOBILE_FAB_SLOT_PX = 48

/** Ширина desktop-сайдбара. */
export const SIDE_MENU_WIDTH_PX = 280

type MobileFabFlags = {
  map?: boolean
  qr?: boolean
  gallery?: boolean
}

/** Burger всегда есть; map / qr / gallery — по флагу. */
export function countMobileFabs(flags: MobileFabFlags = {}): number {
  return 1 + (flags.map ? 1 : 0) + (flags.qr ? 1 : 0) + (flags.gallery ? 1 : 0)
}

/** `pr` для футера на xs, чтобы не перекрывать FAB. */
export function mobileFabClearancePr(fabCount: number): string {
  return `${MOBILE_FAB_INSET_PX + fabCount * MOBILE_FAB_SLOT_PX}px`
}

/** `pb` контента на xs, чтобы низ списка не уходил под FAB. */
export function mobileFabClearancePb(fabCount: number): string {
  return `${MOBILE_FAB_INSET_PX + fabCount * MOBILE_FAB_SLOT_PX}px`
}
