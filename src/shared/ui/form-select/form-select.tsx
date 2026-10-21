import FormControl, { type FormControlProps } from '@mui/material/FormControl'
import FormHelperText from '@mui/material/FormHelperText'
import FormLabel from '@mui/material/FormLabel'
import Select, { type SelectProps } from '@mui/material/Select'
import { useId, type ReactNode } from 'react'

export type FormSelectProps = {
  label?: ReactNode
  helperText?: ReactNode
  required?: boolean
  fullWidth?: boolean
  error?: boolean
  disabled?: boolean
  children: ReactNode
  onClick?: FormControlProps['onClick']
  onMouseDown?: FormControlProps['onMouseDown']
} & Omit<SelectProps, 'error' | 'disabled' | 'fullWidth' | 'label' | 'variant'>

export function FormSelect({
  label,
  helperText,
  required,
  fullWidth = true,
  error,
  disabled,
  id: idProp,
  sx,
  children,
  onClick,
  onMouseDown,
  ...selectProps
}: FormSelectProps) {
  const generatedId = useId()
  const id = idProp ?? generatedId
  const labelId = `${id}-label`
  const helperId = `${id}-helper`

  return (
    <FormControl
      required={required}
      fullWidth={fullWidth}
      error={error}
      disabled={disabled}
      sx={sx}
      onClick={onClick}
      onMouseDown={onMouseDown}
    >
      {label != null && label !== '' && (
        <FormLabel id={labelId} htmlFor={id}>
          {label}
        </FormLabel>
      )}
      <Select
        id={id}
        labelId={label ? labelId : undefined}
        required={required}
        error={error}
        disabled={disabled}
        aria-describedby={helperText ? helperId : undefined}
        {...selectProps}
      >
        {children}
      </Select>
      {helperText != null && helperText !== '' ? (
        <FormHelperText id={helperId} sx={{ m: 0, ml: 0.5 }}>
          {helperText}
        </FormHelperText>
      ) : null}
    </FormControl>
  )
}
