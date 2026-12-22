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
  required?: boolean
}

interface FieldShellProps {
  id: string
  label: string
  description?: string
  error?: string
  required?: boolean
  children: ReactNode
}

function FieldShell({
  id,
  label,
  description,
  error,
  required,
  children,
}: FieldShellProps) {
  const descriptionId = description ? `${id}-description` : undefined
  const errorId = error ? `${id}-error` : undefined

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-foreground">
        {label}
        {required && (
          <>
            <span aria-hidden="true" className="ml-1 text-destructive">*</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </Label>
      {children}
      {description && (
        <p id={descriptionId} className="text-xs text-muted">
          {description}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

function getDescribedByIds(
  id: string,
  description?: string,
  error?: string,
): string | undefined {
  const ids = [
    description ? `${id}-description` : null,
    error ? `${id}-error` : null,
  ].filter((value): value is string => value !== null)
  return ids.length > 0 ? ids.join(' ') : undefined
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
  required,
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
          required={required}
        >
          <Input
            {...inputProps}
            {...field}
            id={id}
            value={field.value == null ? '' : String(field.value)}
            disabled={disabled}
            required={required}
            aria-required={required || undefined}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={getDescribedByIds(
              id,
              description,
              fieldState.error?.message,
            )}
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
  required,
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
          required={required}
        >
          <Select
            value={field.value == null ? undefined : String(field.value)}
            onValueChange={field.onChange}
            disabled={disabled}
          >
            <SelectTrigger
              id={id}
              aria-required={required || undefined}
              aria-invalid={Boolean(fieldState.error)}
              aria-describedby={getDescribedByIds(
                id,
                description,
                fieldState.error?.message,
              )}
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
  required,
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
          required={required}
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
            className="tabular-nums"
            disabled={disabled}
            required={required}
            aria-required={required || undefined}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={getDescribedByIds(
              id,
              description,
              fieldState.error?.message,
            )}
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
  required,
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
          required={required}
        >
          <Textarea
            {...field}
            id={id}
            value={field.value == null ? '' : String(field.value)}
            rows={rows}
            placeholder={placeholder}
            disabled={disabled}
            required={required}
            aria-required={required || undefined}
            aria-invalid={Boolean(fieldState.error)}
            aria-describedby={getDescribedByIds(
              id,
              description,
              fieldState.error?.message,
            )}
          />
        </FieldShell>
      )}
    />
  )
}
