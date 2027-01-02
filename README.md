# AstraCanvas

用 TypeScript 编写三维体素建筑、程序化大地形与世界场景的创作引擎与工作台。

作品以可读、可组合的 TypeScript 模块描述连续三维形体、声明式地质地层、三维体积云与参数化建筑构件，基于 16³ 调色板分块体素引擎与 WebGPU 多档射线渲染视口（支持 `体素 / 基础 / 光影` 三档、静止渐进全局光照累积、太阳/天空/大气控制面板、透视自由漫游与正交视角）实时预览与非破坏性手修（`edits.json`），并一键无头渲染高清图册或导出为 Minecraft Java 26.3 `.schem` 结构与离线漫游包。

## 作品画廊

### 大型世界 (`@/projects/worlds/*`)

| 作品 | 路径 | 核心特征 |
| --- | --- | --- |
| **初春号** | [`buildings/projects/worlds/first-spring`](buildings/projects/worlds/first-spring/README.md) | `1216×1152` 高山融雪盆地、`BASE_Y=-22` 全实心褶皱片麻岩山体、全流域冰盖浮冰与多格深湍泉/冰下暗流、30 座生态聚落模块 |
| **星海图志** | [`buildings/projects/worlds/atlas`](buildings/projects/worlds/atlas/README.md) | `1280×1160` 滨海大都会、`BASE_Y=-20` 全实心自然基岩海床与山岭、近岸多格半透明浅滩、北岭体积积云与分区现代街廓 |
| **同一捧水 · 第 25 个小时** | [`buildings/projects/worlds/confluence`](buildings/projects/worlds/confluence/README.md) | 双岸镜像梯田果园、干垒石挡墙、`BASE_Y=-18` 全实心多格深海蚀柱海湾、落日浑天仪与跨海长堤 |
| **远航 · 1.08 格** | [`buildings/projects/worlds/voyage`](buildings/projects/worlds/voyage/README.md) | 从随机之海生长出的悬空书页长阶、三维热对流暮光体积云海、海螺星空室与破晓回廊 |
| **远航 · 和你看同一颗太阳** | [`buildings/projects/worlds/afterglow`](buildings/projects/worlds/afterglow/README.md) | 抬升至云海之上的长阶续篇，下辖活字印书坊、日光总馆、北境 D8 水力侵蚀雪岭与 `BASE_Y=-16` 全实心西岛融雪山城 |
| **还没读过的日出** | [`buildings/projects/worlds/unread-sunrise`](buildings/projects/worlds/unread-sunrise/README.md) | `BASE_Y=-16` 全实心火山玄武岩群岛、多格漫反射碎金海面、真实 3D 破晓体积积云、365 日日冕与飞越晨昏线的协和客机 |
| **花火云津 · 2027 丁未** | [`buildings/projects/worlds/year-of-the-ram`](buildings/projects/worlds/year-of-the-ram/README.md) | `501×501` 青绿山水石笋峰林、`FLOOR=42` 全实心起伏倒影湖床、上元花灯水市与凌空金羊 |
| **公理之城** | [`buildings/projects/worlds/axiom`](buildings/projects/worlds/axiom/README.md) | 以数学公理、手绘字体图版（`astra-canvas/plates`）与古典穹顶构筑的知识圣殿 |

![初春号](docs/images/first-spring.jpg)

![星海图志](docs/images/atlas.jpg)

![同一捧水 · 第 25 个小时](docs/images/confluence.jpg)

![远航 · 1.08 格](docs/images/voyage.jpg)

![远航 · 和你看同一颗太阳](docs/images/afterglow.jpg)

![还没读过的日出](docs/images/unread-sunrise.jpg)

![花火云津 · 2027 丁未](docs/images/year-of-the-ram.jpg)

![公理之城](docs/images/axiom.jpg)

### 城镇与庭院 (`@/projects/towns/*`)

- **潮生埠**（[`buildings/projects/towns/tideway`](buildings/projects/towns/tideway/README.md)）：海岬山脊环抱的三叠石埠港城，含 `strataFill` 海岸沉积岩剖面、石券骑楼运河、晴棚早市、弧形防波堤灯塔与远山体积积云。
- **锦州 · 云津阙**（[`buildings/projects/towns/jinzhou`](buildings/projects/towns/jinzhou/README.md)）：水墨北山与深泓运河之上的东方宫阙城池，含可展宽翼角城门、夹城合院与须弥折殿群。
- **曦轮庭**（[`buildings/projects/towns/solstice`](buildings/projects/towns/solstice/README.md)）：八角鎏金石座、双层镜池、云冠春樱与玫瑰铜天文钟尖塔。

![潮生埠](docs/images/tideway.jpg)

### 特性展陈 (`@/projects/showcase/*`)

- **松湾镇**（[`buildings/projects/showcase/landscape-town`](buildings/projects/showcase/landscape-town/README.md)）：`terrain()` 地形特征、`road()` / `junction()` 路网吸附与跨高差索道示例。
- **听云渡**（[`buildings/projects/showcase/waterfront-atelier`](buildings/projects/showcase/waterfront-atelier/README.md)）：东方合坡连檐水阁、吊脚晴棚与三叠山瀑水岸示例。
- **暮星观象殿**（[`buildings/projects/showcase/celestial-hall`](buildings/projects/showcase/celestial-hall/README.md)）：回转体、三维样条盘龙、双倒角立体日冕与昼夜双态材质示例。

## 模块分层与包入口

AstraCanvas 从创作者视角将公开接口严格划分为三层无环入口：

1. **`"astra-canvas"`（创作者核心 SDK，`src/index.ts`）**
   - **建筑与组合**：`defineBuilding`, `defineSchematic`, `rasterize`
   - **几何与三维扫掠**：`sweep`（平行输运标架截面放样）, `loft`, `patch`, `union`, `difference`, `intersection`, `rectangle`, `regular`, `envelope`, `floorPlate`
   - **地形与地质剖面**：`terrain`, `plain`, `mountain`, `ridge`（山脊带）, `heightfield`（可跨进程克隆的双线性预采样高度场）, `lake`, `river`, `terrainField`（含 `column` 与 `slope` 查询）, `strataFill`（声明式地层/水深/雪线/地质基岩构建器）, `road`, `junction`
   - **确定性数学与噪声**：`clamp01`, `seedFor`, `hash2`, `hash3`, `noise2`, `noise3`, `fbm2`, `ridged2`, `warp2`, `voronoiEdge2`
   - **调色与图版运行时**：`defineFilter`, `readFilter`, `FILTER_PRESETS`, `planeLibrary`
2. **`"astra-canvas/engine"`（工作台与工具链内部管线，`src/engine.ts`）**
   - 承载编辑层合并（`composeProject`, `makeMark`, `changeTable`, `isolate`）、16³ 分块体素引擎（`SectionVolume`, `ChunkRaster`）与底层场景树装配，不向日常作品创作暴露内部状态噪音。
3. **`"astra-canvas/plates"`（2D 排版/公式/图像图版离线编译器，`src/plates/compile.ts`）**
   - 将多语种文本、LaTeX 数学公式与参考栅格图编译为紧凑索引体素图版，对应 CLI `./astra-canvas plate`。

此外，跨作品复用的高阶程序化生成库统一沉淀于 [`buildings/shared/lib/`](buildings/shared/README.md)：

- `@/shared/lib/relief.ts`：全实心大世界地质工具（`computeDeepBottom`、`solidColumnSpans`、`sampleGeologicalStrata`、Chamfer 距离场与 D8 水力侵蚀 `erodeD8`），配合 16³ 均匀分块快写，支持千万至亿级实心体素山体与多格透明水深。
- `@/shared/lib/clouds.ts` & `sparse-grid.ts`：3D 热对流体积云引擎（`formBank`）、19 阶晨曦/晴空/暮光云色阶与相机视线净空走廊（`sightlineCorridor`）。
- `@/shared/lib/joinery.ts`：闭合整数格木石作构件装配器（`Joinery`：`span`, `stairFlight`, `arcadeRow`）、色板辅助（`swatch`, `autoJavaBlock`）与镜头辅助（`lens`, `translated`）。
- `@/shared/lib/loft.ts` · `scatter.ts` · `typography.ts`：三维管线截面扫掠、6 连通针叶树冠与场地散点器、5×7 像素牌匾字模。

## 快速开始

需要 **Node.js 24+**。

```bash
npm ci

# 启动交互式创作工作台（默认打开《初春号》，支持右键+WASD/QE 或方向键自由漫游）
./astra-canvas studio

# 检索可复用共享构件并试算体素包络
./astra-canvas find 骑楼
./astra-canvas fit "@/shared/architecture/folk/harbor-arcade" --param bays=4

# 评估体素统计与零警告检查，无头渲染高清截图（支持 --tier / --samples / --sun / --exposure 等参数）
./astra-canvas evaluate "@/projects/towns/tideway"
./astra-canvas render "@/projects/towns/tideway" --camera harbor --tier accumulation --samples 16 --out out/tideway.png --force

# 编译文字或数学公式体素图版
./astra-canvas plate --math "e^{i\pi} + 1 = 0" --out out/euler-plate.ts --scene --force

# 类型检查与全量测试
npm run check
npm test
```

### 作品调色

在工作台打开「渲染设置 → 滤镜」即可调整预览，拍照和截图使用当前滤镜。「保存滤镜到作品」将滤镜写入修改层，下次打开和命令行渲染会自动使用。面板内「我的滤镜」只保存在本机。模型编辑的辅助线和标注保持原色。

在作品脚本中也可将以下值传给 `defineBuilding` 的 `filter` 字段。已导出的滤镜 JSON 对象可以用 `readFilter` 读取。修改层中保存的滤镜优先于源文件。

```ts
import { defineFilter } from "astra-canvas"

const filter = defineFilter("晨光", {
  basic: { exposure: -0.2, temperature: 15 },
  curves: { master: [[0, 0], [0.5, 0.57], [1, 1]] },
})
```

完整架构与创作手册请查阅 **[`docs/README.md`](docs/README.md)**；离线三维漫游打包与 Minecraft 存档导出辅助工具位于 `tools/visit/` 与 `tools/minecraft/`。
