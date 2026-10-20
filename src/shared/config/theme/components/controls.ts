import type { Components } from '@mui/material/styles'
import { controlHeight as H } from '../sizes'

export const controlComponents: Components = {
  MuiCheckbox: {
    defaultProps: { size: 'small' },
  },
  MuiRadio: {
    defaultProps: { size: 'small' },
  },
  MuiSwitch: {
    defaultProps: { size: 'small' },
  },
  MuiChip: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: {
        height: H.medium,
      },
      sizeSmall: {
        height: H.small,
      },
    },
  },
  MuiRating: {
    defaultProps: { size: 'small' },
  },
  MuiToggleButton: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      sizeSmall: {
        height: H.small,
        minHeight: H.small,
        paddingInline: 8,
      },
      sizeMedium: {
        height: H.medium,
        minHeight: H.medium,
        paddingInline: 12,
      },
      sizeLarge: {
        height: H.large,
        minHeight: H.large,
        paddingInline: 16,
      },
    },
  },
  MuiToggleButtonGroup: {
    defaultProps: { size: 'small' },
  },
  MuiSvgIcon: {
    defaultProps: { fontSize: 'small' },
  },
}
