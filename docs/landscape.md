# 地形、地质剖面与三维大气指南

AstraCanvas 提供两套互补的地形与自然环境方案：**声明式矢量特征地形（`terrain` + `strataFill`）** 适用于中小型山水城镇与展陈沙盘；**厚实六面封闭沙盘高度场（`@/shared/lib/relief.ts` + `Fill.columnSpans`）+ 3D 热对流体积云（`@/shared/lib/clouds.ts`）** 适用于千万级体素的大型世界。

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

## 2. 大世界厚实沙盘地质体 (`@/shared/lib/relief.ts` & `Fill.columnSpans`)

在 `1000×1000` 级别的大型世界中，绝对禁止只铺 1~2 格悬空薄皮或仅在四周挂一圈空心围裙（在工作台仰视底面、点选分块「只显示」Solo、擦除挖掘或导出 `.schem` 时都会立刻露馅）。

`computeDeepBottom`、`isDioramaFloor`、`dioramaColumnSpans` 与 `sampleGeologicalStrata` 构建真正的**厚实六面封闭沙盘地质体**：

1. **河谷低地 100% 全实心贯通（`fullSolidBelowY`）**：中央盆地、花洲、水系与聚落平地（如《初春号》`level <= 12` 区域）每一列从地表到 `baseY`（如 `-22`）100% 连续实心填充，零内部空腔。
2. **全图封底基座（`isDioramaFloor`）与分块六面封闭岩芯（`bulkheadStride: 64`）**：全图所有 `(x, z)` 列底部均铺满深板岩基座与矿脉嵌线，仰视底面 100% 严密厚实；每个 `64×64` 地形分块包络盒与四壁隔墙完整直落 `baseY`，在 Studio 模型视图、选中框与 Solo「只显示」下均为完整的六面封闭地质岩芯。
3. **高山深层岩壳与透明水体穿透（`crustDepth: 12..14`, `solidSurfaceAt`）**：千米高峰表层以下保留 12~14 格连续片麻岩层，配合 `Fill.columnSpans` 在轴对齐体素化器中直接跳过地表上方的整片天空与深山盲区；半透明河流与浅海按真实水下河床标高 `bed[i]` 砌筑水下岸壁。
4. **辅助水文工具**：同模块还提供双遍 3/4 权重距离场 `chamferDistance`（用于海岸浅滩等深线）与 D8 汇流累积水力侵蚀器 `erodeD8`（用于刻蚀冰川沟壑）。

实战范例见 [`buildings/projects/worlds/first-spring/basin/`](../buildings/projects/worlds/first-spring/basin/land.ts) 与 [`buildings/projects/worlds/atlas/terrain/surface.ts`](../buildings/projects/worlds/atlas/terrain/surface.ts)。

## 3. 三维热对流体积云 (`@/shared/lib/clouds.ts` & `cloud-bank`)

- **直接放置共享资产**：在任意场景中 `import cloudBank from "@/shared/nature/sky/cloud-bank"`，通过 `{ span, rise, depth, puffs, shear, tone }`（`tone`: `0` 晴昼高山、`1` 暮光紫金、`2` 破晓绯金）即可在远山或海湾上空布置多组独立种子的三维积云。
- **定制世界级云海与视线走廊**：使用 `@/shared/lib/clouds.ts` 的 `formBank(spec, lighting)` 与 `sightlineCorridor(from, to, options)`，可在热对流云团与平铺薄雾场中自动切出主镜头与地标建筑的视线通道，并沿太阳方向做射线步进自阴影着色（范例见 [`buildings/projects/worlds/first-spring/clouds/scene.ts`](../buildings/projects/worlds/first-spring/clouds/scene.ts) 与 [`buildings/projects/worlds/unread-sunrise/sky/scene.ts`](../buildings/projects/worlds/unread-sunrise/sky/scene.ts)）。
