# 文字、公式和图稿转方块

在 `astra-canvas/` 目录运行。制作时使用本机 Chrome 和字体，输出为压缩索引图。作品只读取 `art.ts` 和 `plane.ts`，每个有色像素生成实际方块，留空格保留下层内容。项目已包含解码依赖 `fflate`。

## 单图

```sh
mkdir -p out
node buildings/projects/worlds/axiom/plates/cli.ts --text '引擎 / Astra' --height 36 --color '#007361' --thickness 2 --scene --out out/title.ts
sh astra-canvas render out/title.ts --width 1200 --height 300 --out out/title.png
node buildings/projects/worlds/axiom/plates/cli.ts --math '\eta=1-\frac{Q_o}{Q_i}' --height 48 --material silver --out out/eq.ts
node buildings/projects/worlds/axiom/plates/cli.ts --image piston.png --mode lineart --alpha .35 --width 240 --material light --out out/piston.ts
node buildings/projects/worlds/axiom/plates/cli.ts --image badge.svg --width 128 --colors 16 --dither --out out/badge.ts
```

`--scene` 直接生成独立作品，省略时导出含 `art` 的图集。重复写入需加 `--force`。只给宽或高会保持比例。输入支持 PNG、JPG、WebP、SVG。`color` 保留颜色，`gray` 灰阶，`mask` 只看透明度，`lineart` 将白底深线转为透明底亮线。`--alpha` 设置最低覆盖率，`--matte '#001616'` 把半透明边缘混入预期底色。文字可用 `--stroke .25` 加粗，`--sample 4` 开四倍超采样。`--palette '#536963,#cbdad6'` 指定色表。

## 批量制图

把脚本和场景放在同一目录。以下示例的导入路径适合 `plates/example/`。

```ts
import { savePlanes, textPlane, formulaPlane, imagePlane } from "../compile.ts"

await savePlanes("art.ts", {
  label: textPlane({ text: "引擎", font: "serif", height: 32, material: "light" }),
  eq: formulaPlane({ latex: String.raw`\frac{r}{\ell}`, height: 42, material: "silver" }),
  plot: imagePlane({ source: "port.svg", width: 90, mode: "gray", dither: true }),
})
```

```ts
import { defineBuilding } from "astra-canvas"
import { planeLibrary } from "../plane.ts"
import art from "./art.ts"

const { palette, fills, plane } = planeLibrary(art)
export default defineBuilding({
  name: "铭牌", palette, fills,
  build: () => [
    plane("label", { at: [0, 0, 0], thickness: 2, outline: true }),
    plane("eq", { at: [100, 0, 0] }),
    plane("plot", { at: [0, 96, 60], rotate: [90, 0, 0] }),
  ],
})
```

`at` 为左上角底面，向右 +X，向下 +Z，厚度沿 +Y。`rotate` 以此点为轴心，`scale` 可按三轴指定。斜面细线可加 `sampling: "touch"`。默认使用一个箱体采样，`outline: true` 会生成额外的轮廓网格，让模型视图也能显示单色字形。彩色细节见体素视图。重复放同一图时另给 `id`。自定义 `material` 须在场景 `palette` 声明，导出 Java 时按项目规则绑定。

公式用原生 MathML 排版，支持常见希腊字母、上下标、`\frac`、`\sqrt`、`\sin`、`\dot`、`\oint` 等简式 TeX。复杂公式可先导出 SVG。

## 范例与验证

修改 [款识源稿](example/design.ts) 可替换署名、边框和编号。[引擎手稿](design.ts) 另有原创活塞、气门和循环图。重跑源稿会改写旁边的 `art.ts`，换字体后请复核尺寸。

```sh
node buildings/projects/worlds/axiom/plates/example/design.ts
sh astra-canvas render '@/projects/worlds/axiom/plates/example' --width 1400 --height 280 --out out/signature.png
sh astra-canvas render '@/projects/worlds/axiom/plates' --param paper=1 --width 1672 --height 870 --out out/proof.png
node --test buildings/projects/worlds/axiom/plates/planes.test.ts
```
