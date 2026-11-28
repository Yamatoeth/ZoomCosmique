import { mkdir, rename, rm, writeFile } from 'node:fs/promises'

export async function writeCatalogueFile(filename, contents) {
  if (Buffer.byteLength(contents) > 3_000_000) throw new Error(`Fichier trop volumineux : ${filename}`)
  await mkdir('public/data', { recursive: true })
  const target = `public/data/${filename}`
  const temporary = `${target}.${process.pid}.part`
  try {
    await writeFile(temporary, contents)
    await rename(temporary, target)
  } finally {
    await rm(temporary, { force: true })
  }
}

export async function writeCatalogue(name, values, stride) {
  const output = Buffer.alloc(values.length * Float32Array.BYTES_PER_ELEMENT)
  if (!values.length || values.length % stride !== 0 || output.byteLength > 3_000_000) {
    throw new Error(`Taille de catalogue inattendue : ${name}`)
  }
  values.forEach((value, i) => {
    if (!Number.isFinite(value)) throw new Error(`Valeur invalide : ${name}, ${i}`)
    output.writeFloatLE(value, i * Float32Array.BYTES_PER_ELEMENT)
  })
  await writeCatalogueFile(`${name}.bin`, output)
  console.log(`${name} · ${values.length / stride} objets · ${Math.round(output.length / 1024)} Kio`)
}
