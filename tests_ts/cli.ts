import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const entry = fileURLToPath(new URL("../src/cli/main.ts", import.meta.url))

/** Exercise the same TypeScript entry on Windows and Unix without relying on a shell. */
export function cli(args: string[]) {
  return execFileSync(process.execPath, [entry, ...args], { encoding: "utf8", stdio: "pipe" })
}
