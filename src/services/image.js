// Browser-side image helpers. Used by the demo adapter (no server to store files) so uploads stay small
// enough for localStorage, and by the review form to preview a photo before it is sent.
export function resizeImage(file, maxSide = 1600, quality = 0.85) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const k = Math.min(1, maxSide / Math.max(img.width, img.height))
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k))
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height)
      resolve(c.toDataURL('image/jpeg', quality))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('ছবি পড়া যায়নি')) }
    img.src = url
  })
}

/**
 * Get a picture ready for the server: big photos and banners are scaled down (longest side `maxSide`) and saved as WEBP,
 * so they fit the host's upload limit (PHP often allows only 2 MB) and load fast. Small files go up untouched.
 * Throws a readable message when the browser cannot open the file (e.g. HEIC).
 */
export async function prepareUpload(file, { maxSide = 2000, keepUnder = 1.2 * 1024 * 1024 } = {}) {
  if (!/^image\//.test(file.type || '')) throw new Error('শুধু JPG, PNG বা WEBP ছবি দিন')
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('এই ছবিটি খোলা যায়নি। JPG, PNG বা WEBP ছবি দিন।')); i.src = url })
    const k = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
    const plain = /^image\/(jpeg|png|webp)$/.test(file.type)
    if (plain && k === 1 && file.size <= keepUnder) return file
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    let blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86))
    if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86))   // very old browsers
    if (!blob) throw new Error('ছবি ছোট করা যায়নি')
    if (plain && blob.size >= file.size && k === 1) return file
    return new File([blob], (file.name.replace(/\.[^.]+$/, '') || 'image') + (blob.type === 'image/webp' ? '.webp' : '.jpg'), { type: blob.type })
  } finally { URL.revokeObjectURL(url) }
}
