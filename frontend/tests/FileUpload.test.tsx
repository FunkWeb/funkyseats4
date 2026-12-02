import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FileUpload, type FileUploadProps } from '../src/components/FileUpload'
import { FeatureForm } from '../src/features/features/FeatureForm'
import { FEATURE_CATEGORY_LIST } from '../src/features/features/featureCategories'
import { useFileField } from '../src/hooks/useFileField'
import { createFileRules } from '../src/utils/fileRules'

const SVG_RULES = createFileRules({
  extensions: ['.svg'],
  mimeTypes: ['image/svg+xml'],
  maxBytes: 4,
  typeError: 'Ugyldig filtype.',
  sizeError: 'Filen er for stor.',
})

const svgFile = (content = 'svg') => new File([content], 'icon.svg', { type: 'image/svg+xml' })

function ConnectedFileUpload({
  initialPath = null,
  onRemove,
}: {
  initialPath?: string | null
  onRemove?: () => void
}) {
  const field = useFileField(initialPath)

  return (
    <FileUpload
      label="Ikon"
      helperText="Velg en SVG-fil."
      removeLabel="Fjern ikon"
      {...SVG_RULES}
      {...field.uploadProps}
      onRemove={() => {
        field.uploadProps.onRemove()
        onRemove?.()
      }}
      renderPreview={() => null}
    />
  )
}

function renderFileUpload(overrides: Partial<FileUploadProps> = {}) {
  const props: FileUploadProps = {
    label: 'Ikon',
    helperText: 'Velg en SVG-fil.',
    file: null,
    canRemove: false,
    onFileChange: vi.fn(),
    onReject: vi.fn(),
    onRemove: vi.fn(),
    renderPreview: () => null,
    ...SVG_RULES,
    ...overrides,
  }
  render(<FileUpload {...props} />)
  return props
}

describe('FileUpload', () => {
  it('accepts a valid file', async () => {
    const user = userEvent.setup()
    const file = svgFile()
    const { onFileChange, onReject } = renderFileUpload()

    await user.upload(screen.getByLabelText('Ikon'), file)

    expect(onFileChange).toHaveBeenCalledWith(file)
    expect(onReject).not.toHaveBeenCalled()
  })

  it('rejects an invalid file type and resets the input', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const { onFileChange, onReject } = renderFileUpload()

    const input = screen.getByLabelText<HTMLInputElement>('Ikon')
    await user.upload(input, new File(['png'], 'image.png', { type: 'image/png' }))

    expect(onReject).toHaveBeenCalledWith('Ugyldig filtype.')
    expect(onFileChange).not.toHaveBeenCalled()
    expect(input.value).toBe('')
  })

  it('shows the rejection error accessibly and clears it on a valid pick', async () => {
    const user = userEvent.setup()
    render(<ConnectedFileUpload />)

    const input = screen.getByLabelText('Ikon')
    await user.upload(input, svgFile('12345'))

    expect(screen.getByRole('alert')).toHaveTextContent('Filen er for stor.')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('Velg en SVG-fil. Filen er for stor.')

    await user.upload(input, svgFile())

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-invalid', 'false')
  })

  it('removes a selected file and only shows the remove button when a value exists', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<ConnectedFileUpload onRemove={onRemove} />)

    expect(screen.queryByRole('button', { name: 'Fjern ikon' })).not.toBeInTheDocument()

    const input = screen.getByLabelText<HTMLInputElement>('Ikon')
    await user.upload(input, svgFile())
    await user.click(screen.getByRole('button', { name: 'Fjern ikon' }))

    expect(onRemove).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Fjern ikon' })).not.toBeInTheDocument()
    expect(input.value).toBe('')
  })

  it('shows the remove button for an existing saved path', () => {
    render(<ConnectedFileUpload initialPath="/icons/wifi.svg" />)

    expect(screen.getByRole('button', { name: 'Fjern ikon' })).toBeInTheDocument()
  })
})

describe('FeatureForm icon upload', () => {
  it('still submits after a rejected icon on the optional field', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const onSubmit = vi.fn()
    render(<FeatureForm onCancel={vi.fn()} onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText('Navn'), 'Wifi')
    await user.selectOptions(screen.getByLabelText('Kategori'), FEATURE_CATEGORY_LIST[0])
    await user.upload(
      screen.getByLabelText('Ikon (valgfritt)'),
      new File(['png'], 'icon.png', { type: 'image/png' }),
    )
    expect(screen.getByRole('alert')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Lagre' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'Wifi', iconFile: null, iconPath: null }),
    )
  })
})
