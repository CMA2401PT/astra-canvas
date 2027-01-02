# AstraCanvas 创作与工程协作约定

本文件面向人类创作者与代码智能体，定义仓库的模块边界、统一 CLI 工作流与品质红线。

## 1. 仓库分层与依赖方向

- **`src/geometry/`**：纯几何、数学、连续噪声（`noise.ts`）、曲线曲面扫掠（`forms.ts`：`sweep`, `loft`, `patch`）与地形场（`terrain.ts`：`terrain`, `ridge`, `heightfield`）。**严禁**反向依赖 `src/scene/`、`src/voxel/`、`src/workspace/` 或 `src/studio/`。
- **`src/plates/`**：2D 字体排版、数学公式与图像到 RLE 体素图版的编解码器（公开入口 `"astra-canvas/plates"` 及运行时 `planeLibrary`）。
- **`src/scene/` → `src/voxel/` → `src/java/` → `src/workspace/` → `src/cli/` & `src/studio/`**：单向递进管线。创作者作品统一从 **`"astra-canvas"`** 导入，引擎与测试工具链从 **`"astra-canvas/engine"`** 导入内部管线能力。
- **`buildings/shared/`**：跨作品共享的程序化库（`buildings/shared/lib/*`）与可放置三维资产（`architecture/`, `parts/`, `landmarks/`, `nature/`, `props/`）。共享资产目录内**不得**提交 `edits.json`。
- **`buildings/projects/`**：独立作品目录（`worlds/`, `towns/`, `showcase/`）。禁止跨世界使用 `../../其他世界/` 的脆弱相对路径耦合通用工具——通用几何、地形、体积云和木作统一提炼至 `@/shared/lib/*`，离线漫游与存档导出脚本统一归入顶层 `tools/visit/` 与 `tools/minecraft/`。

## 2. 创作工作流与黄金品质标准

1. **先检索后拼装**：创建建筑或街景前，优先运行 `./astra-canvas find <关键词>` 检索 `buildings/shared/`，并用 `./astra-canvas fit <路径> --size 宽,高,深` 验证体素包络与 `check: []` 连通性。
2. **杜绝“1 格薄皮地形”与“纸片水面”**：
   - 中小型场景与城镇优先采用 `terrain(..., { base: -10, fill })` + `strataFill({ plinth, strata, water, ... })`，直接获得带褶皱沉积岩层与多格半透明水深的厚实地形。
   - 超大型网格世界（`>500×500`）统一采用 `@/shared/lib/relief.ts` 的 `computeDeepBottom`、`solidColumnSpans` 与 `sampleGeologicalStrata`：表层与外沿按 `crustDepth` 与 `borderWidth: 2` 逐格绘制自然褶皱地层，其下直至 `BASE_Y` 由 `solidColumnSpans` 的实心基岩段（`[baseY, crustBottomY - 1, coreMaterial]`）直接走均匀分块快写 100% 填满，零内部空腔、零薄壳透底。
3. **三维大气与体积云**：需要云海或远景积云时，复用 `@/shared/lib/clouds.ts`（`formBank`, `sightlineCorridor`）或直接放置 `@/shared/nature/sky/cloud-bank`，避免扁平单薄的纯椭球云片，并确保主相机视线走廊通畅。
4. **零警告与 Java 绑定完备**：
   - 任何新构件或场景修改后必须通过 `npm run check` 与 `./astra-canvas evaluate <作品路径>`，确保 `"warnings": []`（消除未命中格子的悬空细杆或无效几何边界）。
   - 新增自定义材质应使用 `swatch(..., { java: ... })`、`autoJavaBlock` 或同步更新同级 `java.json`，确保 `.schem` 导出零未绑定方块。
5. **视觉验收**：用 `./astra-canvas render <作品路径> --camera <ID> --out out/view.png --force` 渲染真实体素画面并逐帧检查天际线、水岸衔接、切边底座与构图留白。

详细专题文档见 [`docs/README.md`](docs/README.md)。
