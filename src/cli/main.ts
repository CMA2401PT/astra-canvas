import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { cp, mkdir, readdir } from "node:fs/promises"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"
import { listBuildings } from "../workspace/catalog.ts"
import { loadDocument, type ViewOptions } from "../workspace/load.ts"
import { importModel, importSchematic, inventory, pack } from "../workspace/package.ts"
import { buildings, resolveInput } from "../workspace/paths.ts"
import { evaluate } from "./evaluate.ts"
import { writeOutput } from "./output.ts"

const usage = `AstraCanvas · 统一工作台（只打开可信的 TS 作品）
  ./astra-canvas new 作品目录
  ./astra-canvas list [目录] [--search 名称或路径]   只读检索。共享建筑在 @/shared
  ./astra-canvas files 作品目录       显示实际使用的建筑和资源
  ./astra-canvas pack 作品目录 --out 新目录 [--defaults]
  ./astra-canvas import 模型.obj --out 新目录 [--mtl 颜色.mtl] [--solid] [--scale 数值]
  ./astra-canvas import 分件.schem --out 新目录 [--name 建筑名] [--crop x0,y0,z0,x1,y1,z1]
  ./astra-canvas blocks [名称或ID] [--color '#rrggbb'] [--shape 形状] [--limit 16]
  ./astra-canvas bindings 作品目录 [--missing] [--file ./子目录/scene.ts] [--bind 键=方块名 | --unbind 键]
  ./astra-canvas export 作品目录 --out building.schem [--force]
  ./astra-canvas studio [作品目录] [--web] [--port 0] [--mode model|voxel|java]
  ./astra-canvas evaluate [作品目录] [--cell x,y,z] [--part ID] [--tree] [--structure] [--out scene.json] [--force]
  ./astra-canvas render [作品目录] [--mode model|voxel|java] [--camera ID|all] [--out view.png]
                         [--pick u,v] [--width 1200] [--height 1200] [--force]
  evaluate / render / export 还支持 [--solo 实例路径] [--subtree 路径] [--param 名=值] [--seed 整数] [--defaults]，可直接传 .ts。
未指定作品时打开 @/solstice，未指定相机时输出第一台相机。可用 ASTRA_CHROME 指定 Chromium 路径。`

const argsConfig = {
  allowPositionals: true,
  allowNegative: true,
  options: {
    shape: { type: "string" },
    search: { type: "string" },
    color: { type: "string" },
    limit: { type: "string" },
    file: { type: "string" },
    missing: { type: "boolean" },
    bind: { type: "string" },
    unbind: { type: "string" },
    mtl: { type: "string" },
    name: { type: "string" },
    crop: { type: "string" },
    solid: { type: "boolean" },
    scale: { type: "string" },
    web: { type: "boolean" },
    force: { type: "boolean" },
    help: { type: "boolean", short: "h" },
    port: { type: "string" },
    mode: { type: "string" },
    camera: { type: "string" },
    out: { type: "string" },
    width: { type: "string" },
    height: { type: "string" },
    cell: { type: "string" },
    part: { type: "string" },
    pick: { type: "string" },
    seed: { type: "string" },
    param: { type: "string", multiple: true },
    solo: { type: "string" },
    subtree: { type: "string" },
    defaults: { type: "boolean" },
    tree: { type: "boolean" },
    structure: { type: "boolean" },
  },
} as const

type Values = ReturnType<typeof parseArgs<typeof argsConfig>>["values"]
type Mode = "model" | "voxel" | "java"
interface CommandContext {
  path?: string
  dir: string
  values: Values
  options: ViewOptions
  mode: Mode
}

function parseViewOptions(v: Values): ViewOptions {
  const options: ViewOptions = { subtree: v.subtree, defaults: v.defaults, solo: v.solo }
  if (v.seed !== undefined) {
    options.seed = Number(v.seed)
    if (!v.seed.trim() || !Number.isSafeInteger(options.seed)) throw Error("--seed 需要整数")
  }
  if (v.param) {
    options.params = Object.fromEntries(
      v.param.map((pair) => {
        const [key, value, ...more] = pair.split("=")
        if (!key || !value?.trim() || !Number.isFinite(Number(value)) || more.length)
          throw Error("--param 需要 名称=数字")
        return [key, Number(value)]
      }),
    )
  }
  return options
}

function parseMode(raw?: string): Mode {
  const mode = raw ?? "voxel"
  if (mode !== "model" && mode !== "voxel" && mode !== "java") throw Error("--mode 需要 model、voxel 或 java")
  return mode
}

function parseRenderSize(v: Values): [number, number] {
  const width = Number(v.width ?? 1200),
    height = Number(v.height ?? 1200)
  if (![width, height].every((x) => Number.isInteger(x) && x >= 64 && x <= 8192))
    throw Error("图片宽高应在 64–8192 之间")
  return [width, height]
}

function parsePick(pick?: string) {
  if (pick === undefined) return
  const uv = pick.split(",")
  if (uv.length !== 2 || !uv.every((s) => s.trim() && Number(s) >= 0 && Number(s) < 1))
    throw Error("--pick u,v 按图片左上角归一化，取值范围 [0,1)")
}

function rejectTrialOptions(options: ViewOptions) {
  if (Object.values(options).some((val) => val !== undefined))
    throw Error("试验参数只用于 evaluate、render、export 和查询 bindings。打开独立建筑可直接传入 .ts 文件")
}

function openBrowser(url: string) {
  const opener = process.platform === "win32" ? "explorer.exe" : process.platform === "darwin" ? "open" : "xdg-open"
  spawn(opener, [url], { stdio: "ignore", detached: true, windowsHide: true })
    .on("error", () => console.error("请在浏览器打开 " + url))
    .unref()
}

function printJson(value: unknown, pretty = true) {
  console.log(pretty ? JSON.stringify(value, null, 2) : JSON.stringify(value))
}

const commands: Record<string, (ctx: CommandContext) => Promise<void>> = {
  async blocks({ path, values: v }) {
    const { blocks } = await import("./java.ts")
    printJson(await blocks(path, v.shape, v.color, v.limit))
  },

  async bindings({ path, options, values: v }) {
    if (!path) throw Error("请指定建筑目录")
    const { bindings } = await import("./java.ts")
    printJson(await bindings(resolveInput(path), options, v))
  },

  async list({ path, values: v }) {
    const input = path ?? "@/"
    const library = input.startsWith("@/") ? resolveInput("@/") : undefined
    printJson(await listBuildings(resolveInput(input), library, v.search))
  },

  async import({ path, dir, values: v }) {
    if (!path || !v.out) throw Error(usage)
    if (/\.schem$/i.test(path)) {
      if (v.scale !== undefined || v.solid || v.mtl) throw Error("--scale、--solid 和 --mtl 仅用于 OBJ")
      console.log("已导入 " + await importSchematic(dir, v.out, v))
      return
    }
    if (v.name !== undefined || v.crop !== undefined) throw Error("--name 和 --crop 仅用于 .schem")
    if (!/\.obj$/i.test(path)) throw Error("请选择 .obj 或 .schem 文件")
    const target = await importModel(dir, v.out, {
      mtl: v.mtl,
      scale: v.scale === undefined ? 1 : Number(v.scale),
      solid: v.solid,
    })
    console.log("已导入 " + target)
  },

  async files({ path, dir, values: v }) {
    if (!path) throw Error(usage)
    printJson(inventory(await loadDocument(dir, { defaults: v.defaults })))
  },

  async pack({ path, dir, values: v }) {
    if (!path) throw Error(usage)
    if (!v.out) throw Error("需要 --out 指定新的建筑目录")
    const doc = await loadDocument(dir, { defaults: v.defaults })
    console.log("已打包 " + (await pack(doc, v.out, v.defaults)))
  },

  async new({ path, dir, options }) {
    rejectTrialOptions(options)
    if (!path) throw Error(usage)
    const starter = join(import.meta.dirname, "starter")
    const entries = await readdir(starter)
    for (const file of ["edits.json", "java.json", ...entries])
      if (existsSync(join(dir, file))) throw Error("此处已有 " + file)
    await mkdir(dir, { recursive: true })
    for (const file of entries)
      await cp(join(starter, file), join(dir, file), { recursive: true, force: false, errorOnExist: true })
    console.log("已创建 " + join(dir, "scene.ts"))
  },

  async studio({ dir, options, mode, values: v }) {
    rejectTrialOptions(options)
    const port = Number(v.port ?? 0)
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error("端口无效")
    const { serve } = await import("../server/server.ts")
    const { url: base, doc } = await serve(dir, port)
    const url = v.mode ? base + "/?mode=" + mode : base
    console.log(doc.project.scene.title + "  " + url + "\n" + dir + "  ·  Ctrl+C 退出")
    if (v.web) openBrowser(url)
  },

  async export({ path, dir, options, values: v }) {
    if (!path || !v.out?.toLowerCase().endsWith(".schem")) throw Error("请指定建筑目录和 --out 文件名.schem")
    const out = resolve(v.out)
    if (!v.force && existsSync(out)) throw Error("文件已存在，覆盖请加 --force")
    const { exportSchematic } = await import("../java/schematic.ts")
    const { bytes, ...report } = await exportSchematic(await loadDocument(dir, options))
    await writeOutput(out, bytes, v.force)
    printJson({ out, ...report, bytes: bytes.length }, false)
  },

  async evaluate({ dir, options, values: v }) {
    if (v.structure && (v.out || v.cell))
      throw Error("--structure 用于 evaluate 查看几何结构，不支持 --out 和 --cell")
    printJson(await evaluate(await loadDocument(dir, options), v))
  },

  async render({ dir, options, mode, values: v }) {
    const [width, height] = parseRenderSize(v)
    parsePick(v.pick)
    const out = resolve(v.out ?? "view.png")
    if (!v.force && existsSync(out)) throw Error(out + " 已存在，需要覆盖时加 --force")
    const { serve } = await import("../server/server.ts")
    const { capture, launchBrowser } = await import("../server/render.ts")
    const service = await serve(dir, 0, true, options)
    try {
      const browser = await launchBrowser()
      try {
        const { image, ...report } = await capture(browser, service, {
          width,
          height,
          camera: v.camera,
          mode,
          pick: v.pick,
        })
        await writeOutput(out, image, v.force)
        printJson({ out, ...report }, false)
      } finally {
        await browser.close()
      }
    } finally {
      service.close()
    }
  },
}

async function main() {
  const {
    positionals: [cmd, path, ...extra],
    values: v,
  } = parseArgs(argsConfig)
  if (v.help || !cmd) return console.log(usage)
  if (extra.length || !Object.hasOwn(commands, cmd)) throw Error(usage)
  if (v.search !== undefined && cmd !== "list") throw Error("--search 只用于 list")
  if (v.structure && cmd !== "evaluate")
    throw Error("--structure 用于 evaluate 查看几何结构，不支持 --out 和 --cell")
  const ctx: CommandContext = {
    path,
    dir: path ? resolveInput(path) : join(buildings, "solstice"),
    values: v,
    options: parseViewOptions(v),
    mode: parseMode(v.mode),
  }
  await commands[cmd](ctx)
}

main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
