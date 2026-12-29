# AstraCanvas

用 TypeScript 写一座建筑，组合成街区或城市。设计阶段只关心视觉材质与程序化填充；命令行、无头渲染与浏览器工作台共用同一份源码和体素管线；交付时再按建筑把选定范围绑定并导出为 Minecraft Java 的 `.schem` 文件。

[架构与设计思想](docs/architecture.md) · [Agent 创作指南](AGENTS.md) · [共享建筑](buildings/shared/README.md) · [几何与组合](docs/buildings.md) · [工程与工作台](docs/workspace.md) · [Java 选材与导出](docs/java.md)

## 快速上手

需要 Node.js 24+。在仓库根目录运行（也可用 `npm run canvas -- <子命令>`）：

```sh
npm ci
./astra-canvas find "中式 连体"
./astra-canvas fit "@/shared/architecture/chinese/jin-house" --param floors=2 --param width=35 --param form=3
./astra-canvas list "@/shared"
./astra-canvas list --search "旋塔"
./astra-canvas files "@/shared/architecture/modern/helix-tower"
./astra-canvas evaluate "@/shared/architecture/modern/helix-tower" --structure --param floors=21
./astra-canvas render "@/shared/architecture/modern/helix-tower" --param floors=21 --pick 0.5,0.5 --out out/tower.png
```

- [选材与试放](docs/assets.md)用 `find` 找可复用素材，`find --all` 补查作品与内部案例，`list` 列出指定目录。这些检索都只读文件。
- `fit` 可一次试放多个候选，报告实测宽高深、有效参数、限制和示例代码。加载作品会运行 TypeScript，请只打开可信源码。
- `files` 输出源文件、默认参数、材质与实例数；`evaluate --structure` 只算形体与边界，去掉后附带体素统计。
- `render` 需要 Chrome / Edge / Chromium（可用 `ASTRA_CHROME` 指定路径）。`--pick u,v` 以左上角为原点归一化到 `[0, 1)`，命中后返回源文件与实例 ID。

## 创作自己的作品

想从人类建筑中提取做法，可以先看[新天堂实验](docs/transfer.md)。[两岸书院](buildings/projects/jade-river/scene.ts)只用参数化构件生成。[西街](buildings/projects/paradise/scene.ts)展示从原图中提取可移动的建筑和原有街景。

```sh
./astra-canvas new "@/my-garden"
./astra-canvas evaluate "@/my-garden" --structure --tree
./astra-canvas render "@/my-garden" --mode model --camera all --out out/shape.png
./astra-canvas render "@/my-garden" --mode voxel --camera all --out out/blocks.png
./astra-canvas studio "@/my-garden" --web
```

每个含 `scene.ts` 的目录都是一座可独立打开的建筑。保存源码后工作台自动刷新；`edits.json` 存当前入口的非破坏性修改，`java.json` 存该建筑在所有引用处共用的方块绑定。

| 类别 | 位置 | 引用写法 |
| --- | --- | --- |
| 整件作品 | `buildings/projects/<作品>/` | `@/projects/atlas` |
| 作品私有子建筑 | 作品目录内（逐级子节点） | `./tree/scene.ts` |
| 跨作品复用部件 | `buildings/shared/<类别>/<主题>/`（[说明](buildings/shared/README.md)） | `@/shared/nature/trees/cherry-tree` |
| 原位共享部件 | 作品内的 `asset.json` 标记 `share` | `@/projects/atlas/islands/maze` |

`@/` 默认指向 [buildings/](buildings/)，外部工程可通过 `astra.json` 自定义根目录。旧路径迁移见[迁移说明](docs/workspace.md#建筑库和迁移)。

## 在大场景里定位与试验

```sh
./astra-canvas list --search "摩天轮"
./astra-canvas evaluate "@/projects/atlas" --structure --part islands/garden/wheel
./astra-canvas render "@/projects/atlas" --solo islands/garden/wheel --camera all --out out/wheel.png
./astra-canvas render "@/projects/harbor" --subtree block-2-0/lot-1-1 --param floors=21 --out out/tall.png
```

`@/projects/atlas/islands/wheel` 是**定义路径**，`islands/garden/wheel` 是城里的**实例 ID**。`--solo` 保留城内摆放、参数和笔触；`--subtree` 从定义的默认值独立试做；`evaluate --cell 8,1,0` 可反查单个体素的材质与来源。

## 绑定方块与导出

```sh
./astra-canvas pack "@/projects/plan" --out out/river
./astra-canvas blocks 铁栏杆
./astra-canvas bindings "@/projects/atlas" --solo islands/retreat/beacon --missing
./astra-canvas export "@/projects/atlas" --solo islands/retreat/beacon --out out/beacon.schem
```

模型和体素创作无需游戏资源。查询方块、Java 预览及 Sponge v3 `.schem` 导出需要[本地 R3 资源包](docs/java.md#资源和精度)。未绑定的格子导出为空气。

## 参考作品

| 作品 | 重点参考 |
| --- | --- |
| [潮生埠](buildings/projects/tideway/scene.ts) | [从种子生成楼群](docs/city.md)，按凸体切楼层，布置店招、室内和楼间连廊 |
| [云津阙](buildings/projects/jinzhou/scene.ts) | [从新天堂的屋面关系生成中式楼群](docs/jinzhou.md)，折殿、双层廊桥、三券城门与前店后宅 |
| [听云阁](buildings/projects/tingyun/scene.ts) | [手定平面与建筑细部](docs/atelier.md)，合坡瓦顶、幡阶、鹰喙门和折坡谷仓的复用方法 |
| [昼星馆](buildings/projects/asterion/scene.ts) | [拾构 · 建筑图录](docs/folio.md)，从 11 张地图取样的 12 件可调构件，含水台接廊和星仪入厅的组合示例 |
| [灯市渡](buildings/projects/lantern-quay/scene.ts)与[暮星门](buildings/projects/vesper/scene.ts) | [拾构 · 卷二](docs/collection.md)，36 件建筑、构件、陈设与地标，含曲桥接岸、天使换翼与游龙造型。[按地图查找](docs/collection-sources.md) |
| [河畔新区](buildings/projects/plan/scene.ts) | [框选地块](docs/workspace.md#先画一块地)并从菜单放置共享建筑 |
| [松湾立交](buildings/projects/crossing/README.md) | [画道路和地形](docs/landscape.md)，从路口拉出匝道，在山地开挖河湖 |
| [山麓花园](buildings/projects/garden/README.md) | 树根随地形起伏，控制树冠与花色 |
| [镜池莲灯](docs/forms.md) | 放样塔身、弯曲莲瓣与布尔差集拱门 |
| [曦轮庭](buildings/projects/solstice/README.md) | 拖动控制点实时改变日冕半径 |
| [云上丹阙](buildings/projects/fractal/README.md) | 有限递归生成浮岛 |
| [镜潮湾](buildings/projects/harbor/README.md) | 同一套楼型排布 12 个街区 |
| [星海图志](buildings/projects/atlas/README.md) | 1280 × 1160 格海湾、分区地形与 [OBJ 信标](docs/obj.md) |

## 开发与校验

公开 API 集中在 [src/index.ts](src/index.ts)，模块职责详见[架构说明](docs/architecture.md#代码目录职责)。

- 核心引擎（浏览器与 Node 同构）：[geometry](src/geometry/)、[scene](src/scene/)、[voxel](src/voxel/)（[采样规则](docs/studio-sampling.md)、[分块缓存](docs/chunks.md)）
- 方块与导出：[java](src/java/)（资源、目录、绑定、网格化与 `.schem` 编码）
- 工程与交互：[workspace](src/workspace/)、[cli](src/cli/)、[server](src/server/)、[studio](src/studio/)

```sh
npm run check
npm test
npm run test:studio
```
