import { useState } from 'react'
import { render, renderHook, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FileUpload } from '../src/components/FileUpload'
import { useFilePreview } from '../src/hooks/useFilePreview'

const MAX_FILE_SIZE = 4

afterEach(() => {
  vi.restoreAllMocks()
})

function validateFile(file: File): string | undefined {
  if (file.type !== 'image/svg+xml') return 'Ugyldig filtype.'
  if (file.size > MAX_FILE_SIZE) return 'Filen er for stor.'
  return undefined
}

function StatefulFileUpload({ onRemove = vi.fn() }: { onRemove?: () => void }) {
  const [file, setFile] = useState<File | null>(null)

  return (
    <FileUpload
      label="Ikon"
      accept=".svg,image/svg+xml"
      helperText="Velg en SVG-fil."
      removeLabel="Fjern ikon"
      file={file}
      hasValue={file !== null}
      validate={validateFile}
      onFileChange={setFile}
      onRemove={() => {
        setFile(null)
        onRemove()
      }}
      renderPreview={() => null}
    />
  )
}

describe('FileUpload', () => {
  it('creates and revokes preview URLs when the file changes and on unmount', () => {
    const firstFile = new File(['first'], 'first.svg', { type: 'image/svg+xml' })
    const secondFile = new File(['second'], 'second.svg', { type: 'image/svg+xml' })
    const createObjectURL = vi.spyOn(URL, 'createObjectURL')
    const revokeObjectURL = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    createObjectURL.mockReturnValueOnce('blob:first').mockReturnValueOnce('blob:second')

    const { result, rerender, unmount } = renderHook(
      ({ file }: { file: File | null }) => useFilePreview(file),
      { initialProps: { file: firstFile } },
    )

    expect(createObjectURL).toHaveBeenCalledWith(firstFile)
    expect(result.current).toBe('blob:first')

    rerender({ file: secondFile })

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:first')
    expect(createObjectURL).toHaveBeenCalledWith(secondFile)
    expect(result.current).toBe('blob:second')

    unmount()

    expect(revokeObjectURL).toHaveBeenCalledWith('blob:second')
  })

  it('accepts a valid file', async () => {
    const user = userEvent.setup()
    const file = new File(['svg'], 'icon.svg', { type: 'image/svg+xml' })
    const onFileChange = vi.fn()

    render(
      <FileUpload
        label="Ikon"
        accept=".svg"
        helperText="Velg en SVG-fil."
        removeLabel="Fjern ikon"
        file={null}
        hasValue={false}
        validate={validateFile}
        onFileChange={onFileChange}
        onRemove={vi.fn()}
        renderPreview={() => null}
      />,
    )

    await user.upload(screen.getByLabelText('Ikon'), file)

    expect(onFileChange).toHaveBeenCalledWith(file)
    expect(screen.queryByText('Ugyldig filtype.')).not.toBeInTheDocument()
  })

  it('reports an invalid file type and resets the input', async () => {
    const user = userEvent.setup({ applyAccept: false })
    const onFileChange = vi.fn()

    render(
      <FileUpload
        label="Ikon"
        accept=".svg"
        helperText="Velg en SVG-fil."
        removeLabel="Fjern ikon"
        file={null}
        hasValue={false}
        validate={validateFile}
        onFileChange={onFileChange}
        onRemove={vi.fn()}
        renderPreview={() => null}
      />,
    )

    const input = screen.getByLabelText('Ikon') as HTMLInputElement
    await user.upload(input, new File(['png'], 'image.png', { type: 'image/png' }))

    expect(screen.getByText('Ugyldig filtype.')).toBeInTheDocument()
    expect(onFileChange).toHaveBeenCalledWith(null)
    expect(input.value).toBe('')
  })

  it('reports a file that is too large', async () => {
    const user = userEvent.setup()

    render(
      <FileUpload
        label="Ikon"
        accept=".svg"
        helperText="Velg en SVG-fil."
        removeLabel="Fjern ikon"
        file={null}
        hasValue={false}
        validate={validateFile}
        onFileChange={vi.fn()}
        onRemove={vi.fn()}
        renderPreview={() => null}
      />,
    )

    await user.upload(
      screen.getByLabelText('Ikon'),
      new File(['12345'], 'large.svg', { type: 'image/svg+xml' }),
    )

    expect(screen.getByText('Filen er for stor.')).toBeInTheDocument()
  })

  it('removes a selected file and only shows the remove button when a value exists', async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()

    render(<StatefulFileUpload onRemove={onRemove} />)

    expect(screen.queryByRole('button', { name: 'Fjern ikon' })).not.toBeInTheDocument()

    const input = screen.getByLabelText('Ikon') as HTMLInputElement
    await user.upload(input, new File(['svg'], 'icon.svg', { type: 'image/svg+xml' }))
    expect(screen.getByRole('button', { name: 'Fjern ikon' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fjern ikon' }))

    expect(onRemove).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Fjern ikon' })).not.toBeInTheDocument()
    expect(input.value).toBe('')
  })
})
