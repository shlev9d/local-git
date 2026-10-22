/** Правый inset FAB-стека (совпадает с `right` в SideMenu). */
export const MOBILE_FAB_INSET_PX = 16

/** Нижний inset FAB (совпадает с `py: 1` футера гида/visitor — 8px). */
export const MOBILE_FAB_BOTTOM_PX = 8

/**
 * Слот одной FAB: medium IconButton (40) + Stack spacing 1 (8).
 * Страницы считают `pr` футера от этого значения.
 */
export const MOBILE_FAB_SLOT_PX = 48

/** Высота medium IconButton — слот действия в футере на xs. */
export const MOBILE_FOOTER_ACTION_MIN_HEIGHT_PX = 40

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

/**
 * Общий Stack футера гида и visitor: одна высота на xs,
 * справа запас под FAB — одинаково с кнопкой и без.
 */
export function mobileRunFooterSx(fabCount: number) {
  return {
    pr: { xs: mobileFabClearancePr(fabCount), md: 0 },
    minHeight: { xs: MOBILE_FOOTER_ACTION_MIN_HEIGHT_PX, md: 'auto' },
    alignItems: 'center',
  } as const
}
