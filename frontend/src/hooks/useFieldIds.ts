import { useId } from 'react'

export function useFieldIds(helperText?: string, error?: string) {
  const id = useId()
  const helperId = `${id}-helper`
  const errorId = `${id}-error`
  const describedBy =
    [helperText && helperId, error && errorId].filter(Boolean).join(' ') || undefined

  return { id, helperId, errorId, describedBy }
}
