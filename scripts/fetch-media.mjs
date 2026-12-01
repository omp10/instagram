// Downloads free-license demo media and resizes it into public/demo/.
// Sources: Unsplash (via images.unsplash.com and picsum.photos, which serves Unsplash photos)
// and Mixkit (free stock video, Mixkit License). Writes public/demo/credits.json + CREDITS.md.
// Usage: node scripts/fetch-media.mjs
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const out = path.join(root, 'public', 'demo')
const dirs = ['avatars', 'posts', 'thumbs', 'stories', 'reels']
for (const d of dirs) await fs.mkdir(path.join(out, d), { recursive: true })

const credits = []

async function get(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { redirect: 'follow' })
      if (!r.ok) throw new Error(`${r.status} ${url}`)
      return Buffer.from(await r.arrayBuffer())
    } catch (e) {
      if (i === 2) throw e
    }
  }
}
async function exists(p) {
  try { await fs.access(p); return true } catch { return false }
}

// ---- Avatars (Unsplash portraits) ----
const portraits = [
  '1494790108377-be9c29b29330', '1507003211169-0a1dd7228f2d', '1438761681033-6461ffad8d80',
  '1500648767791-00dcc994a43e', '1534528741775-53994a69daeb', '1544005313-94ddf0286df2',
  '1517841905240-472988babdf9', '1506794778202-cad84cf45f1d', '1531123897727-8f129e1688ce',
  '1527980965255-d3b416303d12', '1488426862026-3ee34a7d66df', '1539571696357-5a69c17a67c6',
  '1524504388940-b1c1722653e1', '1552058544-f2b08422138a', '1547425260-76bcadfb4f2c',
  '1580489944761-15a19d654956', '1557862921-37829c790f19', '1529626455594-4ff0802cfb7e',
  '1472099645785-5658abf4ff4e', '1554151228-14d9def656e4',
]
for (let i = 0; i < portraits.length; i++) {
  const file = path.join(out, 'avatars', `a${i + 1}.jpg`)
  const src = `https://images.unsplash.com/photo-${portraits[i]}?w=600&q=80`
  if (!(await exists(file))) {
    const buf = await get(src)
    await sharp(buf).resize(320, 320, { fit: 'cover', position: 'attention' }).jpeg({ quality: 80 }).toFile(file)
  }
  credits.push({ file: `demo/avatars/a${i + 1}.jpg`, source: 'Unsplash', url: `https://unsplash.com/photos/${portraits[i]}`, license: 'Unsplash License' })
  process.stdout.write('a')
}

// ---- Photos (picsum.photos → Unsplash originals, with author names) ----
let list = []
for (let p = 1; p <= 4; p++) {
  const r = await fetch(`https://picsum.photos/v2/list?page=${p}&limit=100`)
  list = list.concat(await r.json())
}
// spread choices across the catalogue
const picks = list.filter((_, i) => i % 3 === 0).slice(0, 110)
let n = 0
for (const img of picks) {
  n++
  const square = n % 4 === 0
  const W = 1080, H = square ? 1080 : 1350
  const file = path.join(out, 'posts', `p${n}.jpg`)
  const thumb = path.join(out, 'thumbs', `p${n}.jpg`)
  if (!(await exists(file))) {
    const buf = await get(`https://picsum.photos/id/${img.id}/${Math.round(W * 0.9)}/${Math.round(H * 0.9)}.jpg`)
    await sharp(buf).resize(W, H, { fit: 'cover' }).jpeg({ quality: 76, mozjpeg: true }).toFile(file)
    await sharp(buf).resize(420, 560, { fit: 'cover' }).jpeg({ quality: 72, mozjpeg: true }).toFile(thumb)
  }
  credits.push({ file: `demo/posts/p${n}.jpg`, author: img.author, source: 'Unsplash (via picsum.photos)', url: img.url, license: 'Unsplash License', ratio: square ? '1:1' : '4:5' })
  process.stdout.write('p')
}

// ---- Story backgrounds (portrait 9:16) ----
const storyPicks = list.filter((_, i) => i % 3 === 1).slice(0, 30)
let s = 0
for (const img of storyPicks) {
  s++
  const file = path.join(out, 'stories', `s${s}.jpg`)
  if (!(await exists(file))) {
    const buf = await get(`https://picsum.photos/id/${img.id}/720/1280.jpg`)
    await sharp(buf).resize(720, 1280, { fit: 'cover' }).jpeg({ quality: 74, mozjpeg: true }).toFile(file)
  }
  credits.push({ file: `demo/stories/s${s}.jpg`, author: img.author, source: 'Unsplash (via picsum.photos)', url: img.url, license: 'Unsplash License' })
  process.stdout.write('s')
}

// ---- Reels (Mixkit vertical clips, 360p) ----
const page = await (await fetch('https://mixkit.co/free-stock-video/vertical/')).text()
const ids = [...new Set([...page.matchAll(/assets\.mixkit\.co\/videos\/(\d+)\/\1-360\.mp4/g)].map((m) => m[1]))].slice(0, 14)
let r = 0
for (const id of ids) {
  r++
  const file = path.join(out, 'reels', `r${r}.mp4`)
  if (!(await exists(file))) await fs.writeFile(file, await get(`https://assets.mixkit.co/videos/${id}/${id}-360.mp4`))
  credits.push({ file: `demo/reels/r${r}.mp4`, source: 'Mixkit', url: `https://mixkit.co/free-stock-video/${id}/`, license: 'Mixkit Free License' })
  process.stdout.write('r')
}

await fs.writeFile(path.join(out, 'credits.json'), JSON.stringify(credits, null, 2))
const md = ['# Demo media credits', '', 'All demo media is free-license stock. Photos: Unsplash License. Videos: Mixkit Free License.', '',
  '| File | Author | Source | License |', '|---|---|---|---|',
  ...credits.map((c) => `| ${c.file} | ${c.author ?? '—'} | [${c.source}](${c.url}) | ${c.license} |`)].join('\n')
await fs.writeFile(path.join(root, 'CREDITS.md'), md + '\n')
console.log(`\nDone: ${portraits.length} avatars, ${n} photos, ${s} stories, ${r} reels`)
