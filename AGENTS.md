# 在 AstraCanvas 中协作创作

做新作品时，先把构图拆成建筑群、单体、构件和陈设。用只读的 `find` 查可用素材，`find --all` 补查作品内案例。按实际尺寸、锚点和参数用 `fit` 比较少数可信候选。看 `unmet` 和 `check` 决定哪些能直接放置，哪些要改，再为缺的部分写新设计。没有搜到整件时换用部件名。见[选材方法与示例](docs/assets.md)。

`find` 与 `list` 不运行作品。`fit`、`files`、打开和放置会执行 TypeScript，请只使用可信源码。通用部件可放在[共享建筑](buildings/shared/README.md)，作品内成熟素材可以用同目录的 `asset.json` 标记共享，保留原路径。

```sh
./astra-canvas find "游乐园 座舱"
./astra-canvas fit "@/projects/worlds/atlas/islands/wheel" "@/shared/landmarks/monument/star-wheel" --size 46,50,12 --param radius=20 --param cabins=20
./astra-canvas find "林线" --all
./astra-canvas list "@/shared"
./astra-canvas files "@/shared/architecture/modern/helix-tower"
```

`@/` 默认指向 `buildings/`。每座建筑由 `scene.ts` 定义，`edits.json`（或 `<name>.edits.json`）保存以它为入口时的覆盖层。保留既有笔触、稳定实例 ID 与命名空间。详见[架构说明](docs/architecture.md)与[工程管理](docs/workspace.md)。

## 观察与定位

新建作品用 `./astra-canvas new "@/projects/art"`，人机协同查看用 `./astra-canvas studio "@/projects/art" --web`，临时输出统一放到 `out/`。

```sh
./astra-canvas evaluate "@/projects/art" --structure --tree
./astra-canvas render "@/projects/art" --camera all --width 1440 --height 1000 --out out/views.png
./astra-canvas render "@/projects/art" --mode model --camera all --width 1440 --height 1000 --out out/shapes.png
```

打开生成的 PNG 检查轮廓、遮挡、尺度和交接。沿用相同相机、宽高与模式并加 `--pick u,v`（左上角为原点，范围 `[0, 1)`），即可从画面反查 `pick.file`、`pick.instance` 与体素坐标，继续深入查看：

```sh
./astra-canvas render "@/projects/worlds/atlas" --solo islands/retreat/beacon --camera all --out out/beacon.png
./astra-canvas evaluate "@/projects/harbor" --part block-2-0/lot-1-1 --structure
./astra-canvas render "@/projects/harbor" --subtree block-2-0/lot-1-1 --param floors=21 --seed 9 --out out/tower.png
./astra-canvas evaluate "@/projects/garden" --cell 8,1,0
```

## Java 方块绑定与导出

设计阶段只需写视觉材质和填充函数，新作品无需绑定。需要交付 Minecraft 方块时再执行[绑定流程](docs/java.md)：

1. 查缺漏：`./astra-canvas bindings "@/art" --missing`，按返回的 `file` 和 `key` 定位。
2. 查候选：`./astra-canvas blocks 铁栏杆` 或 `./astra-canvas blocks --shape slab --color '#e7e2d5'`。
3. 写绑定：`./astra-canvas bindings "@/art" --file ./tree/scene.ts --bind wood=cherry_log`（写入目标建筑的 `java.json`；共享建筑会影响所有引用者，独立试色先用 `pack`）。
4. 对照预览：`./astra-canvas render "@/art" --mode java` 与体素视图同机位对比。
5. 导出交付：`./astra-canvas export "@/art" --out out/art.schem`（可加 `--solo 实例路径`），核对 `blocks`、`unbound`、`size` 和警告。全部未绑定时导出会失败。

## 创作规范

参考已有地图做新设计时，先看同类建筑的立面与剖面，记录柱距、墙的退距、出檐和材料。优先检索可改形的共享构件，试做两种尺度验证规则。见[新天堂实验](docs/transfer.md)和[两岸书院](buildings/projects/jade-river/scene.ts)。保留原貌可直接用 `import 分件.schem --out "@/shared/目录名"`，整图回拼交给 astra-analysis。

中式楼群可以从[云津阙](docs/jinzhou.md)开始。用 `@/shared/architecture/chinese/jin-ensemble` 的 `form=0/1/2` 选折殿、错轴双塔或三券城门，`ensemblePlan` 给出楼位和占地范围。坊市用 `@/shared/architecture/chinese/jin-court` 的 `market=1`，单栋用 `@/shared/architecture/chinese/jin-house`。先给种子，需要时再约束尺寸。

需要同檐高的折屋顶，先画含出檐的矩形，用 [cover](docs/atelier.md) 一次合坡。现成五式用 `@/shared/parts/chinese/joined-roof`，带柱廊用 `@/shared/architecture/chinese/jin-veranda`。在[听云阁](buildings/projects/tingyun/scene.ts)里可看如何让台基接上迎风幡阶。新建筑入库时保留选样出处和量过的尺寸，用两种规格检查特征和接缝。

查找带接口的成套构件可看[拾构图录](docs/folio.md)。例如吊脚楼和晴棚水台对齐 `stilts`，台心在廊沿向 +Z 五格处。引入其他地图的细节前，用对应的规划函数确认净空和锚点，按需要选用即可。

[拾构卷二](docs/collection.md)按建筑、构件、陈设和主题地标列出 36 件素材的锚点、实测尺寸和参数。按原地图反查用[来源表](docs/collection-sources.md)。曲桥接岸看[灯市渡](buildings/projects/lantern-quay/scene.ts)，换天使姿态和殿内灯饰看[暮星门](buildings/projects/vesper/scene.ts)。

批量造楼先看[潮生埠](docs/city.md)。`@/shared/architecture/modern/city-block` 加种子可直接生成连街楼群。需要选型时，用 `cityPlan` 预筛楼板，再在 `@/shared/architecture/modern/city-house` 上试立面、内饰和店招。

画路用 `road` 中心线接 `junction` 的吸附点。把平原、山体、河湖写进同一个 `terrain`，自动挖出河床和湖底。见[道路和地形](docs/landscape.md)与[松湾立交](buildings/projects/crossing/scene.ts)。

1. **模块化定义**：用 [defineBuilding](docs/buildings.md) 组织可独立运行的目录，在局部原点附近建模，给出默认参数；用 `place` 组合并结合 `measure` 测量边界。成片排布参考 [街区](buildings/projects/plan/block/scene.ts)，有限递归参考 [云上丹阙](buildings/shared/landmarks/fantasy/cloud-citadel/scene.ts)。
2. **局部词表**：`palette` 与 `fills` 由使用它们的文件声明，跨文件共享色样时显式导入。用[填充与采样](docs/studio-sampling.md)控制方块、间隙和纹理，用[放样、曲面与布尔](docs/forms.md)构造模型视图可见的几何。
3. **确定性随机**：用稳定的门牌或部件 ID 推导 `seedFor` / `random(key)`，避免依赖数组顺序、系统时间和 `Math.random()`。修改密度、种子或参数后复测边界。
4. **尊重编辑层**：用 `evaluate --part ID` 查看 `changes`。改 TS 默认值会影响所有引用者；临时试验使用 `--param`、`--subtree` 或 `--defaults`。`--solo` 保留场景中当前实例，`--subtree` 从默认参数独立运行。不要整份覆盖用户的 `edits.json`。
5. **体量与验证**：大场景拆成独立文件和较小叶子以利于[局部更新](docs/chunks.md)。修改作品后同机位复拍并核对警告；修改引擎后运行 `npm run check`、`npm test` 和 `npm run test:studio`。
