import { createWriteStream } from 'node:fs'
import { mkdir, rename, rm, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export async function download(url, path) {
  if (await stat(path).then(file => file.size > 0, () => false)) return path
  await mkdir(dirname(path), { recursive: true })
  const temporary = `${path}.${process.pid}.part`
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(180_000) })
    if (!response.ok || response.status === 206 || !response.body || response.headers.get('content-type')?.includes('text/html')) {
      throw new Error(`Réponse inattendue (HTTP ${response.status}) — ${url}`)
    }
    await pipeline(Readable.fromWeb(response.body), createWriteStream(temporary))
    await rename(temporary, path)
    return path
  } finally {
    await rm(temporary, { force: true })
  }
}
