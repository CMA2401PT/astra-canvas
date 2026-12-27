import { randomUUID } from "node:crypto"
import { rename, stat, unlink, writeFile } from "node:fs/promises"

export function fileStamp(file: string) {
  return stat(file).then(
    (s) => [s.mtimeMs, s.ctimeMs, s.size].join(","),
    () => "-",
  )
}

export async function isFile(path: string): Promise<boolean> {
  return stat(path).then(
    (s) => s.isFile(),
    () => false,
  )
}

export async function isDirectory(path: string): Promise<boolean> {
  return stat(path).then(
    (s) => s.isDirectory(),
    () => false,
  )
}

export async function pathExists(path: string): Promise<boolean> {
  return stat(path).then(
    () => true,
    (e: NodeJS.ErrnoException) => {
      if (e.code !== "ENOENT") throw e
      return false
    },
  )
}

/** 写临时文件后原子替换，避免进程中断或并发写入留下半截 JSON。 */
export async function atomicWrite(
  file: string,
  data: string | Uint8Array,
  beforeRename?: () => Promise<void>,
): Promise<void> {
  const tmp = file + "." + randomUUID() + ".tmp"
  try {
    await writeFile(tmp, data, { flag: "wx" })
    await beforeRename?.()
    await rename(tmp, file)
  } finally {
    await unlink(tmp).catch(() => {})
  }
}
