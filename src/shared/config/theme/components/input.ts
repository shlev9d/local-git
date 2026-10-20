import type { Components } from '@mui/material/styles'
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

export const inputComponents: Components = {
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
      input: singleLineInput,
    },
  },
  MuiOutlinedInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: { ...singleLineInput, paddingInline: 14 },
      inputSizeSmall: { ...singleLineInput, paddingInline: 14 },
    },
  },
  MuiFilledInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: { ...singleLineInput, paddingInline: 12 },
      inputSizeSmall: { ...singleLineInput, paddingInline: 12 },
    },
  },
  MuiInput: {
    defaultProps: { size: 'small' },
    styleOverrides: {
      root: singleLineRoot,
      input: singleLineInput,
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
