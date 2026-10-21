import type { Components, Theme } from '@mui/material/styles'
import { controlHeight as H } from '../sizes'

/** Фиксированная высота + flex-центрирование текста (без height:100% на input). */
const singleLineRoot = {
  '&:not(.MuiInputBase-multiline)': {
    height: H.medium,
    boxSizing: 'border-box',
    alignItems: 'center',
  },
  '&.MuiInputBase-sizeSmall:not(.MuiInputBase-multiline)': {
    height: H.small,
  },
} as const

const singleLineInput = {
  paddingTop: 0,
  paddingBottom: 0,
  height: 'auto',
  lineHeight: 'normal',
  boxSizing: 'border-box' as const,
}

/**
 * Single-line: padding на input.
 * Multiline: padding на root (дефолт MUI) → на textarea только 0.
 * В MUI 9 нет класса inputMultiline — ветка через ownerState.
 */
function outlinedInputStyles({ ownerState }: { ownerState: { multiline?: boolean } }) {
  return {
    ...singleLineInput,
    ...(ownerState.multiline ? { padding: 0 } : { paddingInline: 14 }),
  }
}

function filledInputStyles({ ownerState }: { ownerState: { multiline?: boolean } }) {
  return {
    ...singleLineInput,
    ...(ownerState.multiline ? { padding: 0 } : { paddingInline: 12 }),
  }
}

export const inputComponents: Components<Theme> = {
  MuiTextField: {
    defaultProps: { size: 'small' },
  },
  MuiFormControl: {
    defaultProps: { size: 'small' },
  },
  MuiInputBase: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: ({ ownerState }) => ({
        ...singleLineInput,
        ...(ownerState.multiline ? { padding: 0 } : null),
      }),
    },
  },
  MuiOutlinedInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: outlinedInputStyles,
    },
  },
  MuiFilledInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: filledInputStyles,
    },
  },
  MuiInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: ({ ownerState }) => ({
        ...singleLineInput,
        ...(ownerState.multiline ? { padding: 0 } : null),
      }),
    },
  },
  MuiSelect: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      select: {
        ...singleLineInput,
        display: 'flex',
        alignItems: 'center',
        minHeight: 'unset',
        paddingInline: 14,
      },
    },
  },
  MuiAutocomplete: {
    defaultProps: { size: 'small' },
  },
}
