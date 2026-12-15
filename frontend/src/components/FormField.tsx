import { useId, type ComponentProps, type ReactNode } from 'react'
import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

interface BaseFieldProps<T extends FieldValues> {
  control: Control<T>
  name: FieldPath<T>
  label: string
  description?: string
  disabled?: boolean
}

interface FieldShellProps {
  id: string
  label: string
  description?: string
  error?: string
  children: ReactNode
}

function FieldShell({
  id,
  label,
  description,
  error,
  children,
}: FieldShellProps) {
  const descriptionId = description ? `${id}-description` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {description && (
        <p id={descriptionId} className="text-xs text-slate-600">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

type InputFieldProps<T extends FieldValues> = BaseFieldProps<T> &
  Omit<
    ComponentProps<'input'>,
    'id' | 'name' | 'value' | 'onChange' | 'onBlur' | 'ref' | 'disabled'
  >

export function InputField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  ...inputProps
}: InputFieldProps<T>) {
  const id = `${String(name)}-${useId()}`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell
          id={id}
          label={label}
          description={description}
          error={fieldState.error?.message}
        >
          <Input
            {...inputProps}
            {...field}
            id={id}
            value={field.value == null ? '' : String(field.value)}
            disabled={disabled}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={
              fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
            }
          />
        </FieldShell>
      )}
    />
  )
}

interface SelectFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  options: readonly { value: string; label: string }[]
  placeholder?: string
}

export function SelectField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  options,
  placeholder = 'Select an option',
}: SelectFieldProps<T>) {
  const id = `${String(name)}-${useId()}`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell
          id={id}
          label={label}
          description={description}
          error={fieldState.error?.message}
        >
          <Select
            value={field.value == null ? undefined : String(field.value)}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger
              id={id}
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={
                fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
              }
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FieldShell>
      )}
    />
  )
}

interface NumberFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  min?: number
  max?: number
  step?: number
  placeholder?: string
}

export function NumberField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  min,
  max,
  step = 1,
  placeholder,
}: NumberFieldProps<T>) {
  const id = `${String(name)}-${useId()}`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell
          id={id}
          label={label}
          description={description}
          error={fieldState.error?.message}
        >
          <Input
            id={id}
            name={field.name}
            ref={field.ref}
            type="number"
            min={min}
            max={max}
            step={step}
            placeholder={placeholder}
            value={field.value == null ? '' : String(field.value)}
            onBlur={field.onBlur}
            onChange={(event) =>
              field.onChange(
                event.currentTarget.value === ''
                  ? undefined
                  : event.currentTarget.valueAsNumber,
              )
            }
            disabled={disabled}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={
              fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
            }
          />
        </FieldShell>
      )}
    />
  )
}

interface TextareaFieldProps<T extends FieldValues> extends BaseFieldProps<T> {
  rows?: number
  placeholder?: string
}

export function TextareaField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  disabled,
  rows = 4,
  placeholder,
}: TextareaFieldProps<T>) {
  const id = `${String(name)}-${useId()}`
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <FieldShell
          id={id}
          label={label}
          description={description}
          error={fieldState.error?.message}
        >
          <Textarea
            {...field}
            id={id}
            value={field.value == null ? '' : String(field.value)}
            rows={rows}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={
              fieldState.error ? `${id}-error` : description ? `${id}-description` : undefined
            }
          />
        </FieldShell>
      )}
    />
  )
}
