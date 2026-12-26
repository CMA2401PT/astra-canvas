# 在 AstraCanvas 中协作创作

先用 `list --search` 找作品或部件，再用 `files` 看它依赖的源码、几何文件、默认参数和实例数。`list` 不运行作品，加载时只选择可信代码。作品放在 `buildings/<作品>/`，私有部件留在作品内，复用之前先查[共享建筑](buildings/shared/README.md)。

```sh
./astra-canvas list --search "摩天轮"
./astra-canvas list "@/shared"
./astra-canvas files "@/shared/helix-tower"
```

`@/` 默认指向 `buildings/`。每座建筑由 `scene.ts` 定义，`edits.json` 记录以它为入口时的修改。独立打开其他 `name.ts` 时对应 `name.edits.json`。保留已有笔触、稳定的实例 ID 和命名空间。详见[工程管理](docs/workspace.md)。

## 快速观察

在仓库根目录运行。第一次用 `./astra-canvas new "@/art"` 创建作品，编辑 `buildings/art/scene.ts`。需要人一起观察时用 `./astra-canvas studio "@/art" --web`。本地预览和导出统一放入 `out/`。

```sh
./astra-canvas evaluate "@/art" --structure --tree
./astra-canvas render "@/art" --camera all --width 1440 --height 1000 --out out/views.png
./astra-canvas render "@/art" --mode model --camera all --width 1440 --height 1000 --out out/shapes.png
```

实际打开 PNG 看轮廓、遮挡、尺度和细节。沿用相同的相机、宽高与模式，增加 `--pick 0.5,0.5` 并换输出文件名，即可从图上定位。左上角为原点，坐标归一化到 [0,1)。命中部件时，`pick.file` 指向源文件，`pick.instance` 指向所属建筑实例。用返回的完整 ID 或体素坐标继续查。

```sh
./astra-canvas render "@/atlas" --solo islands/retreat/beacon --camera all --out out/beacon.png
./astra-canvas evaluate "@/harbor" --part block-2-0/lot-1-1 --structure
./astra-canvas render "@/harbor" --subtree block-2-0/lot-1-1 --param floors=21 --seed 9 --out out/tower.png
./astra-canvas evaluate "@/garden" --cell 8,1,0
```

## 选 Java 方块时

按需使用[独立的 Java 预览](docs/java.md)。设计阶段继续写视觉材质和填充函数。新建筑不需要任何绑定。需要落实到具体方块时，先运行 `./astra-canvas bindings "@/art" --missing`，按返回的 `file` 和 `key` 定位。用 `./astra-canvas blocks 铁栏杆` 或 `./astra-canvas blocks --shape slab --color '#e7e2d5'` 查方块与属性。用 `./astra-canvas bindings "@/art" --file ./tree/scene.ts --bind wood=cherry_log` 写入子建筑的 `java.json`，然后用 `render "@/art" --mode java` 与原体素视图同机位对照。修改共享建筑会影响所有引用者，独立试改可先用 `pack` 复制。已有选择要保留，未绑定的格子在 Java 视图中留空。

导出时用 `./astra-canvas export "@/art" --out out/art.schem`，可加 `--solo 实例路径`。先检查 `bindings --missing`，导出后核对 `blocks`、`unbound`、`size` 和警告。面向 Java 26.3 的 [Sponge v3 文件](docs/java.md#导出-java-建筑)会保留连接状态。全部未绑定时导出会失败。

## 创作时

1. 用 [defineBuilding](docs/buildings.md) 做可独立运行的建筑目录。把特有的几何、生成、填充和资源放在目录内。用 `./child/scene.ts` 引用子目录，用 `@/shared/cherry-tree` 引用库建筑。在局部原点附近设计，给出默认参数，按意图命名。用 `place` 组合，先用相同参数和种子 `measure` 取得边界。成片布置参考 [街区](buildings/plan/block/scene.ts)，递归参考 [云上丹阙](buildings/fractal/scene.ts)。
2. 局部 `palette` 和 `fills` 由使用它们的文件声明。多文件共享色样可显式导入。用 [填充](docs/studio-sampling.md) 决定方块、间隙和纹理，用 [曲面和布尔](docs/forms.md) 做需要在模型视图里看见的形状。作品只需关注视觉素材。
3. 用稳定的门牌或部件 ID 推导 `seedFor`，避免依赖数组消费顺序、系统时间和 `Math.random()`。改密度、种子或参数后复测边界。父级布局、单建筑和单格细节分别检查。
4. 看 `evaluate --part ID` 的 `changes`。修改 TS 默认值影响所有使用者，实例覆盖只影响该位置。不要整份替换用户编辑文件。`--solo` 保留当前场景中的实例版本。`--subtree` 从定义的默认参数独立运行。独立试验可用 `--param`、`--subtree` 或 `--defaults`，它们不会修改作品。
5. 修改后按同机位复拍，检查警告、笔触定位及交接。体量大时分成独立文件和较小的叶子，便于 [局部更新](docs/chunks.md)。修改引擎后运行 `npm run check`、`npm test` 及 `npm run test:studio`。
