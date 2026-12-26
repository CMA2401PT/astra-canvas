import { mkdir, writeFile } from "node:fs/promises"
import { dirname } from "node:path"

/** Nested output directories are optional. Check for conflicts at the actual write, too. */
export async function writeOutput(file: string, data: string | Uint8Array, force = false) {
  await mkdir(dirname(file), { recursive: true })
  try {
    await writeFile(file, data, { flag: force ? "w" : "wx" })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") throw Error(file + " 已存在，覆盖请加 --force")
    throw e
  }
}
