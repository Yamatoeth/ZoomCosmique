import { execFileSync } from 'node:child_process'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { download } from './download.mjs'

const nasa = 'https://assets.science.nasa.gov/content/dam/science/esd/eo/images'
const sources = {
  'terre-jour': `${nasa}/bmng/bmng-base/july/world.200407.3x5400x2700.jpg`,
  'terre-nuit': `${nasa}/imagerecords/144000/144898/BlackMarble_2016_3km.jpg`,
  // Public-domain copies of the NASA originals, whose media hosts may deny access.
  'terre-nuages': 'https://phys23p.sl.psu.edu/phys_anim/astro/parallax/cloud_combined_2048.jpg',
  lune: 'https://raw.githubusercontent.com/JugalKothari/Moonquake_Map/3f2c60f05dfd0f9723f4589e9d45e26fc2b22a57/lroc_color_poles_4k.tif',
  'lune-relief': 'https://raw.githubusercontent.com/MaxwellLee/physics-lab/71807f8e5f3f8cfd29630ea46e4cf00d15693bc5/assets/textures/moon_height_1024.jpg',
  mars: 'https://planetary.s3.amazonaws.com/assets/images/4-mars/2014/Mars_Viking_MDIM21_ClrMosaic_global_2500m.png',
  jupiter: 'https://assets.science.nasa.gov/content/dam/science/psd/photojournal/pia/pia07/pia07782/PIA07782.jpg',
}

export async function buildTextures() {
  execFileSync('ffmpeg', ['-version'])
  const output = 'public/textures'
  await mkdir(output, { recursive: true })
  for (const [id, url] of Object.entries(sources)) {
    const input = await download(url, `data-raw/textures/${url.split('/').pop()}`)
    for (const width of [4096, 2048]) {
      const target = `${output}/${id}-${width}.webp`
      const temporary = `${target}.${process.pid}.part.webp`
      try {
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', input, '-vf', `scale=${width}:${width / 2}:flags=lanczos`,
          '-frames:v', '1', '-c:v', 'libwebp', '-quality', '83', temporary], { stdio: 'inherit' })
        const { size } = await stat(temporary)
        if (size > 3_000_000) throw new Error(`${target} dépasse 3 Mo`)
        await rename(temporary, target)
        console.log(`${target} · ${Math.round(size / 1024)} Kio`)
      } finally {
        await rm(temporary, { force: true })
      }
    }
  }
}
