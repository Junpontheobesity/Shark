import { useState } from 'react'

export interface SerialInputProps {
  id: string
  label: string
  value: string[]
  quantity: number
  onChange: (value: string[]) => void
  error?: string
  helperText?: string
  disabled?: boolean
}

export function SerialInput({
  id,
  label,
  value,
  quantity,
  onChange,
  error,
  helperText,
  disabled = false,
}: SerialInputProps) {
  const valueText = value.join('\n')
  const [previousValueText, setPreviousValueText] = useState(valueText)
  const [rawValue, setRawValue] = useState(valueText)

  if (valueText !== previousValueText) {
    setPreviousValueText(valueText)
    setRawValue(valueText)
  }

  const normalizedCount = value
    .map((serial) => serial.trim())
    .filter(Boolean).length
  const countMatches = quantity > 0 && normalizedCount === quantity
  const descriptionId = `${id}-description`
  const errorId = `${id}-error`

  function parseInput(nextRaw: string) {
    setRawValue(nextRaw)
    const serials = nextRaw
      .split('\n')
      .map((serial) => serial.trim())
      .filter(Boolean)
      .map((serial) => serial.toUpperCase())
    onChange(serials)
  }

  return (
    <div className="space-y-1.5 sm:col-span-full">
      <label
        htmlFor={id}
        className="text-xs font-medium text-secondary"
      >
        {label}
      </label>
      <textarea
        id={id}
        aria-label={label}
        aria-invalid={Boolean(error) || !countMatches}
        aria-describedby={error ? errorId : descriptionId}
        disabled={disabled}
        value={rawValue}
        onChange={(event) => parseInput(event.currentTarget.value)}
        rows={4}
        placeholder={'SERIAL-001\nSERIAL-002'}
        className="min-h-24 w-full resize-y rounded-md border border-border-strong bg-surface px-3 py-2 font-mono text-xs text-foreground outline-none transition-colors placeholder:text-muted hover:border-border-hover focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/15 disabled:cursor-not-allowed disabled:bg-surface-subtle disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/15"
      />
      <p
        id={descriptionId}
        className={`text-xs tabular-nums ${countMatches ? 'text-in-stock' : 'text-destructive'}`}
      >
        {normalizedCount} / {quantity} serials entered
        {helperText ? ` · ${helperText}` : ''}
      </p>
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
