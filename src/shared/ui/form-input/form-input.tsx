import FormControl from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import OutlinedInput, { type OutlinedInputProps } from '@mui/material/OutlinedInput'
import { useId, type ReactNode } from 'react'

export type FormInputProps = {
  label?: ReactNode
  helperText?: ReactNode
  required?: boolean
  fullWidth?: boolean
  error?: boolean
  disabled?: boolean
} & Omit<OutlinedInputProps, 'error' | 'disabled' | 'fullWidth'>

export function FormInput({
  label,
  helperText,
  required,
  fullWidth = true,
  error,
  disabled,
  id: idProp,
  sx,
  ...inputProps
}: FormInputProps) {
  const generatedId = useId()
  const id = idProp ?? generatedId
  const helperId = `${id}-helper`

  return (
    <FormControl required={required} fullWidth={fullWidth} error={error} disabled={disabled} sx={sx}>
      {label != null && label !== '' && <FormLabel htmlFor={id}>{label}</FormLabel>}
      <OutlinedInput
        id={id}
        required={required}
        error={error}
        disabled={disabled}
        aria-describedby={helperText ? helperId : undefined}
        {...inputProps}
      />
      {helperText != null && helperText !== '' ? (
        <FormHelperText id={helperId} sx={{ m: 0, ml: 0.5 }}>
          {helperText}
        </FormHelperText>
      ) : null}
    </FormControl>
  )
}
