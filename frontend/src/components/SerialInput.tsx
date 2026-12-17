import { useState } from 'react'

export interface SerialInputProps {
  id: string
  label: string
  value: string[]
  quantity: number
  onChange: (value: string[]) => void
  error?: string
}

export function SerialInput({
  id,
  label,
  value,
  quantity,
  onChange,
  error,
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

  function parseInput(rawValue: string) {
    setRawValue(rawValue)
    const serials = rawValue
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
        className="text-sm font-medium text-slate-800"
      >
        {label}
      </label>
      <textarea
        id={id}
        aria-label={label}
        aria-invalid={Boolean(error) || !countMatches}
        aria-describedby={error ? errorId : descriptionId}
        value={rawValue}
        onChange={(event) => parseInput(event.currentTarget.value)}
        rows={4}
        placeholder={'SERIAL-001\nSERIAL-002'}
        className="min-h-24 w-full resize-y rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-950 outline-none placeholder:text-slate-400 focus-visible:border-slate-950 focus-visible:ring-2 focus-visible:ring-slate-950/10 aria-invalid:border-red-700 aria-invalid:ring-2 aria-invalid:ring-red-700/10"
      />
      <p
        id={descriptionId}
        className={`text-xs ${countMatches ? 'text-slate-600' : 'text-red-700'}`}
      >
        {normalizedCount} / {quantity} serials entered
      </p>
      {error && (
        <p id={errorId} role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}
