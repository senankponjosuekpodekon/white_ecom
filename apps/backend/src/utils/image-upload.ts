const PICTURES = ["image/jpeg", "image/png", "image/webp", "image/gif"]

export function hasImageSignature(buffer: Buffer | undefined, mime: string): boolean {
  if (!buffer || buffer.length < 12) return false
  if (mime === "image/jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff
  if (mime === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  }
  if (mime === "image/gif") {
    const head = buffer.subarray(0, 6).toString("ascii")
    return head === "GIF87a" || head === "GIF89a"
  }
  if (mime === "image/webp") {
    return buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP"
  }
  return false
}

export function isValidImageUpload(file: { mimetype: string; buffer?: Buffer }): boolean {
  return PICTURES.includes(file.mimetype) && hasImageSignature(file.buffer, file.mimetype)
}
