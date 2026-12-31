# AstraCanvas

用 TypeScript 写一座建筑，组合成街区或城市。设计阶段只关心视觉材质与程序化填充；命令行、无头渲染与浏览器工作台共用同一份源码和体素管线；交付时再按建筑把选定范围绑定并导出为 Minecraft Java 的 `.schem` 文件。

[架构与设计思想](docs/architecture.md) · [Agent 创作指南](AGENTS.md) · [共享建筑](buildings/shared/README.md) · [几何与组合](docs/buildings.md) · [工程与工作台](docs/workspace.md) · [Java 选材与导出](docs/java.md)

## 大型世界作品

### [初春号 · 电站开花的那一天](buildings/projects/worlds/first-spring/README.md)（`@/projects/worlds/first-spring`）

融雪高山谷、仿星器电站、算力梯田、候鸟冰河与 30 个嵌套子场景（默认启动作品）。

![初春号 · 电站开花的那一天](docs/images/first-spring.jpg)

### [星海图志](buildings/projects/worlds/atlas/README.md)（`@/projects/worlds/atlas`）

1280 × 1160 格海湾都市、分区地形、跨海悬索桥、群岛游园与程序化高层街区。

![星海图志](docs/images/atlas.jpg)

### [ASTRA · 万物可解](buildings/projects/worlds/axiom/README.md)（`@/projects/worlds/axiom`）

高精雕塑肖像、数学图版、全同轴爆炸视图 V8 引擎与可进入的曲轴箱地下展馆。

![ASTRA · 万物可解](docs/images/axiom.jpg)

### [同一捧水 · 给想象的第 25 个小时](buildings/projects/worlds/confluence/README.md)（`@/projects/worlds/confluence`）

1120 × 864 格的海湾里，人手与机械手共托一湖水。七道瀑布落在麦田与候鸟书城之间，数字太阳里藏着整座海湾的缩影。

![同一捧水](docs/images/confluence.jpg)

### [花火云津 · 2027 丁未灯会](buildings/projects/worlds/year-of-the-ram/README.md)（`@/projects/worlds/year-of-the-ram`）

501 × 501 格的新春水上灯会主城：金羊开泰天幕、烟花秀、年货市集、猜灯谜、花船与可复现 Java 26.3 可玩存档。

![花火云津 · 2027 丁未灯会](docs/images/year-of-the-ram.jpg)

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

想从人类建筑中提取做法，可以先看[新天堂实验](docs/transfer.md)。[听云渡](buildings/projects/showcase/waterfront-atelier/scene.ts)展示合坡瓦顶与水岸参数化构件的组合，[云津阙](buildings/projects/towns/jinzhou/scene.ts)展示从屋面关系生成成片中式建筑与街景。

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
| 整件作品 | `buildings/projects/<作品>/` | `@/projects/worlds/atlas` |
| 作品私有子建筑 | 作品目录内（逐级子节点） | `./tree/scene.ts` |
| 跨作品复用部件 | `buildings/shared/<类别>/<主题>/`（[说明](buildings/shared/README.md)） | `@/shared/nature/trees/cherry-tree` |
| 原位共享部件 | 作品内的 `asset.json` 标记 `share` | `@/projects/worlds/atlas/islands/maze` |

`@/` 默认指向 [buildings/](buildings/)，外部工程可通过 `astra.json` 自定义根目录。旧路径迁移见[迁移说明](docs/workspace.md#建筑库和迁移)。

## 在大场景里定位与试验

```sh
./astra-canvas list --search "摩天轮"
./astra-canvas evaluate "@/projects/worlds/atlas" --structure --part islands/garden/wheel
./astra-canvas render "@/projects/worlds/atlas" --solo islands/garden/wheel --camera all --out out/wheel.png
./astra-canvas render "@/projects/towns/tideway" --subtree north/lot-1-1 --param floors=21 --out out/tall.png
```

`@/projects/worlds/atlas/islands/wheel` 是**定义路径**，`islands/garden/wheel` 是城里的**实例 ID**。`--solo` 保留城内摆放、参数和笔触；`--subtree` 从定义的默认值独立试做；`evaluate --cell 8,1,0` 可反查单个体素的材质与来源。

## 绑定方块与导出

```sh
./astra-canvas pack "@/projects/showcase/landscape-town" --out out/river
./astra-canvas blocks 铁栏杆
./astra-canvas bindings "@/projects/worlds/atlas" --solo islands/retreat/beacon --missing
./astra-canvas export "@/projects/worlds/atlas" --solo islands/retreat/beacon --out out/beacon.schem
```

模型和体素创作无需游戏资源。查询方块、Java 预览及 Sponge v3 `.schem` 导出需要[本地 R3 资源包](docs/java.md#资源和精度)。未绑定的格子导出为空气。

## 参考作品

### 大型世界（`projects/worlds/`）

| 作品 | 重点参考 |
| --- | --- |
| [初春号](buildings/projects/worlds/first-spring/README.md) | 默认启动作品：融雪高山谷、仿星器电站、算力梯田、留灯崖屋与 30 个嵌套子场景 |
| [星海图志](buildings/projects/worlds/atlas/README.md) | 1280 × 1160 格海湾、分区地形、群岛游园与 [OBJ 信标](docs/obj.md) |
| [ASTRA · 万物可解](buildings/projects/worlds/axiom/README.md) | 雕塑肖像、爆炸视图 V8 引擎与曲轴箱内展馆 |
| [同一捧水](buildings/projects/worlds/confluence/README.md) | 人手与机械手共托一湖水、七道瀑布、数字太阳、候鸟书城与九封信 |
| [花火云津](buildings/projects/worlds/year-of-the-ram/README.md) | 501 × 501 丁未灯会主城、金羊开泰烟花秀与可复现 Java 26.3 互动存档 |

### 城镇与建筑群（`projects/towns/`）

| 作品 | 重点参考 |
| --- | --- |
| [云津阙](buildings/projects/towns/jinzhou/scene.ts) | [从新天堂的屋面关系生成中式楼群](docs/jinzhou.md)，折殿、双层廊桥、三券城门与前店后宅 |
| [潮生埠](buildings/projects/towns/tideway/scene.ts) | [从种子生成楼群](docs/city.md)，按凸体切楼层，布置店招、室内和楼间连廊 |
| [曦轮庭](buildings/projects/towns/solstice/README.md) | 拖动控制点实时改变日冕半径的精致镜池庭院 |

### 特性示例（`projects/showcase/`）

| 作品 | 重点参考 |
| --- | --- |
| [松湾镇 · 山水路网与河谷小镇](buildings/projects/showcase/landscape-town/scene.ts) | [道路与地形](docs/landscape.md)、高架立交、双索吊椅、贴地林带与[框选街区](docs/workspace.md#先画一块地) |
| [听云渡 · 东方水岸与合坡画卷](buildings/projects/showcase/waterfront-atelier/scene.ts) | [合坡瓦顶](docs/atelier.md)、迎风幡阶、三桥跨渠、提栅闸楼与灯市吊脚水岸 |
| [暮星观象殿 · 几何塑形与奇幻展廊](buildings/projects/showcase/celestial-hall/scene.ts) | [放样、曲面与布尔](docs/forms.md)、日夜双版八角圣殿、天文圆厅与[拾构图录](docs/collection.md)奇幻地标 |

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
