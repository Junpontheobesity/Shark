export function buildCatalogFormData(
  input: object,
): FormData {
  const formData = new FormData()

  for (const [key, value] of Object.entries(input)) {
    if (value === undefined || value === null || key === 'image') continue
    if (key === 'clear_image') {
      formData.append(key, value === true ? 'true' : 'false')
      continue
    }
    formData.append(key, typeof value === 'boolean' || typeof value === 'number'
      ? String(value)
      : String(value))
  }

  const image = (input as { image?: unknown }).image
  if (image instanceof File) {
    formData.append('image', image)
  }

  return formData
}
