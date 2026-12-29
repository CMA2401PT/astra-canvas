# 从截面、曲面到格子

`loft`、`patch` 与布尔运算（`union`、`difference`、`intersection`）返回的都是标准 `face` 网格，连续模型预览与体素光栅化共用同一份顶点和三角形索引。完整示例见[镜池莲灯](../buildings/shared/landmarks/fantasy/lotus-lantern/scene.ts)。

```sh
./astra-canvas studio "@/shared/landmarks/fantasy/lotus-lantern" --web
./astra-canvas render "@/shared/landmarks/fantasy/lotus-lantern" --camera all --width 1440 --height 1000 --out out/lotus.png
./astra-canvas render "@/shared/landmarks/fantasy/lotus-lantern" --mode model --param twist=-150 --param rise=17 --out out/reverse.png
./astra-canvas evaluate "@/shared/landmarks/fantasy/lotus-lantern" --subtree island0/cherry --param height=15
./astra-canvas render "@/shared/landmarks/fantasy/lotus-lantern/portal" --param span=18 --out out/portal.png
```

## 用截面做放样

`loft` 把一组高度严格递增的 XZ 轮廓接起来。以下片段可以直接保存为作品的 `scene.ts`。把角度改到 360 度可以绕一整圈。

```ts
import { defineBuilding, loft, rectangle, regular } from "astra-canvas"

export default defineBuilding({
  name: "方圆塔",
  params: { twist: 90 },
  build({ params }) {
    const tower = loft([
      { y: 0, profile: rectangle(20, 20) },
      { y: 12, profile: regular(8, 9, 45), turn: params.twist / 3 },
      { y: 32, profile: regular(8, 6, 45), turn: params.twist, offset: [3, 0] },
    ])
    return [{ id: "tower", fill: "patina", ...tower }]
  },
})
```

- 可以手写轮廓 `[[x, z], …]`，也可以用居中的 `rectangle(宽, 深)` 和 `regular(边数, 外接圆半径, 起始角度)`。后者从 +Z 方向开始，起始角默认 0 度。
- 每层的 `turn` 表示绕 Y 轴的绝对角度，90 度将 +Z 转向 +X。`offset` 表示转完以后在 XZ 平面平移多少。两者默认都为零。
- 第一对角点决定各层轮廓的对应关系。轮廓会按统一方向排列。边数不同时，算法按顶点序号占总边数的比例沿直边补点，保留原有角点。相邻角点不要重复，避免轮廓在层内或插值过程中自交。
- 默认闭合顶底。传入第二个参数 `{ solid: false }` 得到两端敞开的侧壁，还可用 `thickness` 让这层侧壁有厚度。默认两层之间每转至多 10 度采样一次，指定 `{ steps: 8 }` 会让每对相邻截面之间固定分成 8 段。
- 想把折角变成圆滑的腰线时，可传入 `{ smooth: true }`。控制点坐标、偏移和角度各自沿高度做单调三次插值，在转折处保留极值。默认每对截面至少细分 6 段。可与 `steps` 一起使用。

[塔身](../buildings/shared/landmarks/fantasy/lotus-lantern/spire/scene.ts) 每层都有 8 个角，`body.points.filter((_, j) => j % 8 === i)` 能取出第 i 根螺旋肋上的点。让独立的线沿这些点贴着塔身走，就可以单独给它指定材料。

## 用控制点做屋顶

`patch` 用矩形排列的控制点生成一张 Bézier 曲面。每行至少两个点，至少两行，各行等长。四角落在曲面上，内部控制点调节弧度。下例把中间一行抬高，做出带脊的曲面。

```ts
import { patch } from "astra-canvas"

const canopy = patch([
  [[-6, 0, -8], [0, 2, -8], [6, 0, -8]],
  [[-9, 2,  0], [0, 9,  0], [9, 2,  0]],
  [[-6, 0,  8], [0, 2,  8], [6, 0,  8]],
], { steps: [8, 12] })
const roof = { id: "canopy", fill: "porcelain", ...canopy }
```

`steps` 默认两个方向各细分 12 段。传入 `[u, v]` 时，u 沿每行，v 沿行与行之间。编号 `i * (v + 1) + j` 对应第 i 列、第 j 行的采样点。[莲瓣](../buildings/shared/landmarks/fantasy/lotus-lantern/petal/scene.ts) 把最后一行控制点都收到尖端，取两侧采样点做金边。无厚度的三角面按接触的格子采样。传入 `thickness` 后，每个三角形都沿自身法向向上下各挤出一半，转折剧烈的地方应检查接缝。

## 开门洞，拼合实体

`union(a, b, …)` 取并集，`difference(a, b, …)` 从第一件依次切去后续实体，`intersection(a, b, …)` 保留共同部分。输入可带局部 `transform`。结果仍然可以参加布尔运算。

```ts
import { difference } from "astra-canvas"

const arch = difference(
  { kind: "box", center: [0, 8, 0], size: [21, 16, 4] },
  { kind: "cylinder", center: [0, 0, 0], radius: 6, height: 8,
    transform: { rotate: [90, 0, 0], translate: [0, 7, 0] } },
  { kind: "box", center: [0, 3, 0], size: [12, 8, 10] },
)
const gate = { id: "arch", fill: "marble", ...arch }
```

[门廊](../buildings/shared/landmarks/fantasy/lotus-lantern/portal/scene.ts) 的刀具体积超出墙体，保证切穿。支持长方体、圆柱和圆台、椭球、正半径球、圆环、封闭放样及其他封闭三角网格。使用单侧薄片、零厚度线或得到空结果会报错。曲面实体在运算前会离散成三角形，避免接近相切、重叠的共面切口和极小碎片。在原点附近做运算，再给成品放置世界变换可以减小浮点误差。

## 给成品挂上填充

三个工具生成的都是普通 `face`，带有 `points`、`triangles` 和 `solid`。连续预览和采样共享这份网格。封闭实体需要三角形法向一致向外，内部和表面都能命中。传入填充函数的 `distance` 是格心到最近三角面的局部距离，可以像[碧釉灯塔](../buildings/shared/landmarks/fantasy/lotus-lantern/spire/scene.ts)一样只给外壳上色，内部每隔六格铺一层楼板。

```ts
apply({ distance, local: [, y] }) {
  if (distance <= 2) return "patina"
  if (Math.floor(y) % 6 === 0) return "slate"
}
```

没有返回材质的格子保留之前的内容。需要清空时显式返回 `"air"`。细金线可设置 `sampling: "touch"` 防止断开。其他模式参见[采样和填充](studio-sampling.md)。

反复调整形状时，优先把控制点、尺寸或转角接到建筑的参数上。直接编辑三角网格的顶点会覆盖该部件的采样点，调整细分段数后可能与新的顶点编号不再匹配。
