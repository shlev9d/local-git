import type { Components } from '@mui/material/styles'
import { baselineComponents } from './baseline'
import { buttonComponents } from './button'
import { controlComponents } from './controls'
import { inputComponents } from './input'

export const components: Components = {
  ...baselineComponents,
  ...buttonComponents,
  ...inputComponents,
  ...controlComponents,
}
