const MAX_SIDE = 1600
const TOLERANCE = 42

export async function removeBackground(file: File): Promise<File> {
  if (!file.type.startsWith('image/')) return file

  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) {
    bitmap.close()
    return file
  }

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const frame = ctx.getImageData(0, 0, width, height)
  const data = frame.data

  let r = 0
  let g = 0
  let b = 0
  let count = 0
  const sample = (index: number) => {
    const offset = index * 4
    r += data[offset]
    g += data[offset + 1]
    b += data[offset + 2]
    count += 1
  }
  for (let x = 0; x < width; x += 1) {
    sample(x)
    sample((height - 1) * width + x)
  }
  for (let y = 1; y < height - 1; y += 1) {
    sample(y * width)
    sample(y * width + width - 1)
  }
  r /= count
  g /= count
  b /= count

  const tolerance = TOLERANCE * TOLERANCE
  const close = (index: number) => {
    const offset = index * 4
    const dr = data[offset] - r
    const dg = data[offset + 1] - g
    const db = data[offset + 2] - b
    return dr * dr + dg * dg + db * db <= tolerance
  }

  const total = width * height
  const visited = new Uint8Array(total)
  const removed = new Uint8Array(total)
  const stack = new Int32Array(total)
  let top = 0

  const seed = (index: number) => {
    if (visited[index]) return
    visited[index] = 1
    if (!close(index)) return
    removed[index] = 1
    stack[top] = index
    top += 1
  }

  for (let x = 0; x < width; x += 1) {
    seed(x)
    seed((height - 1) * width + x)
  }
  for (let y = 1; y < height - 1; y += 1) {
    seed(y * width)
    seed(y * width + width - 1)
  }

  let removedCount = 0
  while (top > 0) {
    top -= 1
    const index = stack[top]
    removedCount += 1
    const x = index % width
    const y = Math.floor(index / width)
    if (x > 0) seed(index - 1)
    if (x < width - 1) seed(index + 1)
    if (y > 0) seed(index - width)
    if (y < height - 1) seed(index + width)
  }

  if (removedCount < total * 0.02 || removedCount > total * 0.9) return file

  for (let index = 0; index < total; index += 1) {
    if (!removed[index]) continue
    const offset = index * 4
    data[offset] = 255
    data[offset + 1] = 255
    data[offset + 2] = 255
    data[offset + 3] = 0
  }

  ctx.putImageData(frame, 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return file

  const name = file.name.replace(/\.[^.]+$/, '') || 'upload'
  return new File([blob], `${name}-cutout.png`, { type: 'image/png' })
}
