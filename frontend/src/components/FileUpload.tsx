import { useId, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { Button } from './Button'
import { useFilePreview } from '../hooks/useFilePreview'
import styles from './FileUpload.module.css'

export interface FileUploadProps {
  label: string
  accept: string
  helperText: string
  removeLabel: string
  disabled?: boolean
  file: File | null
  hasValue: boolean
  validate: (file: File) => string | undefined
  onFileChange: (file: File | null) => void
  onRemove: () => void
  onValidationChange?: (hasError: boolean) => void
  renderPreview: (previewUrl: string | null) => ReactNode
  placement?: 'inline' | 'above'
}

export function FileUpload({
  label,
  accept,
  helperText,
  removeLabel,
  disabled = false,
  file,
  hasValue,
  validate,
  onFileChange,
  onRemove,
  onValidationChange,
  renderPreview,
  placement = 'inline',
}: FileUploadProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string>()
  const previewUrl = useFilePreview(file)
  const preview = renderPreview(previewUrl)

  function clearError() {
    setError(undefined)
    onValidationChange?.(false)
  }

  function resetInput() {
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null
    if (!selectedFile) {
      onFileChange(null)
      clearError()
      return
    }

    const validationError = validate(selectedFile)
    if (validationError) {
      onFileChange(null)
      setError(validationError)
      onValidationChange?.(true)
      resetInput()
      return
    }

    onFileChange(selectedFile)
    clearError()
  }

  function handleRemove() {
    onRemove()
    clearError()
    resetInput()
  }

  return (
    <div className={styles.field} data-placement={placement}>
      <label className={styles.label} htmlFor={inputId}>
        {label}
      </label>
      {placement === 'above' && preview != null && (
        <div className={styles.abovePreview}>{preview}</div>
      )}
      <div className={styles.row}>
        {placement === 'inline' && <div className={styles.inlinePreview}>{preview}</div>}
        <input
          id={inputId}
          ref={inputRef}
          className={styles.fileInput}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={disabled}
        />
        {hasValue && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={handleRemove}
          >
            {removeLabel}
          </Button>
        )}
      </div>
      <span className={styles.helper}>{helperText}</span>
      {error && <span className={styles.error}>{error}</span>}
    </div>
  )
}
