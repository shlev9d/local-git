import type { Components } from '@mui/material/styles'
import { controlHeight as H } from '../sizes'

export const buttonComponents: Components = {
  MuiButton: {
    defaultProps: { size: 'small', disableElevation: true },
    styleOverrides: {
      sizeSmall: {
        height: H.small,
        minHeight: H.small,
        paddingInline: 12,
      },
      sizeMedium: {
        height: H.medium,
        minHeight: H.medium,
        paddingInline: 16,
      },
      sizeLarge: {
        height: H.large,
        minHeight: H.large,
        paddingInline: 22,
      },
    },
  },
  MuiButtonGroup: {
    defaultProps: { size: 'small' },
  },
  MuiIconButton: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      sizeSmall: {
        width: H.small,
        height: H.small,
        padding: 4,
      },
      sizeMedium: {
        width: H.medium,
        height: H.medium,
        padding: 8,
      },
      sizeLarge: {
        width: H.large,
        height: H.large,
        padding: 12,
      },
    },
  },
  MuiFab: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: {
        width: H.large,
        height: H.large,
        minHeight: H.large,
      },
      sizeSmall: {
        width: H.small,
        height: H.small,
        minHeight: H.small,
      },
      sizeMedium: {
        width: H.medium,
        height: H.medium,
        minHeight: H.medium,
      },
    },
  },
}
