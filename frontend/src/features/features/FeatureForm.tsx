import { useRef, useState, type FormEvent } from 'react'
import type { FeatureCategory, FeatureDto } from '../../../../contracts/feature'
import { FileUpload } from '../../components/FileUpload'
import { FeatureIcon } from '../../components/FeatureIcons'
import { FormActions } from '../../components/FormActions'
import { Select, type SelectOption } from '../../components/Select'
import { TextArea } from '../../components/TextArea'
import { TextField } from '../../components/TextField'
import { CATEGORY_TITLES, FEATURE_CATEGORY_LIST } from './featureCategories'
import styles from './FeatureForm.module.css'

const MAX_NAME_LENGTH = 50
const MAX_ICON_SIZE_BYTES = 100 * 1024

const CATEGORY_OPTIONS: SelectOption[] = FEATURE_CATEGORY_LIST.map((category) => ({
  value: category,
  label: CATEGORY_TITLES[category],
}))

export interface FeatureFormValues {
  name: string
  category: FeatureCategory
  description: string | null
  iconPath: string | null
  iconFile: File | null
}

export interface FeatureFormProps {
  initialValues?: Pick<FeatureDto, 'name' | 'category' | 'description' | 'iconPath'>
  isSaving?: boolean
  onCancel: () => void
  onSubmit: (values: FeatureFormValues) => void
}

function isFeatureCategory(value: string): value is FeatureCategory {
  return (FEATURE_CATEGORY_LIST as readonly string[]).includes(value)
}

function isValidSvgFile(file: File): boolean {
  const hasSvgMime = file.type === 'image/svg+xml' || file.type === ''
  const hasSvgExtension = file.name.toLowerCase().endsWith('.svg')
  return hasSvgMime && hasSvgExtension
}

function validateIconFile(file: File): string | undefined {
  if (!isValidSvgFile(file)) return 'Ikonet må være en SVG-fil (.svg).'
  if (file.size > MAX_ICON_SIZE_BYTES) return 'Ikonfilen kan ikke være større enn 100 KB.'
  return undefined
}

export function FeatureForm({
  initialValues,
  isSaving = false,
  onCancel,
  onSubmit,
}: FeatureFormProps) {
  const [name, setName] = useState(initialValues?.name ?? '')
  const [category, setCategory] = useState<FeatureCategory | null>(initialValues?.category ?? null)
  const [description, setDescription] = useState(initialValues?.description ?? '')
  const [iconPath, setIconPath] = useState<string | null>(initialValues?.iconPath ?? null)
  const [iconFile, setIconFile] = useState<File | null>(null)
  const fileHasError = useRef(false)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const trimmedName = name.trim()
  const nameError = !hasSubmitted
    ? undefined
    : trimmedName.length === 0
      ? 'Navn er obligatorisk.'
      : trimmedName.length > MAX_NAME_LENGTH
        ? 'Navn kan maks være 50 tegn.'
        : undefined

  const categoryError = hasSubmitted && category === null ? 'Kategori er obligatorisk.' : undefined

  const isDirty =
    trimmedName.length > 0 ||
    category !== null ||
    description.trim().length > 0 ||
    iconFile !== null ||
    iconPath !== (initialValues?.iconPath ?? null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasSubmitted(true)

    if (trimmedName.length === 0 || trimmedName.length > MAX_NAME_LENGTH) return
    if (category === null) return
    if (fileHasError.current) return

    onSubmit({
      name: trimmedName,
      category,
      description: description.trim() || null,
      iconPath,
      iconFile,
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <TextField
        label="Navn"
        value={name}
        onChange={(event) => setName(event.target.value)}
        required
        maxLength={MAX_NAME_LENGTH}
        disabled={isSaving}
        error={nameError}
      />

      <Select
        label="Kategori"
        options={CATEGORY_OPTIONS}
        value={category}
        placeholder="Velg kategori"
        onChange={(value) => {
          if (isFeatureCategory(value)) {
            setCategory(value)
          }
        }}
        disabled={isSaving}
      />
      {categoryError && <span className={styles.error}>{categoryError}</span>}

      <TextArea
        label="Beskrivelse"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        rows={3}
        disabled={isSaving}
      />

      <FileUpload
        label="Ikon (valgfritt)"
        accept=".svg,image/svg+xml"
        helperText="Kun SVG-filer (.svg), maks 100 KB."
        removeLabel="Fjern ikon"
        disabled={isSaving}
        file={iconFile}
        hasValue={iconPath !== null || iconFile !== null}
        validate={validateIconFile}
        onFileChange={setIconFile}
        onRemove={() => {
          setIconPath(null)
          setIconFile(null)
        }}
        onValidationChange={(hasError) => {
          fileHasError.current = hasError
        }}
        renderPreview={(previewUrl) => <FeatureIcon iconPath={previewUrl ?? iconPath} />}
      />

      <FormActions isDirty={isDirty} isSaving={isSaving} onCancel={onCancel} />
    </form>
  )
}
