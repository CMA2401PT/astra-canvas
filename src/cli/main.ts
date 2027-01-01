import { spawn } from "node:child_process"
import { existsSync } from "node:fs"
import { cp, mkdir, readdir } from "node:fs/promises"
import { join, resolve } from "node:path"
import { parseArgs } from "node:util"
import { findAssets, listBuildings, recordSample } from "../workspace/catalog.ts"
import { loadDocument, type ViewOptions } from "../workspace/load.ts"
import { importModel, importSchematic, inventory, pack } from "../workspace/package.ts"
import { buildings, resolveInput, workspace } from "../workspace/paths.ts"
import { coverName, covers } from "../workspace/covers.ts"
import { evaluate } from "./evaluate.ts"
import { writeOutput } from "./output.ts"

const usage = `AstraCanvas · 统一工作台（只打开可信的 TS 作品）
  ./astra-canvas new 作品目录
  ./astra-canvas find [关键词] [--all] [--limit 8]   只读检索共享素材，加 --all 包含作品与内部部件
  ./astra-canvas fit 建筑目录 [更多候选...] [--size 宽,高,深] [--param 名=值] [--seed 整数]   忽略编辑层，试算体素与参数
  ./astra-canvas fit 建筑目录 --record  更新现有 asset.json 的默认样例
  ./astra-canvas list [目录] [--search 关键词]   只读列出目录中的建筑
  ./astra-canvas files 作品目录       显示实际使用的建筑和资源
  ./astra-canvas pack 作品目录 --out 新目录 [--defaults]
  ./astra-canvas import 模型.obj --out 新目录 [--mtl 颜色.mtl] [--solid] [--scale 数值]
  ./astra-canvas import 分件.schem --out 新目录 [--name 建筑名] [--crop x0,y0,z0,x1,y1,z1]
  ./astra-canvas plate [--text 文案 | --math 公式 | --image 图片] --out 图版.ts [--scene] [--force]
  ./astra-canvas blocks [名称或ID] [--color '#rrggbb'] [--shape 形状] [--limit 16]
  ./astra-canvas bindings 作品目录 [--missing] [--file ./子目录/scene.ts] [--bind 键=方块名 | --unbind 键]
  ./astra-canvas export 作品目录 --out building.schem [--force]
  ./astra-canvas studio [作品目录] [--web] [--port 0] [--mode model|voxel|java]
  ./astra-canvas evaluate [作品目录] [--cell x,y,z] [--part ID] [--tree] [--structure] [--out scene.json] [--force]
  ./astra-canvas render [作品目录] [--mode model|voxel|java] [--camera ID|all] [--out view.png | --cover]
                         [--pick u,v] [--width 1200] [--height 1200] [--force]
                         [--tier voxel|basic|shading|accumulation] [--samples N]
                         [--exposure EV] [--direct N] [--sky N] [--sun az,el] [--haze] [--air 0-60] [--no-fog] [--auto-sun-color] [--backdrop 预设|#rrggbb]
  evaluate / render / export 还支持 [--solo 实例路径] [--subtree 路径] [--param 名=值] [--seed 整数] [--defaults]，可直接传 .ts。
未指定作品时打开 @/projects/worlds/first-spring（初春号），未指定相机时输出第一台相机。可用 ASTRA_CHROME 指定 Chromium 路径。`

const argsConfig = {
  allowPositionals: true,
  allowNegative: true,
  options: {
    shape: { type: "string" },
    search: { type: "string" },
    all: { type: "boolean" },
    size: { type: "string" },
    record: { type: "boolean" },
    cover: { type: "boolean" },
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
    // render 渲染档位与光照覆盖参数
    tier: { type: "string" },
    samples: { type: "string" },
    exposure: { type: "string" },
    direct: { type: "string" },
    sky: { type: "string" },
    sun: { type: "string" },
    haze: { type: "boolean" },
    air: { type: "string" },
    "no-fog": { type: "boolean" },
    "auto-sun-color": { type: "boolean" },
    backdrop: { type: "string" },
    // plate 子命令专用参数
    text: { type: "string" },
    math: { type: "string" },
    image: { type: "string" },
    thickness: { type: "string" },
    font: { type: "string" },
    weight: { type: "string" },
    stroke: { type: "string" },
    sample: { type: "string" },
    alpha: { type: "string" },
    matte: { type: "string" },
    palette: { type: "string" },
    colors: { type: "string" },
    material: { type: "string" },
    dither: { type: "boolean" },
    scene: { type: "boolean" },
  },
} as const

type Values = ReturnType<typeof parseArgs<typeof argsConfig>>["values"]
type Mode = "model" | "voxel" | "java"
interface CommandContext {
  path?: string
  extra: string[]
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
    throw Error("试验参数只用于 fit、evaluate、render、export 和查询 bindings。打开独立建筑可直接传入 .ts 文件")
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
  async plate({ values: v }) {
    const { runPlateCommand } = await import("./plate.ts")
    await runPlateCommand(v)
  },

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

  async find({ path, extra, values: v, options }) {
    rejectTrialOptions(options)
    printJson(await findAssets(resolveInput("@/"), [path, ...extra].join(" "), v.all, Number(v.limit ?? 8)))
  },

  async fit({ path, extra, options, values: v }) {
    if (!path) throw Error("请指定要试放的可信建筑路径")
    if (options.solo || options.subtree) throw Error("fit 只接受独立建筑路径，检查局部实例请用 evaluate")
    const { fitAsset } = await import("./fit.ts")
    if (v.record) {
      if (extra.length || v.size !== undefined || v.param || v.seed !== undefined)
        throw Error("--record 仅记录单件素材的默认造型")
      const result = await fitAsset(path, {})
      if (!result.occupied || result.check.length) throw Error("默认造型为空或有警告，请先用 fit 检查")
      await recordSample(workspace(path).entry, { size: result.occupied.size, controls: Object.keys(result.params) })
      return printJson(result)
    }
    if (!extra.length) return printJson(await fitAsset(path, options, v.size))
    const results = []
    for (const candidate of new Set([path, ...extra])) {
      results.push(await fitAsset(candidate, options, v.size))
    }
    printJson({ ready: results.filter((r) => r.decision === "可直接用").map((r) => r.path), results })
  },

  async import({ path, dir, values: v }) {
    if (!path || !v.out) throw Error(usage)
    if (/\.schem$/i.test(path)) {
      if (v.scale !== undefined || v.solid || v.mtl) throw Error("--scale、--solid 和 --mtl 仅用于 OBJ")
      console.log("已导入 " + (await importSchematic(dir, v.out, v)))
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

  async render({ path, dir, options, mode, values: v }) {
    if (v.cover && (!path || v.out || v.param || v.seed !== undefined || v.solo || v.subtree))
      throw Error("--cover 需要指定建筑目录，使用默认造型，不接受 --out 或局部参数")
    const [width, height] = parseRenderSize(v.cover ? { width: "640", height: "480", ...v } : v)
    parsePick(v.pick)
    const out = v.cover ? join(covers, coverName(workspace(dir).entry)) : resolve(v.out ?? "view.png")
    if (v.cover) options.defaults = true
    if (!v.force && existsSync(out)) throw Error(out + " 已存在，需要覆盖时加 --force")
    const { serve } = await import("../server/server.ts")
    const { capture, launchBrowser } = await import("../server/render.ts")
    const service = await serve(dir, 0, true, options)
    try {
      const browser = await launchBrowser()
      try {
        const tier = v.tier as "voxel" | "basic" | "shading" | "accumulation" | undefined
        if (tier && !["voxel", "basic", "shading", "accumulation"].includes(tier))
          throw Error("--tier 需要 voxel、basic、shading 或 accumulation")
        const { image, ...report } = await capture(browser, service, {
          cover: v.cover || /\.jpe?g$/i.test(out),
          width,
          height,
          camera: v.camera,
          mode,
          pick: v.pick,
          tier,
          samples: v.samples !== undefined ? Number(v.samples) : undefined,
          exposure: v.exposure !== undefined ? Number(v.exposure) : undefined,
          direct: v.direct !== undefined ? Number(v.direct) : undefined,
          sky: v.sky !== undefined ? Number(v.sky) : undefined,
          sun: v.sun,
          haze: v.haze,
          air: v.air !== undefined ? Number(v.air) : undefined,
          fog: v["no-fog"] ? false : undefined,
          autoSunColor: v["auto-sun-color"],
          backdrop: v.backdrop,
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
  if (v.help) {
    if (cmd === "plate") {
      const { plateUsage } = await import("./plate.ts")
      return console.log(plateUsage)
    }
    return console.log(usage)
  }
  if (!cmd) return console.log(usage)
  if ((extra.length && cmd !== "fit" && cmd !== "find") || !Object.hasOwn(commands, cmd)) throw Error(usage)
  if (v.search !== undefined && cmd !== "list") throw Error("--search 只用于 list")
  if (v.all !== undefined && cmd !== "find") throw Error("--all 只用于 find")
  if (v.size !== undefined && cmd !== "fit") throw Error("--size 只用于 fit")
  if (v.record !== undefined && cmd !== "fit") throw Error("--record 只用于 fit")
  if (v.cover !== undefined && cmd !== "render") throw Error("--cover 只用于 render")
  if (v.structure && cmd !== "evaluate")
    throw Error("--structure 用于 evaluate 查看几何结构，不支持 --out 和 --cell")
  const ctx: CommandContext = {
    path,
    extra,
    dir: cmd !== "plate" && path ? resolveInput(path) : join(buildings, "projects", "worlds", "first-spring"),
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
