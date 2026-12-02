import { useState, type FormEvent } from 'react'
import {
  isValidSeatMapPath,
  type CreateRoomRequest,
  type RoomDto,
} from '../../../../contracts/room'
import { FileUpload } from '../../components/FileUpload'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { useFileField } from '../../hooks/useFileField'
import { createFileRules } from '../../utils/fileRules'
import {
  emptyRoomForm,
  roomToFormValues,
  slugFromName,
  toRoomRequest,
  validateRoomForm,
  type RoomFormValues,
} from './roomFormUtils'
import styles from './RoomForm.module.css'

const SEAT_MAP_RULES = createFileRules({
  extensions: ['.png', '.jpg', '.jpeg', '.webp'],
  mimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
  typeError: 'Romkartet må være en PNG-, JPEG- eller WebP-fil.',
  sizeError: 'Romkartet kan ikke være større enn 2 MB.',
})

export interface RoomFormSubmitData {
  input: CreateRoomRequest
  seatMapFile: File | null
}

export interface RoomFormProps {
  id: string
  room?: RoomDto
  disabled?: boolean
  onSubmit: (data: RoomFormSubmitData) => void
}

export function RoomForm({ id, room, disabled = false, onSubmit }: RoomFormProps) {
  const [values, setValues] = useState<RoomFormValues>(() =>
    room ? roomToFormValues(room) : emptyRoomForm,
  )
  const [slugEdited, setSlugEdited] = useState(Boolean(room))
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const seatMap = useFileField(room?.seatMapPath ?? null)

  const errors = validateRoomForm(values)
  const visibleErrors = hasSubmitted ? errors : {}

  function updateField(field: keyof RoomFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)
    if (Object.keys(errors).length) return
    onSubmit({
      input: {
        ...toRoomRequest(values),
        seatMapPath: seatMap.path,
      },
      seatMapFile: seatMap.file,
    })
  }

  return (
    <form id={id} className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="Navn"
        value={values.name}
        onChange={(event) => {
          const name = event.target.value
          setValues((current) => ({
            ...current,
            name,
            slug: slugEdited ? current.slug : slugFromName(name),
          }))
        }}
        required
        disabled={disabled}
        error={visibleErrors.name}
      />
      <TextField
        label="Slug"
        value={values.slug}
        onChange={(event) => {
          setSlugEdited(true)
          updateField('slug', event.target.value)
        }}
        required
        maxLength={50}
        disabled={disabled}
        helperText="Må være unik. Bruk små bokstaver, tall og enkle bindestreker."
        error={visibleErrors.slug}
      />
      <TextArea
        label="Beskrivelse"
        value={values.description}
        onChange={(event) => updateField('description', event.target.value)}
        rows={4}
        disabled={disabled}
      />
      <TextField
        label="Maks dager frem i tid"
        type="number"
        min={1}
        step={1}
        value={values.maxDaysAhead}
        onChange={(event) => updateField('maxDaysAhead', event.target.value)}
        disabled={disabled}
        error={visibleErrors.maxDaysAhead}
      />

      <FileUpload
        label="Romkart (valgfritt)"
        helperText="PNG, JPEG eller WebP, maks 2 MB."
        removeLabel="Fjern romkart"
        disabled={disabled}
        placement="above"
        {...SEAT_MAP_RULES}
        {...seatMap.uploadProps}
        renderPreview={(previewUrl) => {
          const savedPath = seatMap.path
          const displayedPreview =
            previewUrl ?? (savedPath && isValidSeatMapPath(savedPath) ? savedPath : null)
          return displayedPreview ? (
            <img
              src={displayedPreview}
              alt={`Forhåndsvisning av romkart${values.name ? ` for ${values.name}` : ''}`}
            />
          ) : null
        }}
      />
    </form>
  )
}
