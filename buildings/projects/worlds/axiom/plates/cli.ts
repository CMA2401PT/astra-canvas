import { parseArgs } from "node:util"
import { writeFile } from "node:fs/promises"
import { compilePlanes, formulaPlane, imagePlane, savePlanes, textPlane } from "./compile.ts"

const help = String.raw`node buildings/axiom/plates/cli.ts [输入] --out 图版.ts
  --text 'Astra 引擎' | --math '\frac{1}{2}mv^2' | --image path.png
  --size 36 --font serif --weight 400 --stroke 0 --color '#ffffff'
  --width 120 --height 60 --thickness 1 --sample 4
  --mode color|gray|mask|lineart --alpha 0.2 --matte '#031615'
  --palette '#444444,#eeeeee' | --colors 24 | --material light
  --dither    误差扩散
  --scene     输出可直接预览的单图作品，默认输出可被其他 scene.ts 导入的索引图
  --force     允许改写目标文件`

async function run() {
  const str = { type: "string" } as const,
    flag = { type: "boolean" } as const
  const { values: args } = parseArgs({
    options: {
      text: str,
      math: str,
      image: str,
      out: str,
      width: str,
      height: str,
      thickness: str,
      font: str,
      size: str,
      color: str,
      weight: str,
      stroke: str,
      sample: str,
      mode: str,
      alpha: str,
      matte: str,
      palette: str,
      colors: str,
      material: str,
      dither: flag,
      force: flag,
      scene: flag,
      help: flag,
    },
  })
  if (args.help) return console.log(help)
  if ([args.text, args.math, args.image].filter(Boolean).length !== 1 || !args.out?.endsWith(".ts"))
    throw Error(help)
  const number = (v?: string) => (v === undefined ? undefined : Number(v))
  const mode = args.mode ?? "color"
  if (mode !== "color" && mode !== "gray" && mode !== "mask" && mode !== "lineart")
    throw Error("mode 请选择 color、gray、mask 或 lineart")
  const opts = {
    width: number(args.width),
    height: number(args.height),
    thickness: number(args.thickness),
    size: number(args.size),
    font: args.font,
    weight: number(args.weight),
    stroke: number(args.stroke),
    color: args.color,
    sample: number(args.sample),
    alpha: number(args.alpha),
    matte: args.matte,
    dither: args.dither,
    palette: args.palette?.split(","),
    colors: number(args.colors),
    material: args.material,
  }
  const art = args.image
    ? imagePlane({ source: args.image, mode, ...opts })
    : args.math
      ? formulaPlane({ latex: args.math, mode, ...opts })
      : textPlane({ text: args.text!, mode, ...opts })
  if (!args.scene) {
    await savePlanes(args.out, { art }, args.force)
  } else {
    const sheets = await compilePlanes({ art })
    const { width: w, height: h } = sheets.art
    await writeFile(
      args.out,
      [
        'import { defineBuilding } from "astra-canvas"',
        'import { planeLibrary } from "@/projects/worlds/axiom/plates/plane.ts"',
        "const plate = planeLibrary(" + JSON.stringify(sheets) + ")",
        'export default defineBuilding({ name: "图版", palette: plate.palette, fills: plate.fills,',
        '  build: () => [plate.plane("art")],',
        '  cameras: [{ id: "top", name: "正视", eye: [' + w / 2 + ",10000," + h / 2 + "],",
        "    target: [" + w / 2 + ",0," + h / 2 + "], fov: 45, ortho: " + (h + 8) + ",",
        "    fitAspect: " + (w + 8) / (h + 8) + ", rect: [0,0,1,1] }],",
        "})",
        "",
      ].join("\n"),
      { flag: args.force ? "w" : "wx" },
    )
  }
  console.log("已生成 " + args.out)
}

run().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
