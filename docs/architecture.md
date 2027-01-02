# AstraCanvas 架构与设计思想

AstraCanvas 的核心不是“另一个 3D 建模器”或“另一套 Minecraft 脚本”，而是把 **TypeScript 代码、连续几何、程序化体素填充、非破坏性编辑层和 Java 方块绑定** 串成一条单向、可增量更新的管线。

---

## 五条设计原则

1. **建筑即纯函数**：每个 `scene.ts` 默认导出一个 `defineBuilding`，在自己的局部原点建模，声明自己的 `params`、`palette` 和 `fills`。同一份定义既能独立运行，也能作为子建筑放进更大的街区或城市。
2. **视觉意图与游戏方块解耦**：设计阶段只写抽象材质（如 `rail`、`glass`、`blossom`）和填充规则；具体的 Minecraft Java 方块 ID 留到交付前再通过 `java.json` 映射。
3. **非破坏性叠加**：代码定义默认值，`edits.json` 只记录参数覆盖、隐藏状态、相机与手修笔触。保存编辑从不改写源码，切换楼型时旧参数和附着笔触按定义链暂存隔离。
4. **16³ 调色板分块与游程快写**：体素采样沿线段/三角形做逐层扫描线裁剪，按 16³ 调色板分块（`SectionTile`，XZY 连续立柱格序）与游程流合成缓存；整块实心基岩走 O(1) 均匀分块零数组分配快路径，既拒绝整场景稠密三维大数组，也摒弃高开销的 JS 稀疏哈希表。
5. **CLI、工作台、无头渲染同构**：浏览器工作台、`evaluate`、`render`、`export` 共用同一套场景装配器（`src/scene/`）、光栅化器（`src/voxel/`）和分块合成器（`src/voxel/chunks.ts`）。

---

## 全链路数据流

```mermaid
flowchart LR
  SRC["作品源码 (scene.ts + OBJ/MTL)"] --> LOAD["bundle & loadDocument<br/>(src/workspace)"]
  EDITS["编辑层 (edits.json)"] --> ASSEMBLE["Assembler / composeProject<br/>(src/scene)"]
  LOAD --> ASSEMBLE
  ASSEMBLE -->|"Project + 实例树 + 笔触解析"| RASTER["visitRaster / sampleLeaf<br/>(扫描线裁剪 + columnSpans 立柱快写)"]
  ASSEMBLE -->|"连续几何"| MODEL["buildModel<br/>(Three.js 连续几何草模)"]
  RASTER -->|"每叶游程写入/擦除流"| CHUNK["ChunkRaster & SectionVolume<br/>(16³ XZY 调色板分块与双层缓存)"]
  CHUNK -->|"SectionTile[] 增量块"| VOXEL["WebGPU 射线渲染视口<br/>(体素 / 基础 / 光影 / 渐进累积 + 3D DDA 拾取)"]
  CHUNK -->|"SectionTile[] 增量块"| JAVA["Java 方块投影与邻接连接<br/>(叠加 java.json → 同套 WebGPU 视口)"]
  JAVA -->|"Sponge v3 NBT"| SCHEM["exportSchematic<br/>(基于 SectionTile 直出 .schem)"]
```

---

## 五个最巧妙的机制

### 1. 词法作用域的材质与填充（`src/scene/assets.ts`）

两栋不同的楼可以都定义自己的 `glass` 和 `facade`，不会互相覆盖。展开时 `Assets.scope(def)` 会给每个定义分配 `namespace::key` 的唯一 ID，同时把 `fill.apply()` 的返回值也绑定在声明它的那个文件的词表内。因此：

- 单独打开子建筑、在父工程中重排实例、或父层定义同名材质，都不会改变子建筑的颜色与填充结果。
- 复用材质只需显式 `import` 共享色样模块（例如 [harbor-style.ts](../buildings/shared/lib/harbor-style.ts)）。
- 通过 `esbuild` 虚拟插件（`src/workspace/bundle.ts`）在打包期记录 `definition -> 源文件路径` 的 `Map`，与显示名、压缩和实例数彻底无关。

### 2. 稳定的地址与可复现随机性（`src/scene/building.ts`、`assembly.ts`）

- 每个文件内的局部 ID 必须唯一且不含 `/`；展开后形成确定性实例路径（如 `block-2-0/lot-1-1/wall`），根节点为 `$root`。
- `random(key)` 基于 Murmur3 混合的 `seedFor(seed, key)` 按键取值，**不依赖调用顺序**——增删旁边一栋楼不会扰动其余建筑的随机序列。
- `lots()` 在摆放前先对候选建筑调用 `measure()`（走与正式展开相同的参数、种子与变换），按旋转后支撑函数精确求世界轴边界，避免多层旋转反复包 AABB 造成边界虚胖。

### 3. 非破坏性编辑层与变形跟随笔触（`src/scene/document.ts`）

编辑层（`Layer`）与源码完全分离：

- **`changes`**：按实例路径存储普通覆盖。
- **`variants`**：按“嵌套建筑定义链”隔离编辑分支。同一地块切换楼型时，旧楼型的参数与附着笔触被安全暂存，切回后自动恢复。
- **`marks`**：手修笔触在落笔时逆变换到叶节点局部空间；对于折线和面，还额外绑定最近线段或三角面的**顶点索引与重心坐标权重**。拖动控制点、改参数或旋转整栋楼后，笔触会跟着变形重放；若顶点数改变，则优雅回退到局部包围盒并给出警告。
- **`isolate()`**：按 `S` 或 `--solo` 只显示某个实例时，保留它的祖先变换、继承填充与附着笔触，但不改动源文件或持久化可见性。

### 4. 无稠密网格的扫描线光栅化（`src/voxel/primitives.ts`、`raster.ts`）

传统体素引擎常为整场景或整物体包围盒分配稠密三维数组，斜线和稀疏大城会瞬间爆内存。AstraCanvas 的做法是：

- 在 `y -> z -> x` 三个维度逐层裁剪线段与三角形（`clip` + `sweep`），只遍历真正可能相交的单元格。
- 同一条折线或同一张网格面在一格内只调用一次 `fill.apply()`，并用 `distance`、`along`、`uvw` 提供连续几何信息。
- `sampling: "touch"` 对旋转体、圆环、胶囊体和三棱柱使用八叉树区间细分（最细至 1/16 格），细杆不易断裂；`"center"` 与覆盖率阈值（`0..1`）按需权衡精度与成本。
- 大型实心地形支持 `Fill.columnSpans` 垂直立柱快写，沿连续 XZY 格序直写整段基岩，命中 16³ 均匀分块零数组分配快路径。
- 全场景和单叶节点都有硬性预算（`MAX_CELLS = 500,000,000`、`MAX_TESTS = 400,000,000`、`MAX_LEAF_TESTS = 40,000,000`），超限在首次大量分配前报错。

### 5. 双层增量缓存与 WebGPU 射线视口（`src/voxel/section.ts`、`chunks.ts`、`src/studio/viewport/`）

同一标签页的预览 Worker 可跨脚本版本复用。打包器为每个静态建筑记录依赖版本，采样器再核对每个叶子的有效输入和私有材质作用域。详情见[保存脚本后会重算什么](chunks.md#保存脚本后会重算什么)。

- **第一层（叶子游程流缓存）**：每个可见叶节点在相交的 16³ 分块中保留 `[startOffset, length, material]` 游程压缩流（`Fragment`，区分“跳过”“写入”“擦除”），均匀整块与立柱自动折叠为单条游程。未变的叶子直接复用旧流；局部改动的一条长路也按分块逐流比对（`Fragment.equals`）。
- **第二层（16³ 调色板分块与 WebGPU 视口）**：仅当某块内的层栈引用或局部绘制顺序变化时，才用复用的暂存缓冲重新合成并打包为紧凑调色板 `SectionTile`（`matPalette` + `Uint8Array`/`Uint16Array` 下标；均匀实心块不分配体素数组）。变动分块增量同步至 WebGPU 射线渲染视口，直接支持透视与正交相机、`avoidPanels` 偏心投影、`体素 / 基础 / 光影` 多档着色与静止渐进全局光照累积，并通过同步 3D DDA 空块快跳完成精确拾取，无需在 CPU 端生成海量三角网格。
- **Java 视图复用同一条管线**：`JavaView` 仅在 `VoxelPreview` 上挂载一层 `Projection`，按原绘制顺序先合成 `SectionTile` 再将最终格及四向栅栏/玻璃板/墙邻接状态映射到 Java 方块模型，送入同一套 WebGPU 射线视口渲染，避免未绑定处“漏出”被覆盖的旧材质。

---

## 代码目录职责

| 目录 | 运行环境 | 职责 |
| --- | --- | --- |
| `src/geometry/` | 浏览器 & Node | 基础数学与变换（`math.ts`）、包围盒与支撑函数（`bounds.ts`）、曲线/三角化（`curves.ts`）、放样与 Bézier 曲面（`forms.ts`）、CSG（`csg.ts`）、OBJ/MTL 导入（`obj.ts`） |
| `src/scene/` | 浏览器 & Node | 公开建模接口（`building.ts`）、作用域资产（`assets.ts`）、装配展开器（`assembly.ts`）、编辑层与笔触绑定（`document.ts`）、地块排布（`lots.ts`）、内置色样/填充（`builtins.ts`）、作品调色滤镜（`filter.ts`）、类型（`types.ts`） |
| `src/voxel/` | 浏览器 & Node | 16³ XZY 调色板分块卷（`section.ts`）、几何图元碰撞与距离（`primitives.ts`）、扫描线与立柱快写光栅化（`raster.ts`）、16³ 游程分块合成与增量缓存（`chunks.ts`） |
| `src/java/` | 核心浏览器安全；文件/导出仅 Node | Java 方块表与浏览器材质包解析（`resources.ts`, `models.ts`）、色彩与属性工具（`color.ts`）、中文词典与目录检索（`labels.ts`, `catalog.ts`）、基于 `SectionTile` 的绑定与四向连接投影（`bindings.ts`, `files.ts`）、Sponge v3 导出（`schematic.ts`, `sponge.ts`） |
| `src/workspace/` | `sources.ts` 通用；其余仅 Node | 路径与库配置（`paths.ts`）、文件系统原语（`fs.ts`）、esbuild 虚拟打包（`bundle.ts`）、文档加载与快照（`load.ts`）、目录扫描（`catalog.ts`）、打包与模型导入（`package.ts`） |
| `src/server/` | Node | 静态资源构建（`client.ts`）、多标签页本地 HTTP 服务与导出线程（`server.ts`, `export-worker.ts`）、Playwright 无头出图（`render.ts`） |
| `src/cli/` | Node | 子命令分发（`main.ts`）、求值报告（`evaluate.ts`）、方块检索与绑定（`java.ts`）、输出写入（`output.ts`）、`new` 模板（`starter/`） |
| `src/studio/` | 浏览器 | DOM 工具（`dom.ts`）、图标（`symbols.ts`）、同步客户端（`sync.ts`）、主应用 `StudioApp`（`main.ts`）、WebGPU 射线渲染视口/Three.js 草模与自由飞行相机（`viewport/`）、面板与右上角渲染控制面板（`panels/`, `panels/render-controls.ts`）、Java 绑定与导出 UI（`java/`） |

> 浏览器安全边界：`src/geometry/`、`src/scene/`、`src/voxel/`、`src/workspace/sources.ts`、`src/java/{models,color,labels,catalog,bindings,mesher}.ts`（其中 `mesher.ts` 仅用于方块选择器缩略图预览）和 `src/studio/` 均不依赖 `node:*` 模块，由 esbuild 直接打包进浏览器工作台与 Web Worker。
