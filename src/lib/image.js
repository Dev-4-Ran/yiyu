// 上传前在浏览器里压缩图片：最长边 1600px，转成 JPEG。
// 手机拍的照片常常有 5–10MB，压缩后一般只有几百 KB，加载快、也省存储空间。
export async function compressImage(file, maxSide = 1600, quality = 0.85) {
  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error(`无法读取图片「${file.name}」，请换成 JPG 或 PNG 格式`)
  }
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#ffffff' // 透明 PNG 转 JPEG 时用白底
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage(bitmap, 0, 0, w, h)
  if (bitmap.close) bitmap.close()
  const blob = await new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('图片压缩失败'))), 'image/jpeg', quality),
  )
  return { blob, aspect: h / w }
}
