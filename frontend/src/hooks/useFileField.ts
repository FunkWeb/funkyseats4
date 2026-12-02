import { useState } from 'react'

export function useFileField(initialPath: string | null) {
  const [path, setPath] = useState(initialPath)
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string>()

  function selectFile(selectedFile: File | null) {
    setFile(selectedFile)
    setError(undefined)
  }

  function rejectFile(rejectionError: string) {
    setFile(null)
    setError(rejectionError)
  }

  function remove() {
    setPath(null)
    setFile(null)
    setError(undefined)
  }

  return {
    path,
    file,
    uploadProps: {
      file,
      error,
      canRemove: path !== null || file !== null,
      onFileChange: selectFile,
      onReject: rejectFile,
      onRemove: remove,
    },
  }
}
