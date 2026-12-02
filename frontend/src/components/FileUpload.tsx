import { useRef, type ChangeEvent, type ReactNode } from 'react'
import { Button } from './Button'
import { useFieldIds } from '../hooks/useFieldIds'
import { useFilePreview } from '../hooks/useFilePreview'
import styles from './FileUpload.module.css'

export interface FileUploadProps {
  label: string
  accept: string
  helperText?: string
  removeLabel?: string
  disabled?: boolean
  file: File | null
  error?: string
  canRemove: boolean
  validate: (file: File) => string | undefined
  onFileChange: (file: File | null) => void
  onReject: (error: string) => void
  onRemove: () => void
  renderPreview: (previewUrl: string | null) => ReactNode
  placement?: 'inline' | 'above'
}

export function FileUpload({
  label,
  accept,
  helperText,
  removeLabel = 'Fjern',
  disabled = false,
  file,
  error,
  canRemove,
  validate,
  onFileChange,
  onReject,
  onRemove,
  renderPreview,
  placement = 'inline',
}: FileUploadProps) {
  const { id, helperId, errorId, describedBy } = useFieldIds(helperText, error)
  const inputRef = useRef<HTMLInputElement>(null)
  const previewUrl = useFilePreview(file)
  const preview = renderPreview(previewUrl)

  function resetInput() {
    if (inputRef.current) inputRef.current.value = ''
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selectedFile = event.target.files?.[0] ?? null
    const validationError = selectedFile && validate(selectedFile)

    if (validationError) {
      onReject(validationError)
      resetInput()
      return
    }

    onFileChange(selectedFile)
  }

  function handleRemove() {
    onRemove()
    resetInput()
  }

  return (
    <div className={styles.field} data-placement={placement}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {placement === 'above' && preview != null && (
        <div className={styles.abovePreview}>{preview}</div>
      )}
      <div className={styles.row}>
        {placement === 'inline' && <div className={styles.inlinePreview}>{preview}</div>}
        <input
          id={id}
          ref={inputRef}
          className={styles.fileInput}
          type="file"
          accept={accept}
          onChange={handleFileChange}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
        />
        {canRemove && (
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
      {helperText && (
        <span className={styles.helper} id={helperId}>
          {helperText}
        </span>
      )}
      {error && (
        <span className={styles.error} id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
