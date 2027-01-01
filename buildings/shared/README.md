# 共享建筑资产与程序化能力库 (`@/shared`)

`buildings/shared/` 是 AstraCanvas 面向所有世界、城镇与展陈作品的公共创作底座，分为两部分：**程序化创作库 (`@/shared/lib/*`)** 与 **可放置三维资产 (`@/shared/<分类>/<子类>/<名称>`)**。

## 1. 程序化创作库 (`@/shared/lib/*`)

| 模块 | 核心导出 | 适用场景 |
| --- | --- | --- |
| [`lib/relief.ts`](lib/relief.ts) | `computeDeepBottom`, `solidColumnSpans`, `sampleGeologicalStrata`, `chamferDistance`, `erodeD8` | 大型世界全实心地质体（自地表穿透透明水体直抵基岩底面，配合 16³ 均匀分块快写）、欧氏近似距离场与 D8 汇流侵蚀山脊 |
| [`lib/clouds.ts`](lib/clouds.ts) | `formBank`, `makeCloudPalette`, `alpineCloudDyes`, `twilightCloudDyes`, `dawnCloudDyes`, `sightlineCorridor` | 3D 热对流体积积云生成、太阳步进自阴影着色与主镜头视线净空走廊切割 |
| [`lib/sparse-grid.ts`](lib/sparse-grid.ts) | `Shell`, `mist` | 局部云团构建用的 `SchematicGrid` 坐标壳层辅助器与 128³ 无缝三维平铺薄雾噪声（非核心体素存储） |
| [`lib/joinery.ts`](lib/joinery.ts) | `Joinery` (`span`, `stairFlight`, `arcadeRow`), `swatch`, `autoJavaBlock`, `paints`, `beacon`, `lens`, `translated` | 闭合整数格木作/石作/台阶/拱券装配 DSL、色彩自动推断 Java 1.21 方块与机位平移辅助 |
| [`lib/loft.ts`](lib/loft.ts) | `circleProfile`, `roundedRectProfile`, `taperedTube` | 配合核心 SDK `sweep()` 构建三维渐缩管线、飞扶壁、盘龙脊躯与拱肋 |
| [`lib/scatter.ts`](lib/scatter.ts) | `scatterGrid`, `sprig` | 坡度与净空感知的确定性网格抖动散点器、6 连通针叶树枝簇生成器 |
| [`lib/typography.ts`](lib/typography.ts) | `plaqueParts`, `glyph5x7` | 建筑门额、街招与纪念碑 5×7 体素浮雕字牌 |

## 2. 可放置共享资产目录

所有共享资产均带有 `asset.json` 元数据卡片（含 `sample.size`、`controls` 参数范围与 `use` 对齐说明），可通过 CLI 快速检索与试放：

```bash
./astra-canvas find 关键词
./astra-canvas fit "@/shared/architecture/folk/harbor-arcade" --size 32,20,16
```

- **`architecture/`**：完整单体与街坊建筑
  - `chinese/`：东方传统厅堂（`jade-hall`）、宫阙（`jin-palace`, `jin-ensemble`）、合院（`jin-court`）、水街民居（`jin-house`, `jin-veranda`, `akane-loft`）
  - `classical/`：古典圆厅（`forum-rotunda`）、折顶旅馆（`arc-mansard`）、翼门（`seraph-arch`）
  - `folk/`：海港石券骑楼（`harbor-arcade`）、陡脊吊脚楼（`quay-house`）、林间木屋（`glade-cottage`）、谷仓与瞭望台（`mesa-barn`, `metro-lookout`, `pyre-wayhouse`）
  - `modern/`：参数化现代楼宇与连廊街坊（`city-house`, `city-block`, `district`, `helix-tower`, `metro-depot`）
- **`parts/`**：桥梁、城垣、阶梯与棚架构件（`jade-bridge`, `jin-walk`, `kasumi-stair`, `quay-pergola`, `glade-lift`, `forum-portico`, `lume-gate` 等）
- **`landmarks/`**：大型地标与雕塑（`seraph-vigil`, `wyrm-spline`, `wyrm-orbit`, `lotus-lantern`, `star-wheel`, `jin-pagoda`, `metro-coil`）
- **`nature/`**：自然植被、水生植物与大气景观
  - `sky/cloud-bank`：可直接 `place()` 的参数化 3D 热对流体积积云（支持晴昼高山、暮光、破晓三套色温）
  - `trees/`：`cloud-tree`, `cherry-tree`, `street-tree`, `grove`
  - `water/`：`paradise-lotus`
- **`props/`**：船只、天文仪器、热气球与灯具陈设（`sampan`, `meridian-orbit`, `meridian-scope`, `glade-balloon`, `haru-beacon`, `pyre-canopy`, `glade-glassblossom`）

## 3. 共享库卫生准则

- 共享资产必须保持自包含与纯参数化驱动，**禁止**在 `buildings/shared/` 内留存 `edits.json`（机位与默认参数应直接固化在 `scene.ts` 中）。
- 新增或修改共享资产后，运行 `./astra-canvas fit "@/shared/路径" --record` 更新 `asset.json` 的实测占地与连通性检查。
