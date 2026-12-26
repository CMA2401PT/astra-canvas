# AstraCanvas

用 TypeScript 写一座建筑，组合成街区或城市。Agent 可以从命令行查源码、试参数、渲染和拾取方块，再把选定范围导出为 Minecraft Java 建筑。浏览器工作台与命令行读取同一份作品。

[Agent 创作指南](AGENTS.md) · [共享建筑](buildings/shared/README.md) · [几何与组合](docs/buildings.md) · [工程与工作台](docs/workspace.md) · [Java 选材与导出](docs/java.md)

## 从一座旋塔开始

使用 Node.js 24 或更高版本，在仓库根目录运行。Windows PowerShell 和 Linux 都可使用下面的命令。也可用 `npm run canvas -- list` 调用同一个入口。

```sh
npm ci
./astra-canvas list "@/shared"
./astra-canvas list --search "旋塔"
./astra-canvas files "@/shared/helix-tower"
./astra-canvas evaluate "@/shared/helix-tower" --structure --param floors=21
./astra-canvas render "@/shared/helix-tower" --param floors=21 --pick 0.5,0.5 --out out/tower.png
```

- `list` 按路径列出建筑，加 `--search` 可查名称或路径。检索仅读取源码中的名称。加载作品会运行 TypeScript，请只打开可信源码。
- `files` 给出源文件、参数默认值、材质和实例数。`evaluate --structure` 只算形体与边界，去掉 `--structure` 可查看体素统计。`--param` 和 `--seed` 只影响这一次运行。
- `render` 需要 Chrome、Edge 或 Chromium，可通过 `ASTRA_CHROME` 指定可执行文件。`--pick` 按左上角为原点的比例坐标拾取，`0.5,0.5` 是画面中心。命中建筑时，结果会给出源码路径和实例 ID。输出目录自动创建，覆盖文件需加 `--force`。

## 写自己的作品

```sh
./astra-canvas new "@/my-garden"
./astra-canvas evaluate "@/my-garden" --structure --tree
./astra-canvas render "@/my-garden" --mode model --camera all --out out/shape.png
./astra-canvas render "@/my-garden" --mode voxel --camera all --out out/blocks.png
./astra-canvas studio "@/my-garden" --web
```

打开 `buildings/my-garden/scene.ts` 改形状或摆放。每个有 `scene.ts` 的目录都是一座能独立打开的建筑。保存源码后，工作台自动刷新。`edits.json` 存放当前入口的手工修改，`java.json` 存放这座建筑在各处共用的方块绑定。

| 要找的东西 | 放在哪里 | 写法 |
| --- | --- | --- |
| 整件作品 | `buildings/<作品>/` | `@/atlas` |
| 这件作品自己的子建筑 | 作品目录内 | `./tree/scene.ts` |
| 跨作品复用的树、楼和街区 | [buildings/shared/](buildings/shared/README.md) 下直接按名称放 | `@/shared/cherry-tree` |

`@/` 默认指向 [buildings/](buildings/)。已有外部工程可以继续用 `astra.json` 指定自己的根目录。旧版路径见[迁移说明](docs/workspace.md#建筑库和迁移)。

## 在城市里改一处

```sh
./astra-canvas list --search "摩天轮"
./astra-canvas evaluate "@/atlas" --structure --part islands/garden/wheel
./astra-canvas render "@/atlas" --solo islands/garden/wheel --camera all --out out/wheel.png
./astra-canvas render "@/harbor" --subtree block-2-0/lot-1-1 --param floors=21 --out out/tall.png
```

`@/atlas/islands/wheel` 指向摩天轮的**定义**。`islands/garden/wheel` 是它在城里的**实例 ID**。用 `--tree` 查 ID，`--part` 看实例的来源、参数和编辑，`--solo` 保留城里的摆放与修改，`--subtree` 用定义的默认值独立试做。要改一格，先用 `evaluate --cell 8,1,0` 查询材质和来源。

## 选方块与交付

```sh
./astra-canvas pack "@/plan" --out out/river
./astra-canvas blocks 铁栏杆
./astra-canvas bindings "@/atlas" --solo islands/retreat/beacon --missing
./astra-canvas export "@/atlas" --solo islands/retreat/beacon --out out/beacon.schem
```

`pack` 复制源码和依赖，适合独立试改。模型和体素创作无需游戏资源。查询方块、预览 Java 效果和导出 Sponge v3 的 `.schem` 文件需要[本地 R3 资源包](docs/java.md#资源和精度)。未绑定的格子导出为空气。

## 按任务找作品

| 作品 | 值得参考的做法 |
| --- | --- |
| [河畔新区](buildings/plan/scene.ts) | [在地面画出街区和树林](docs/workspace.md#先画一块地)，用菜单放置共享建筑 |
| [山麓花园](buildings/garden/README.md) | 树根随丘陵变化，控制树冠与花色 |
| [镜池莲灯](docs/forms.md) | 放样塔身、弯曲莲瓣、用布尔差集切拱门 |
| [曦轮庭](buildings/solstice/README.md) | 拖动控制点，改变日冕半径 |
| [云上丹阙](buildings/fractal/README.md) | 递归生成浮岛，调整间距和高差 |
| [镜潮湾](buildings/harbor/README.md) | 同一套楼型组成 12 个街区，按地块选楼 |
| [星海图志](buildings/atlas/README.md) | 1280 × 1160 格海湾、分区地形和 [OBJ 信标](docs/obj.md) |

## 修改工具本身

作品使用 `import { defineBuilding } from "astra-canvas"`，公开接口集中在 [src/index.ts](src/index.ts)。

- [geometry](src/geometry/) 处理形状和网格，[scene](src/scene/) 组合建筑及编辑层，[voxel](src/voxel/) 把形体[采样](docs/studio-sampling.md)为方块，[java](src/java/) 负责绑定与导出。
- [workspace](src/workspace/) 负责发现、加载和打包作品。[cli](src/cli/) 是命令行，[server](src/server/) 提供本地服务和无头出图，[studio](src/studio/) 只放浏览器工作台。

```sh
npm run check
npm test
npm run test:studio
```

[分块与性能测量](docs/chunks.md)记录了体素缓存的适用范围和测试方法。
