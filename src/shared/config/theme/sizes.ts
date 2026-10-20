/** Высоты control-компонентов: small / medium / large */
export const controlHeight = {
  small: 32,
  medium: 40,
  large: 48,
} as const

export type ControlSize = keyof typeof controlHeight
