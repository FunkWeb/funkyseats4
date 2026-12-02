import { describe, expect, it } from 'vitest'
import { createFileRules } from '../src/utils/fileRules'

const rules = createFileRules({
  extensions: ['.png', '.jpg'],
  mimeTypes: ['image/png', 'image/jpeg'],
  maxBytes: 4,
  typeError: 'type',
  sizeError: 'size',
})

const file = (name: string, type: string, content = 'ok') => new File([content], name, { type })

describe('createFileRules', () => {
  it('builds the accept attribute from extensions and MIME types', () => {
    expect(rules.accept).toBe('.png,.jpg,image/png,image/jpeg')
  })

  it.each([
    ['allowed file', file('a.png', 'image/png'), undefined],
    ['uppercase name and MIME type', file('A.PNG', 'IMAGE/PNG'), undefined],
    ['empty MIME type with allowed extension', file('a.jpg', ''), undefined],
    ['wrong extension', file('a.gif', 'image/png'), 'type'],
    ['wrong MIME type', file('a.png', 'image/gif'), 'type'],
    ['too large', file('a.png', 'image/png', '12345'), 'size'],
  ])('%s', (_, input, expected) => {
    expect(rules.validate(input)).toBe(expected)
  })
})
