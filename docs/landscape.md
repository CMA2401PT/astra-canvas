# 画道路和地形

在 `scene.ts` 里用 `road` 画路的中心线，用 `junction` 放路口。把要一起开挖的平原、山体和河湖放在同一个 `terrain` 里。下面是一座可以直接运行的小场景。

```ts
import { defineBuilding, junction, lake, mountain, plain, rectangle, river, road, terrain } from "astra-canvas"

export default defineBuilding({
  name: "湖畔小桥",
  build() {
    const land = terrain("land", [
      plain(rectangle(72, 48)),
      mountain([[-34, -19], [-22, -20], [-18, -8], [-32, -4]], { height: 9 }),
      lake([[4, -16], [14, -20], [21, -13], [12, -6], [4, -9]], { depth: 4 }),
      river([[10, -24], [11, -12], [8, 6], [15, 24]]),
    ])
    const cross = junction("cross", [-12, 5])
    return [
      land,
      cross,
      road("west", [cross.west, [-36, 5]]),
      road("north", [cross.north, [-12, -10], [-9, -24]]),
      road("south", [cross.south, [-12, 24]]),
      road("bridge", [cross.east, [0, 4, 6], [16, 4, 6], [26, 1, 3], [36, 1, 3]], { thickness: 2 }),
    ]
  },
})
```

## 沿中心线铺路

- `road(id, 路径, 选项)` 最少给两个点。平路和路口都可以只写 `[x, z]`，默认路面 Y = 1，刚好在默认平原上铺一层。接路口时沿用路口高度。坡道用 `[x, y, z]` 指定路面顶高。默认 `width: 8`、`thickness: 1`，厚度向下延伸。
- 曲线默认穿过各点，同一横截面左右等高。可设 `smooth: false` 画折线，连接路口的首尾仍会过渡到出口方向。相邻点要在 XZ 平面上错开。当转弯半径小于半个路宽，内侧会收窄。想保持等宽，可把转弯点拉远。
- `junction(id, 中心点, { width: 8 })` 是独立的方形路口，记得和路一起返回。用 `.north`（−Z）、`.east`（+X）、`.south`（+Z）、`.west`（−X）作起点或终点，例如 `road("link", [a.east, b.west])`。移动路口会带动端点。未指定路宽时，优先跟随起点路口，其次是终点路口。
- 做立交时分别画上下两条路，给上层足够的净空。路径在平面上相交不会自动建路口。桥墩可单独放置，见[松湾立交源码](../buildings/projects/crossing/scene.ts)。
- 默认填充 `road` 沿弯道画标线，`params: { dash: 6 }` 可调虚线周期。自定义[填充函数](studio-sampling.md)可读 `s.along`（沿线里程）、`s.road?.offset`（距中心线的有符号横向距离）和 `s.road?.depth`（距路面的向下深度）。

## 用轮廓造地

`terrain(id, 特征列表, { base: -6 })` 从共用底面向上填实。点都写局部 `[x, z]`，每项可单独设置 `y`，默认 0，须高于底面。

| 特征 | 怎么画 | 高度与默认值 |
| --- | --- | --- |
| `plain` | 至少三点围出平原 | `y` 是地表 |
| `mountain` | 围出山脚 | 从 `y` 起坡，`height: 12` |
| `lake` | 围出湖岸 | `y` 是水位，`depth: 3` |
| `river` | 至少两点画中心线 | 同湖泊，另有 `width: 6`、`smooth: true` |

至少画一片平原或山地。地表重叠处取较高的一层，再统一挖河湖、填水，靠岸变浅，底部留土。河湖只影响本地块内有陆地的位置，水位最高到当地原地表。想挖深湖，可同时降低 `base`。默认填充 `landscape` 会区分水、沙、草、土与岩层。

摆树或桥墩时，在 `build` 里先创建 `const field = terrainField(land)`（从 `astra-canvas` 导入 `terrainField`），再用 `field.column(x, z)` 查询位置。地块外返回 `undefined`，地块内的 `ground` 是地表或床底顶高，`water` 是可选的水面顶高。水位可能为 0，用 `column.water !== undefined` 判断有水。自定义填充可直接读 `s.terrain`，用当前位置和床底的高度区分水和土。

## 在 Studio 操作

- 在「场景 ＋」选择「道路」，点击画中心线，也可以按住拖出直路。选择「十字路口」会在视口中心附近放置路口。拖动中心点移动路口，从边缘的橙点拉出新路，或把已有道路的端点拖到橙点上。拖开即可断开。
- 道路控制点沿水平面移动，滚轮调节自由点高度，Shift 微调。连接点的高度跟着路口走。加点、删点、改路宽都在属性面板中。
- 选择「实体地形」围出第一片平原，再用地形属性中的「山体」「河流」「湖泊」继续画。切换「当前轮廓」调整已有地形。改轮廓会把这块地形的特征列表写进修改层。若要重新使用脚本生成的列表，可还原该部件的修改。
- 绘制时点击加点，退格删点，双击或 Enter 完成，Esc 取消。默认格心采样直接按高度场计算，连续模型预览会简化超大地块的细节，窄河和小岛建议切到体素视图核对。

## 核对结果

在仓库根目录运行。`--part cross` 会列出路口的 `ports`，包括各吸附点的世界坐标、朝向与宽度。`--part ramp` 可查看匝道的中心线和连接关系。两次 `--cell` 查询[松湾立交](../buildings/projects/crossing/README.md)湖中的同一格，把湖深从 5 改为 3 后，这一格会从水变为河沙。

```sh
npm run canvas -- evaluate "@/projects/crossing" --structure --part cross
npm run canvas -- evaluate "@/projects/crossing" --structure --part ramp
npm run canvas -- evaluate "@/projects/crossing" --cell 24,-4,-25
npm run canvas -- evaluate "@/projects/crossing" --cell 24,-4,-25 --param lakeDepth=3
npm run canvas -- render "@/projects/crossing" --param rise=15 --out out/high.png
```

旧作品可继续用 `line`、`face`、`fill: "road"`、`fill: "terrain"` 和 `terrainHeight`，无需迁移。
