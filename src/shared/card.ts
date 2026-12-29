// A picture the player takes home: shared where the device can, saved as a file elsewhere.
export async function giveCard(canvas: HTMLCanvasElement, name: string, text: string): Promise<'shared' | 'saved' | 'closed' | 'failed'> {
  const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, 'image/png'))
  if (!blob) return 'failed'
  const file = new File([blob], name + '.png', { type: 'image/png' })
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text })
      return 'shared'
    } catch (error) {
      if ((error as Error).name === 'AbortError') return 'closed'
      // Refused for another reason: the file can still be saved.
    }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10000)
  return 'saved'
}
