export interface FileRuleConfig {
  extensions: readonly string[]
  mimeTypes: readonly string[]
  maxBytes: number
  typeError: string
  sizeError: string
}

export interface FileRules {
  accept: string
  validate: (file: File) => string | undefined
}

export function createFileRules({
  extensions,
  mimeTypes,
  maxBytes,
  typeError,
  sizeError,
}: FileRuleConfig): FileRules {
  return {
    accept: [...extensions, ...mimeTypes].join(','),
    validate(file) {
      const name = file.name.toLowerCase()
      const mimeType = file.type.toLowerCase()
      if (!extensions.some((extension) => name.endsWith(extension))) return typeError
      if (mimeType && !mimeTypes.includes(mimeType)) return typeError
      if (file.size > maxBytes) return sizeError
      return undefined
    },
  }
}
