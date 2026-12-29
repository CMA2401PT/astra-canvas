# 从一个种子长出楼群

[潮生埠](../buildings/projects/towns/tideway/scene.ts)沿山坡布置五组共 15 栋楼。河道、街口、两座桥和上山的台阶先定位置，每组楼从街口向外排布，生成的街宽决定驳岸长度。它保留了新天堂里大楼压住街口、矮楼贴在一起、树冠串起街景的构图思路。港口、楼型和店名都是新设计。这个场景不依赖原地图。

## 先选一组轮廓

在 astra-canvas 目录执行。只换种子即可得到一组新楼。看中一栋后，先保留种子和尺寸，再局部调整。

```sh
node src/cli/main.ts studio "@/projects/towns/tideway" --mode java --web
node src/cli/main.ts render "@/shared/architecture/modern/city-block" --seed 71 --param peak=11 --mode java --width 1800 --height 900 --out out/twins.png
node src/cli/main.ts render "@/shared/architecture/modern/city-house" --seed 14481 --param stage=1 --out out/plates.png
node src/cli/main.ts render "@/shared/architecture/modern/city-house" --seed 14481 --param kind=1 --param cut=2 --mode java --out out/dining.png
node src/cli/main.ts export "@/projects/towns/tideway" --solo market/lot-1 --out out/market.schem
```

在自己的作品中可以直接放一组楼。

```ts
import { defineBuilding } from "astra-canvas"
import block from "@/shared/architecture/modern/city-block"

export default defineBuilding({
  name: "上街",
  build: ({ place }) => [place("west", block, { seed: 24, params: { count: 5, peak: 11 } })],
})
```

[街区](../buildings/shared/architecture/modern/city-block/scene.ts)的正面朝 +Z，沿 X 排开。只想换楼群构图，可固定 5 栋、最高 11 层，分别试 22、71、24、121 四个种子。依次是主楼居中、双峰、向一侧降低、主楼偏心。想保留其中一种构图时，把 `rhythm` 固定为 0、1、2 或 3。默认 -1 让种子决定。另有以下可选参数。

| 参数 | 含义 |
| --- | --- |
| `count`、`peak` | 1–12 栋，主楼 3–24 层，0 自动决定层数。塔冠另计 |
| `depth`、`theme` | 进深上限 28–64 格。0 陶砖铜绿，1 青瓷白石，2 赤砖砂岩 |
| `joined` | 1 联排并按楼板位置开门搭桥，0 留出独立巷子并错开前后位置 |
| `interiors`、`signs` | 关掉其中一项可填 0。关掉内饰也会关闭楼梯并补齐楼板 |
| `stage` | 0 原始凸体，1 各层楼板，2 立面与屋面，3 完整建筑 |

`blockPlan(seed, params)` 给出街宽和每个地块的 `id / x / z / seed / params`。街组把相邻楼的门洞、桥面和层高一起定下。净宽 3 格、净高 4 格。隔巷的两栋都至少五层时，还会靠近较矮一栋的顶部再接一座桥。连廊按生成时的外墙位置计算。手动移动某一栋楼或单独覆盖其形状后，需复核衔接。想在别处独立使用这一栋，可取对应地块的种子和参数，把 `links / west / east` 归零，避免在侧墙保留桥洞。

## 再调单栋

换成 [@/shared/architecture/modern/city-house](../buildings/shared/architecture/modern/city-house/scene.ts) 可单独生成一栋。种子决定所有未指定项。首层地板占据 Y=0 的方块，每层高 6 格。

| 参数 | 选项 |
| --- | --- |
| `width`、`depth`、`floors` | 主体宽深 28–64，取偶数。2–24 层。默认 0 自动。门前给雨篷另留 4 格 |
| `form` | 0 逐层削角，1 叠台，2 双翼，3 转角，4 偏塔 |
| `style` | 0 拱窗花箱，1 通长壁柱，2 横向带窗，3 格栅阳台 |
| `tone`、`crown` | 6 组配色 0–5。屋顶 0 钟楼，1 阶梯式尖顶，2 水塔，3 机房，4 平台 |
| `kind` | 0 旅店，1 餐饮，2 商店，3 办公，4 住宅。联动家具、地板与店名 |
| `signSeed`、`interiorSeed` | 单独换店招或重新布置房间。默认 -1 随楼选，显式指定时用非负整数 |
| `cut` | 从下往上显示几层，隐藏屋顶和遮挡视线的灯牌。默认 0 看整栋 |

独立的 [@/shared/props/decor/marquee](../buildings/shared/props/decor/marquee/scene.ts) 提供每类 10 个像素店名。固定 `kind` 和 `index` 可保留文案，单换横竖版、色调和紧凑程度。要加入新字或新店名，修改[字模和词表](../buildings/shared/props/decor/marquee/letters.ts)。

## 怎样迁移到另一种建筑

批量筛选时先用 `cityPlan(seed, params)` 取轮廓、楼层数和每层格数。它不会放家具或生成方块。例如，挑选顶层缩到首层一半以下、适合做屋顶花园的楼。

```ts
import { cityPlan } from "@/shared/architecture/modern/city-house"

const seeds = Array.from({ length: 100 }, (_, i) => i).filter((seed) => {
  const { plates } = cityPlan(seed)
  return plates.at(-1)!.area < plates[0].area / 2
})
```

自己写一套楼型时，可以只取底层两个几何函数。下面从居中的 40×38 凸体切出第 4 层，在临街一侧留出凹口。

```ts
import { envelope, floorPlate } from "astra-canvas"

const body = envelope({ seed: 14481, width: 40, depth: 38, height: 54 })
const fourth = floorPlate(body.section(18), (x, z) => Math.abs(x) > 5 || z < 8)
```

- [envelope](../src/geometry/envelope.ts) 用多个半空间切出三维凸体。可显式给 `planes: [[1, 0.2, 0, 20]]` 保留 x + 0.2y ≤ 20 的一侧。自定义切面替代随机切面，需自行检查楼梯等核心空间。`body.mesh` 可直接展开为实体部件。
- [floorPlate](../src/geometry/floor-plate.ts) 在格心采样轮廓，用可选谓词挖缺口或庭院。`rectangles` 无重叠覆盖楼板，`inset(x,z)` 在外部返回 -1、边沿返回 0，向内逐格增大。`side(x,z)` 为最近外沿的方向，北东南西对应 0 到 3。
- [立面](../buildings/shared/architecture/modern/city-house/facade.ts)让窗框、石线、花台跟随外沿，用相邻楼层的差集生成露台。[室内](../buildings/shared/architecture/modern/city-house/interior.ts)先留交通空间，再在四个象限里找容得下完整家具的矩形。要做另一种地域风格，可以从替换柱距、墙面层次、檐口和屋顶规则开始。

这些规则由作者设计。形体选择、楼群组合、铺设和陈设可以批量执行，尚未实现从任意地图自动推断整套造型规则。
