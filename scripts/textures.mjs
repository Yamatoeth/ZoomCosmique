import { execFileSync } from 'node:child_process'
import { mkdir, open, rename, rm, stat, writeFile } from 'node:fs/promises'
import { download } from './download.mjs'

const nasa = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images'
const usgs = 'https://planetarymaps.usgs.gov/mosaic'
/** `tint` multiplies the red, green and blue channels of a greyscale map. */
const sources = {
  'terre-jour': { url: `${nasa}/bmng/bmng-base/july/world.200407.3x5400x2700.jpg` },
  'terre-nuit': { url: `${nasa}/imagerecords/144000/144898/BlackMarble_2016_3km.jpg` },
  // Public-domain copies of the NASA originals, whose media hosts may deny access.
  'terre-nuages': { url: 'https://phys23p.sl.psu.edu/phys_anim/astro/parallax/cloud_combined_2048.jpg' },
  lune: { url: 'https://raw.githubusercontent.com/JugalKothari/Moonquake_Map/3f2c60f05dfd0f9723f4589e9d45e26fc2b22a57/lroc_color_poles_4k.tif' },
  'lune-relief': { url: 'https://raw.githubusercontent.com/MaxwellLee/physics-lab/71807f8e5f3f8cfd29630ea46e4cf00d15693bc5/assets/textures/moon_height_1024.jpg' },
  mars: { url: 'https://planetary.s3.amazonaws.com/assets/images/4-mars/2014/Mars_Viking_MDIM21_ClrMosaic_global_2500m.png' },
  jupiter: { url: 'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia07/pia07782/PIA07782.jpg' },
  // USGS Astrogeology global mosaics (public domain), uncompressed 8-bit GeoTIFFs.
  europa: { url: `${usgs}/Europa_Voyager_GalileoSSI_global_mosaic_500m.tif`, geotiff: true, tint: [1, .96, .9] },
  // Cassini ISS near-infrared (938 nm) view of the surface beneath the haze, tinted with the haze colour.
  titan: { url: `${usgs}/Titan_ISS_P19658_Mosaic_Global_4km.tif`, geotiff: true, tint: [1, .74, .42] },
}

/**
 * Reads an uncompressed 8-bit greyscale strip TIFF (the USGS mosaic format, which ffmpeg
 * cannot decode) and box-filters it to `width` × `width / 2`. Returns the path of a raw file.
 */
async function geotiffToRaw(path, width) {
  const file = await open(path)
  try {
    const header = Buffer.alloc(8)
    await file.read(header, 0, 8, 0)
    if (header.toString('latin1', 0, 2) !== 'II' || header.readUInt16LE(2) !== 42) throw new Error(`TIFF inattendu : ${path}`)
    const ifd = header.readUInt32LE(4)
    const directory = Buffer.alloc(2 + 64 * 12)
    await file.read(directory, 0, directory.length, ifd)
    const tags = new Map()
    for (let i = 0; i < directory.readUInt16LE(0); i++) {
      const entry = 2 + i * 12
      const type = directory.readUInt16LE(entry + 2)
      tags.set(directory.readUInt16LE(entry), { type, count: directory.readUInt32LE(entry + 4),
        value: type === 3 ? directory.readUInt16LE(entry + 8) : directory.readUInt32LE(entry + 8) })
    }
    const value = tag => tags.get(tag)?.value
    if (value(258) !== 8 || value(259) !== 1 || (value(277) ?? 1) !== 1 || !tags.has(273)) throw new Error(`TIFF non pris en charge : ${path}`)
    const sourceWidth = value(256), sourceHeight = value(257), rowsPerStrip = value(278) ?? sourceHeight
    const array = async tag => {
      const { type, count, value: offset } = tags.get(tag)
      if (count === 1) return [offset]
      const bytes = Buffer.alloc(count * (type === 3 ? 2 : 4))
      await file.read(bytes, 0, bytes.length, offset)
      return Array.from({ length: count }, (_, i) => type === 3 ? bytes.readUInt16LE(i * 2) : bytes.readUInt32LE(i * 4))
    }
    const offsets = await array(273)
    // Never upsample here: ffmpeg does that better, and empty cells would draw a grid.
    width = Math.min(width, sourceWidth - sourceWidth % 2)
    const height = width / 2
    const sums = new Float64Array(width * height), counts = new Float64Array(width * height)
    const strip = Buffer.alloc(rowsPerStrip * sourceWidth)
    for (const [index, offset] of offsets.entries()) {
      const rows = Math.min(rowsPerStrip, sourceHeight - index * rowsPerStrip)
      await file.read(strip, 0, rows * sourceWidth, offset)
      for (let r = 0; r < rows; r++) {
        const y = Math.min(height - 1, Math.floor((index * rowsPerStrip + r) * height / sourceHeight))
        for (let x = 0; x < sourceWidth; x++) {
          const target = y * width + Math.min(width - 1, Math.floor(x * width / sourceWidth))
          sums[target] += strip[r * sourceWidth + x]
          counts[target]++
        }
      }
    }
    // Zero is "no data" in these mosaics: fill gaps with the mean of their row (or the previous row).
    const pixels = Buffer.alloc(width * height)
    for (let y = 0; y < height; y++) {
      let total = 0, valid = 0
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        const mean = counts[i] ? sums[i] / counts[i] : 0
        if (mean >= 1) { pixels[i] = Math.round(mean); total += mean; valid++ }
      }
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        if (!pixels[i]) pixels[i] = valid > width / 20 ? Math.round(total / valid) : y ? pixels[i - width] : 128
      }
    }
    const raw = `${path}.${width}.gray`
    await writeFile(raw, pixels)
    return { raw, width, height }
  } finally {
    await file.close()
  }
}

export async function buildTextures(only) {
  execFileSync('ffmpeg', ['-version'])
  const output = 'public/textures'
  await mkdir(output, { recursive: true })
  for (const [id, source] of Object.entries(sources)) {
    if (only && !only.includes(id)) continue
    const downloaded = await download(source.url, `data-raw/textures/${source.url.split('/').pop()}`)
    const decoded = source.geotiff ? await geotiffToRaw(downloaded, 4096) : null
    const input = decoded ? ['-f', 'rawvideo', '-pix_fmt', 'gray', '-s', `${decoded.width}x${decoded.height}`, '-i', decoded.raw] : ['-i', downloaded]
    const tint = source.tint ? `,format=rgb24,colorchannelmixer=rr=${source.tint[0]}:gg=${source.tint[1]}:bb=${source.tint[2]}` : ''
    try {
      for (const width of [4096, 2048]) {
        const target = `${output}/${id}-${width}.webp`
        const temporary = `${target}.${process.pid}.part.webp`
        try {
          execFileSync('ffmpeg', ['-v', 'error', '-y', ...input, '-vf', `scale=${width}:${width / 2}:flags=lanczos${tint}`,
            '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', temporary], { stdio: 'inherit' })
          const { size } = await stat(temporary)
          if (size > 3_000_000) throw new Error(`${target} dépasse 3 Mo`)
          await rename(temporary, target)
          console.log(`${target} · ${Math.round(size / 1024)} Kio`)
        } finally {
          await rm(temporary, { force: true })
        }
      }
    } finally {
      if (decoded) await rm(decoded.raw, { force: true })
    }
  }
}
