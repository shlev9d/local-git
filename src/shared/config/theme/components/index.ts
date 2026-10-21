import type { Components, Theme } from '@mui/material/styles'
import { baselineComponents } from './baseline'
import { buttonComponents } from './button'
import { controlComponents } from './controls'
import { inputComponents } from './input'

export const components: Components<Theme> = {
  ...baselineComponents,
  ...buttonComponents,
  ...inputComponents,
  ...controlComponents,
}
