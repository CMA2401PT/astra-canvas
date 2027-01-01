# 地形、地质剖面与三维大气指南

AstraCanvas 提供两套互补的地形与自然环境方案：**声明式矢量特征地形（`terrain` + `strataFill`）** 适用于中小型山水城镇与展陈沙盘；**全实心高度场地质体（`@/shared/lib/relief.ts` + `Fill.columnSpans`）+ 3D 热对流体积云（`@/shared/lib/clouds.ts`）** 适用于千万至亿级体素的大型世界。

## 1. 声明式地形与 `strataFill`（中小城镇与展陈）

从 `"astra-canvas"` 导入地形原语，在同一局部 XZ 坐标系内叠加台地、山峰、山脊带、自定义高度场与水系：

```ts
import {
  defineBuilding,
  terrain,
  plain,
  mountain,
  ridge,
  heightfield,
  river,
  lake,
  terrainField,
  strataFill,
} from "astra-canvas"

const land = terrain(
  "valley",
  [
    plain([[-120, -100], [120, -100], [120, 100], [-120, 100]], { y: 0 }),
    ridge([[-110, -85], [0, -95], [110, -80]], { height: 32, width: 52, y: 8 }),
    heightfield(
      [[-80, -40], [80, -40], [80, 40], [-80, 40]],
      (x, z) => Math.sin(x * 0.08) * Math.cos(z * 0.08) * 3,
      { y: 2, blend: 12 },
    ),
    river([[-120, 35], [0, 42], [120, 30]], { width: 18, y: -1, depth: 5 }),
    lake([[-40, 20], [40, 20], [45, 75], [-45, 75]], { y: -1, depth: 6 }),
  ],
  { base: -10, fill: "geology" },
)
```

### 查询地表标高、水深与坡度

`const field = terrainField(land)` 提供带空间哈希缓存的高速查询：
- `field.column(x, z)`：返回 `{ ground, water }`（未命中轮廓返回 `undefined`）。
- `field.slope(x, z)`：返回局部梯度模长，适合约束树木散点（如跳过 `slope > 1.2` 的陡崖）或触发裸岩材质。

### 用 `strataFill` 一键生成地质切边与渐变水深

无需手写冗长采样分支，`strataFill` 内置表草、底土、褶皱沉积岩、河床、浅滩到深潭水色、高山雪线以及沙盘底座嵌线：

```ts
const geology = strataFill({
  meadow: ["grass", "moss"],
  alpine: "rock",
  snow: "porcelain",
  alpineY: 26,
  snowY: 38,
  soil: "soil",
  soilDepth: 2,
  strata: ["sandstone", "slate", "graphite"],
  bed: "sand",
  water: ["shallows", "bayWater", "deepSea", "foam"],
  plinth: { baseY: -10, material: "graphite", trimMaterial: "brass" },
})
```

完整实战示例见 [`buildings/projects/towns/tideway/terrain.ts`](../buildings/projects/towns/tideway/terrain.ts) 与 [`buildings/projects/towns/jinzhou/valley.ts`](../buildings/projects/towns/jinzhou/valley.ts)。

## 2. 大世界全实心地质体 (`@/shared/lib/relief.ts` & `Fill.columnSpans`)

在 `1000×1000` 级别的大型世界中，禁止只铺 1~2 格悬空薄皮或在山体内部留空腔（在工作台漫游、剖切、点选分块「只显示」Solo、擦除挖掘或导出 `.schem` 时都会立刻露馅）。

`computeDeepBottom`、`solidColumnSpans` 与 `sampleGeologicalStrata` 构建真正的 **100% 全实心自然地质体**：

1. **全山体 100% 实心基岩贯通（`solidColumnSpans`）**：每一列从 `baseY` 到 `crustBottomY - 1` 直接以 `[baseY, crustBottomY - 1, coreMaterial]` 返回实心基岩段，命中体素引擎的 16³ 均匀分块 O(1) 快写路径，无需在山腹挖空或人为加设隔墙与人造底座。
2. **表层精细地层与外沿剖面（`crustDepth: 12..14`, `borderWidth: 2`）**：地表下 12~14 格、河谷低地与外沿 2 格边界逐格调用 `apply()`，绘制自然褶皱岩层、表土、草甸与雪线；半透明河流、冰盖与浅海按真实水下河床标高 `bed[i]` 砌筑多格水深与水下岸壁。
3. **辅助水文工具**：同模块还提供双遍 3/4 权重距离场 `chamferDistance`（用于海岸浅滩等深线）与 D8 汇流累积水力侵蚀器 `erodeD8`（用于刻蚀冰川沟壑）。

实战范例见 [`buildings/projects/worlds/first-spring/basin/`](../buildings/projects/worlds/first-spring/basin/land.ts) 与 [`buildings/projects/worlds/atlas/terrain/surface.ts`](../buildings/projects/worlds/atlas/terrain/surface.ts)。

## 3. 三维热对流体积云 (`@/shared/lib/clouds.ts` & `cloud-bank`)

- **直接放置共享资产**：在任意场景中 `import cloudBank from "@/shared/nature/sky/cloud-bank"`，通过 `{ span, rise, depth, puffs, shear, tone }`（`tone`: `0` 晴昼高山、`1` 暮光紫金、`2` 破晓绯金）即可在远山或海湾上空布置多组独立种子的三维积云。
- **定制世界级云海与视线走廊**：使用 `@/shared/lib/clouds.ts` 的 `formBank(spec, lighting)` 与 `sightlineCorridor(from, to, options)`，可在热对流云团与平铺薄雾场中自动切出主镜头与地标建筑的视线通道，并沿太阳方向做射线步进自阴影着色（范例见 [`buildings/projects/worlds/unread-sunrise/sky/scene.ts`](../buildings/projects/worlds/unread-sunrise/sky/scene.ts)、[`buildings/projects/worlds/afterglow/clouds/scene.ts`](../buildings/projects/worlds/afterglow/clouds/scene.ts) 与 [`buildings/projects/worlds/voyage/weather/scene.ts`](../buildings/projects/worlds/voyage/weather/scene.ts)）。
