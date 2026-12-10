import { useRef, type KeyboardEvent } from 'react'
import { classNames } from '../utils/classNames'
import styles from './PeriodToggle.module.css'

export interface PeriodToggleOption<T extends string> {
  value: T
  label: string
  ariaLabel?: string
  taken?: boolean
  disabled?: boolean
  reason?: string
}

export interface PeriodToggleProps<T extends string> {
  options: PeriodToggleOption<T>[]
  value: T | null
  onChange: (value: T) => void
  label: string
  className?: string
}

const NEXT_KEYS = ['ArrowRight', 'ArrowDown']
const PREVIOUS_KEYS = ['ArrowLeft', 'ArrowUp']

export function PeriodToggle<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: PeriodToggleProps<T>) {
  const segmentRefs = useRef<(HTMLButtonElement | null)[]>([])

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = NEXT_KEYS.includes(event.key) ? 1 : PREVIOUS_KEYS.includes(event.key) ? -1 : 0
    if (step === 0) return

    const enabledOptions = options
      .map((option, index) => ({ option, index }))
      .filter(({ option }) => !option.disabled)
    if (enabledOptions.length === 0) return

    event.preventDefault()
    const currentIndex = enabledOptions.findIndex(({ option }) => option.value === value)
    const startIndex = currentIndex < 0 ? (step > 0 ? -1 : 0) : currentIndex
    const nextIndex = (startIndex + step + enabledOptions.length) % enabledOptions.length
    const { option, index } = enabledOptions[nextIndex]
    onChange(option.value)
    segmentRefs.current[index]?.focus()
  }

  const firstEnabledIndex = options.findIndex((option) => !option.disabled)

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={classNames(styles.track, className)}
      onKeyDown={handleKeyDown}
    >
      {options.map((option, index) => {
        const checked = option.value === value
        const accessibleName = [
          option.ariaLabel ?? option.label,
          option.taken ? 'opptatt' : undefined,
          option.reason,
        ]
          .filter(Boolean)
          .join(', ')
        const isTabStop =
          !option.disabled && (checked || (value === null && index === firstEnabledIndex))

        return (
          <button
            key={option.value}
            ref={(element) => {
              segmentRefs.current[index] = element
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={accessibleName}
            disabled={option.disabled}
            title={option.reason}
            tabIndex={isTabStop ? 0 : -1}
            className={classNames(
              styles.segment,
              checked && styles.selected,
              option.taken && styles.taken,
              option.disabled && styles.disabled,
            )}
            onClick={() => onChange(option.value)}
          >
            {option.label}
            {option.reason && <span className={styles.reason}>{option.reason}</span>}
          </button>
        )
      })}
    </div>
  )
}
