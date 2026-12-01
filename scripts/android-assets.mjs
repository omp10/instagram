// Generates Android launcher icons + splash images from the Picora logo.
// Usage: node scripts/android-assets.mjs   (after `npx cap add android`)
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const res = path.join(root, 'android', 'app', 'src', 'main', 'res')
const logo = await fs.readFile(path.join(root, 'public', 'logo.svg'))

// Full-bleed version for the adaptive-icon foreground: gradient square, glyph inside the 66/108 safe zone.
const glyph = `
  <circle cx="32" cy="32" r="15" fill="none" stroke="#fff" stroke-width="3.6"/>
  <g fill="#fff">
    <path d="M32 17 A15 15 0 0 1 45 24.5 L34 30 Z"/>
    <path d="M45 24.5 A15 15 0 0 1 45 39.5 L34.5 34 Z" opacity=".85"/>
    <path d="M45 39.5 A15 15 0 0 1 32 47 L31 35.5 Z" opacity=".7"/>
  </g>
  <path d="M49 9 l1.6 4.2 4.2 1.6 -4.2 1.6 -1.6 4.2 -1.6 -4.2 -4.2 -1.6 4.2 -1.6z" fill="#fff"/>`
const foreground = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">
  <defs><linearGradient id="g" x1="0" y1="108" x2="108" y2="0" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#14b8a6"/><stop offset=".55" stop-color="#6366f1"/><stop offset="1" stop-color="#a855f7"/>
  </linearGradient></defs>
  <rect width="108" height="108" fill="url(#g)"/>
  <g transform="translate(25 25) scale(0.906)">${glyph}</g>
</svg>`)

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 }
for (const [d, k] of Object.entries(densities)) {
  const dir = path.join(res, `mipmap-${d}`)
  await fs.mkdir(dir, { recursive: true })
  const legacy = Math.round(48 * k)
  await sharp(logo, { density: 600 }).resize(legacy, legacy).png().toFile(path.join(dir, 'ic_launcher.png'))
  const round = await sharp(logo, { density: 600 }).resize(legacy, legacy).png().toBuffer()
  const mask = Buffer.from(`<svg width="${legacy}" height="${legacy}"><circle cx="${legacy / 2}" cy="${legacy / 2}" r="${legacy / 2}"/></svg>`)
  await sharp(round).composite([{ input: mask, blend: 'dest-in' }]).png().toFile(path.join(dir, 'ic_launcher_round.png'))
  const fg = Math.round(108 * k)
  await sharp(foreground, { density: 600 }).resize(fg, fg).png().toFile(path.join(dir, 'ic_launcher_foreground.png'))
}
// adaptive background colour
const bgXml = path.join(res, 'values', 'ic_launcher_background.xml')
await fs.writeFile(bgXml, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#6366F1</color>\n</resources>\n`)

// Splash: white with centered logo, same sizes as Capacitor's defaults
const dirs = (await fs.readdir(res)).filter((d) => d.startsWith('drawable'))
for (const d of dirs) {
  const file = path.join(res, d, 'splash.png')
  try {
    const { width, height } = await sharp(file).metadata()
    const size = Math.round(Math.min(width, height) * 0.22)
    const mark = await sharp(logo, { density: 600 }).resize(size, size).png().toBuffer()
    await sharp({ create: { width, height, channels: 4, background: '#ffffff' } })
      .composite([{ input: mark, gravity: 'center' }])
      .png()
      .toFile(file + '.tmp')
    await fs.rename(file + '.tmp', file)
  } catch {
    /* no splash in this folder */
  }
}
console.log('Android icons + splash generated')
