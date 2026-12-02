import { renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useFilePreview } from '../src/hooks/useFilePreview'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useFilePreview', () => {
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
})
