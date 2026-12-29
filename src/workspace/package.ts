import { bindingPath, buildingFiles } from "../java/files.ts"
import { constants, copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises"
import { basename, dirname, join, relative, resolve } from "node:path"
import { isFile, pathExists } from "./fs.ts"
import { assetPath } from "./catalog.ts"
import { address, inside, modulePath, resolveInput } from "./paths.ts"
import { loadDocument, type LoadedDocument } from "./load.ts"

export function inventory(doc: LoadedDocument) {
  const counts = new Map<object, number>()
  for (const { definition } of doc.instances.values())
    counts.set(definition, (counts.get(definition) ?? 0) + 1)
  return {
    entry: doc.layout.entry,
    edits: doc.layout.layerPath,
    library: doc.layout.library,
    buildings: [...doc.units].map(([definition, file]) => ({
      file,
      name: definition.name ?? doc.project.scene.title,
      instances: counts.get(definition) ?? 0,
      params: definition.params ?? {},
      materials: Object.keys(definition.palette ?? {}),
      fills: Object.keys(definition.fills ?? {}),
    })),
    files: doc.sources.map((src) => address(doc.layout, src)).sort(),
  }
}

async function createDirectory(
  destination: string,
  write: (tmp: string) => Promise<void>,
  verify?: (doc: LoadedDocument, dir: string) => void,
) {
  const dir = resolveInput(destination)
  if (await pathExists(dir)) throw Error("目标目录已存在，请使用新的目录 " + dir)
  await mkdir(dirname(dir), { recursive: true })
  const tmp = await mkdtemp(join(dirname(dir), ".astra-"))
  try {
    await write(tmp)
    const reopened = await loadDocument(tmp)
    verify?.(reopened, tmp)
    await rename(tmp, dir)
  } catch (error) {
    await rm(tmp, { recursive: true, force: true })
    throw error
  }
  return dir
}

/** Keep the original piece intact. A crop is editable in scene.ts and travels with pack. */
export async function importSchematic(input: string, out: string, opts: { name?: string; crop?: string } = {}) {
  const name = (opts.name ?? basename(input).replace(/\.schem$/i, "")).trim()
  if (!name) throw Error("建筑名不能为空")
  const crop = opts.crop?.split(",")
  if (crop && (crop.length !== 6 || crop.some((s) => !/^\d+$/.test(s.trim()) || !Number.isSafeInteger(+s))))
    throw Error("--crop 需要六个局部坐标 x0,y0,z0,x1,y1,z1，含下界不含上界")
  const options = crop ? ", { crop: [" + crop.map(Number).join(", ") + "] }" : ""
  const source = [
    'import { defineSchematic } from "astra-canvas"',
    'import model from "./model.schem"',
    "",
    "export default defineSchematic(" + JSON.stringify(name) + ", model" + options + ")",
    "",
  ].join("\n")
  return createDirectory(out, async (dir) => {
    await copyFile(input, join(dir, "model.schem"))
    await writeFile(join(dir, "scene.ts"), source)
  })
}

export async function importModel(
  input: string,
  out: string,
  opts: { mtl?: string; scale?: number; solid?: boolean } = {},
) {
  const obj = resolve(input),
    name = basename(input).replace(/\.obj$/i, "")
  if (!/\.obj$/i.test(obj)) throw Error("请选择 .obj 文件")
  const text = await readFile(obj, "utf8")
  const files = new Set<string>()
  if (opts.mtl) files.add(resolve(opts.mtl))
  else
    for (const line of text.split(/\r?\n/)) {
      const spec = /^mtllib\s+(.+)$/i.exec(line.split("#")[0].trim())?.[1]?.replaceAll("\\", "/")
      if (!spec) continue
      // 导出器既可能写带空格的单文件名，也可能写空格分隔的多文件列表。
      const literal = resolve(dirname(obj), spec)
      if (await isFile(literal)) files.add(literal)
      else
        for (const file of spec.match(/"[^"]+"|\S+/g) ?? [])
          files.add(resolve(dirname(obj), file.replace(/^"(.*)"$/, "$1")))
    }
  const mtl: string[] = []
  for (const file of files) mtl.push(await readFile(file, "utf8"))
  const scale = opts.scale ?? 1
  if (!Number.isFinite(scale) || scale <= 0) throw Error("--scale 需要正数")
  const source = [
    'import { importOBJ } from "astra-canvas"',
    'import model from "./model.obj"',
    ...(mtl.length ? ['import mtl from "./model.mtl"'] : []),
    "",
    "export default importOBJ(model, {",
    "  name: " + JSON.stringify(name) + ",",
    ...(mtl.length ? ["  mtl,"] : []),
    "  solid: " + !!opts.solid + ",",
    "  scale: " + scale + ",",
    "})",
    "",
  ].join("\n")
  return createDirectory(out, async (dir) => {
    await writeFile(join(dir, "scene.ts"), source)
    const body = mtl.length ? "mtllib model.mtl\n" + text.replace(/^[ \t]*mtllib[ \t]+.*$/gim, "") : text
    await writeFile(join(dir, "model.obj"), body)
    if (mtl.length) await writeFile(join(dir, "model.mtl"), mtl.join("\n"))
  })
}

// Copy only actual module dependencies, preserving relative imports. When a
// child imports a sibling, put their common tree under source/ and re-export
// the requested building at the package root.
export async function pack(doc: LoadedDocument, out: string, defaults = false) {
  const { layout, sources } = doc
  const fromLibrary = inside(layout.library, layout.entry)
  let base = layout.root
  for (const file of sources) {
    if (inside(layout.library, file)) continue
    while (!inside(base, file)) base = dirname(base)
  }
  const wrapped = fromLibrary || base !== layout.root || basename(layout.entry) !== "scene.ts"
  const destination = (file: string) =>
    inside(layout.library, file)
      ? join("buildings", relative(layout.library, file))
      : join(wrapped ? "source" : ".", relative(base, file))
  return createDirectory(
    out,
    async (dir) => {
      for (const src of sources) {
        const target = join(dir, destination(src))
        await mkdir(dirname(target), { recursive: true })
        await copyFile(src, target, constants.COPYFILE_EXCL)
      }
      for (const src of buildingFiles(doc).values()) {
        for (const sidecar of [bindingPath, assetPath]) {
          try {
            await copyFile(sidecar(src), sidecar(join(dir, destination(src))), constants.COPYFILE_EXCL)
          } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e
          }
        }
      }
      if (wrapped)
        await writeFile(
          join(dir, "scene.ts"),
          "export {default} from " + JSON.stringify("./" + modulePath(destination(layout.entry))) + "\n",
          { flag: "wx" },
        )
      await writeFile(join(dir, "astra.json"), JSON.stringify({ library: "./buildings" }, null, 2) + "\n", {
        flag: "wx",
      })
      if (!defaults) {
        try {
          await copyFile(layout.layerPath, join(dir, "edits.json"), constants.COPYFILE_EXCL)
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e
        }
      }
    },
    (packaged, dir) => {
      if (packaged.sources.some((src) => !inside(dir, src)))
        throw Error("含外部绝对路径，请先改成相对引用或 @/ 库引用")
      if (
        packaged.instances.size !== doc.instances.size ||
        JSON.stringify(packaged.bounds) !== JSON.stringify(doc.bounds)
      )
        throw Error("打包后的实例或几何边界发生了变化")
    },
  )
}
