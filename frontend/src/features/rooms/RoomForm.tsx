import { useRef, useState, type FormEvent } from 'react'
import {
  isValidSeatMapPath,
  type CreateRoomRequest,
  type RoomDto,
} from '../../../../contracts/room'
import { FileUpload } from '../../components/FileUpload'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import {
  emptyRoomForm,
  roomToFormValues,
  slugFromName,
  toRoomRequest,
  validateRoomForm,
  type RoomFormValues,
} from './roomFormUtils'
import styles from './RoomForm.module.css'

const MAX_SEAT_MAP_BYTES = 2 * 1024 * 1024
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])
const ALLOWED_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp']

function isValidSeatMapFile(file: File): boolean {
  const lowerName = file.name.toLowerCase()
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext))
  const hasAllowedMime = file.type === '' || ALLOWED_MIME_TYPES.has(file.type.toLowerCase())
  return hasAllowedExtension && hasAllowedMime
}

function validateSeatMapFile(file: File): string | undefined {
  if (!isValidSeatMapFile(file)) return 'Romkartet må være en PNG-, JPEG- eller WebP-fil.'
  if (file.size > MAX_SEAT_MAP_BYTES) return 'Romkartet kan ikke være større enn 2 MB.'
  return undefined
}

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
  const [seatMapPath, setSeatMapPath] = useState<string | null>(room?.seatMapPath ?? null)
  const [seatMapFile, setSeatMapFile] = useState<File | null>(null)
  const fileHasError = useRef(false)

  const errors = validateRoomForm(values)
  const visibleErrors = hasSubmitted ? errors : {}

  function updateField(field: keyof RoomFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)
    if (Object.keys(errors).length || fileHasError.current) return
    onSubmit({
      input: {
        ...toRoomRequest(values),
        seatMapPath,
      },
      seatMapFile,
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
        accept=".png,.jpg,.jpeg,.webp"
        helperText="PNG, JPEG eller WebP, maks 2 MB."
        removeLabel="Fjern romkart"
        disabled={disabled}
        file={seatMapFile}
        hasValue={seatMapPath !== null || seatMapFile !== null}
        placement="above"
        validate={validateSeatMapFile}
        onFileChange={setSeatMapFile}
        onRemove={() => {
          setSeatMapPath(null)
          setSeatMapFile(null)
        }}
        onValidationChange={(hasError) => {
          fileHasError.current = hasError
        }}
        renderPreview={(previewUrl) => {
          const displayedPreview =
            previewUrl ?? (seatMapPath && isValidSeatMapPath(seatMapPath) ? seatMapPath : null)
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
