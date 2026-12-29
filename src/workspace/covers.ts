import { createHash } from "node:crypto"
import { lstat } from "node:fs/promises"
import { join, relative } from "node:path"
import { app, modulePath } from "./paths.ts"

export const covers = join(app, ".astra", "covers")

export function coverName(entry: string) {
  return (
    createHash("sha256")
      .update(modulePath(relative(app, entry)))
      .digest("hex")
      .slice(0, 24) + ".jpg"
  )
}

export async function coverExists(name: string) {
  if (!/^[a-f0-9]{24}\.jpg$/.test(name)) return false
  const file = await lstat(join(covers, name)).catch(() => undefined)
  return file?.isFile() && file.size > 0
}
