import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { version, type Metafile } from "esbuild"
import { fileStamp } from "./fs.ts"

const digest = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex")

/** One snapshot for both targets. Hash exactly the bytes passed to esbuild. */
export class BundleInputs {
  private reads = new Map<string, Promise<Buffer>>()
  private hashes = new Map<string, string>()
  private labels = new Map<string, string>()
  private stamps = new Map<string, string>()

  // Stamp before reading. A second edit while parsing or building the scene
  // must still be detected by the next refresh.
  async observe(path: string) {
    this.stamps.set(path, await fileStamp(path))
  }

  stamp(files: string[]) {
    return files.map((file) => this.stamps.get(file) ?? "-").join("|")
  }

  read(path: string) {
    let pending = this.reads.get(path)
    if (!pending) {
      pending = this.observe(path)
        .then(() => readFile(path))
        .then((bytes) => {
          // A non-literal import may be absent from the metafile. import.meta.url
          // also depends on the complete bundle, even for an unchanged child.
          const script = /\.[cm]?[jt]sx?$/i.test(path)
          if (!script || !/\bimport\s*[(./]/.test(bytes.toString())) this.hashes.set(path, digest(bytes))
          return bytes
        })
      this.reads.set(path, pending)
    }
    return pending
  }

  wrapper(path: string, label: string, source: string) {
    const id = "building:" + path
    this.hashes.set(id, digest(source))
    this.labels.set(id, label)
  }

  // This assumes trusted, deterministic modules with immutable exports.
  // Arbitrary reads of global state or unrelated writes are outside the graph.
  // The workspace resolves Three once for the lifetime of the editor. Its
  // browser URL and Node URL designate the same external dependency.
  versions(inputs: Metafile["inputs"], entry: string, three: string) {
    const nodes = new Map<string, string>()
    const reachable = new Set(["building:" + entry])
    for (const id of reachable) {
      const input = inputs[id]
      if (!input) continue
      const content = this.hashes.get(id) ?? this.hashes.get(resolve(id))
      let trusted = !!content
      const imports = input.imports.map((edge) => {
        if (edge.kind !== "import-statement") trusted = false
        else if (!edge.external) reachable.add(edge.path)
        else if (edge.path === three) return { ...edge, path: "three" }
        // esbuild's binary loader uses its own base64 helper. The fingerprint
        // already includes the esbuild version and the complete input bytes.
        else if (edge.path === "<runtime>" && id.endsWith(".schem")) return edge
        else trusted = false
        return edge
      })
      if (trusted) nodes.set(id, digest(JSON.stringify([content, input.format, input.with, imports])))
    }

    // Walk each closure with its own visited set, including cycles. Keep
    // async load order out of the bundle hash used for save/export checks.
    const result: [string, string][] = []
    for (const root of [...this.labels.keys()].sort()) {
      const closure = new Set([root])
      for (const id of closure) {
        if (!nodes.has(id)) break
        for (const edge of inputs[id].imports) if (!edge.external) closure.add(edge.path)
      }
      const files = [...closure].sort()
      if (files.some((id) => !nodes.has(id))) continue
      const fingerprint = JSON.stringify(["astra-unit-1", version, root, files.map((id) => [id, nodes.get(id)])])
      result.push([this.labels.get(root)!, digest(fingerprint)])
    }
    return result
  }
}
