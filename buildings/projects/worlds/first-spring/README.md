# 初春号 · 电站开花的那一天

> 蓝色的线表示冷水，橙色的线表示热水。女儿来接我下班，用绿铅笔，把屏幕上的管线描了一遍。
>
> 我说图例里没有绿色。她指了指窗外。第一簇青草正好沿着埋管转了一个弯。
>
> ——《一幅没画完的画》，潮汐大厅

这是为 AstraCanvas 建造的一座雪山盆地。最先开花的地方在仿星器里面。往西，AI 机房把余热送过河谷。往东，第一批种子在温室发芽。三处融雪区交汇的地方，河流分成细汊，长出花岛，给归鸟留了落脚处。

## 打开与复作

主入口是 [scene.ts](scene.ts)。如果拿到的是源码包，请把整个 `first-spring` 目录放到 AstraCanvas 的 `buildings/` 内，保留各子目录里的 `java.json`。已在工作区内的同名工程可以直接打开。以下命令在已安装依赖的 `astra-canvas/` 根目录运行。

```sh
sh astra-canvas studio "@/projects/worlds/first-spring" --web
sh astra-canvas files "@/projects/worlds/first-spring"
sh astra-canvas evaluate "@/projects/worlds/first-spring"
sh astra-canvas bindings "@/projects/worlds/first-spring" --missing
sh astra-canvas export "@/projects/worlds/first-spring" --out out/first-spring.schem
```

默认总图含约 8,735 万个实心体素（深层片麻岩基岩由 16³ 均匀分块 O(1) 压缩承载）。电脑内存或显存吃紧时，可以先进入某个子建筑，再回到总图。默认视角 `spring` 从冰湖向北眺望，`delta` 靠近归鸟和花岛，`ice` 看雪线，`map` 从正上方俯视。`hearth` 近看北侧山肩的崖屋，`hearth-wide` 看它在雪壁里的位置，`window` 是屋里的窗景。使用 `voxel` 或 `java` 能看到地貌填充的最终形状。

```sh
sh astra-canvas studio "@/projects/worlds/first-spring/stellarator" --web
sh astra-canvas render "@/projects/worlds/first-spring" --camera spring --width 1600 --height 900 --out out/basin.png
sh astra-canvas render "@/projects/worlds/first-spring/compute" --mode java --camera atrium --out out/foyer.png
sh astra-canvas render "@/projects/worlds/first-spring/research" --camera campus --param bloom=0.55 --out out/april.png
sh astra-canvas export "@/projects/worlds/first-spring/fauna/wing" --out out/crane.schem
```

## 山谷往哪儿走

正北是 −Z，向东是 +X。坐标取总图内站立时的脚下格。独立打开子建筑时用各自的局部原点。

| 站 | 地点 | X, Y, Z | 从这里找起 |
| --- | --- | --- | --- |
| 01 | 南门花桥 | `-36, 6, 99` | 朝北走，穿过三叶日芒徽章 |
| 02 | [日华泉](stellarator/README.md) | `-17, 6, -13` | 天鹅带着幼鸟，磁环下有一圈看花的暖椅 |
| 03 | [潮汐大厅](compute/README.md) | `-312, 20, -18` | 星核左侧的热网调度室 |
| 04 | 液冷机房 | `-372, 35, -118` | 三座横向玻璃连廊连起四道机翼 |
| 05 | [末雪下站](gondola/README.md) | `-306, 12, -187` | 越过樱花庭院去冰湾 |
| 06 | 冰川观测舍 | `-400, 172, -435` | 松明径、悬梯、阁楼，还有最后一盏灯 |
| 07 | [冰下花信](glacier/README.md) | `-222, 11, -499` | 入口在 `-238, 1, -371`，顺着灯走进冰川 |
| 08 | 日葵光热塔 | `266, 20, -257` | 看向北面的霜岭风机 |
| 09 | [回燕气象台](research/README.md) | `232, 104, -77` | 外廊有 84 级台阶 |
| 10 | 母树厅 | `288, 20, -15` | 枝头有回廊，楼下是种库 |
| 11 | 弧顶农场 | `208, 6, -20` | 从试验床走向玉莲水榭 |
| 12 | 鹿鸣台 | `198, 8, 199` | 木亭西窗向着鹿群 |
| 13 | 听雪射电站 | `364, 18, 417` | 巨大的碟面旁停着一辆小雪车 |
| 14 | 归雁汤屋 | `-382, 10, 294` | 泡池、灯绳、茶炉，最后一封信 |
| 15 | 留灯崖屋 | `63, 116, -404` | 从门边走进山肩雪洞，正对电站和花洲 |

从汤屋沿热桥回程，往桥下的 `X = -220, Z = 177` 看一眼。一台退役的除雪车刚刚换了工作。

## 改造山谷

[鹿鸣台支线](artery/marsh.ts)沿原桥轴接入 `links/hide-cross`，东口通往芦苇洲。岛面用实体地形建成，一条支汊从晴棚水台的桩间穿过。水台参数为 `stilts=6`、`shade=0`，底板顶高与栈桥同为 Y=6。供热主管和其余桥梁保留各自的剖面规则。雪线冷杉、越冬鹤和追日架可以单件查找和[试放](../../../../docs/assets.md)。

根场景种子为 `317`。三个参数都可在 0 到 1 之间取值，默认值为 1。`forest` 调整山坡冷杉的疏密，`orchard` 调整暖岸乔木的数目，`bloom` 调整野花及科研站地被的丰度。建筑自带的花台、室内盆栽、温室试验床等由各模块单独布置。改动参数不会重置这些细节。

```sh
sh astra-canvas evaluate "@/projects/worlds/first-spring" --param forest=0.65 --param orchard=0.85 --param bloom=0.4
```

| 想改什么 | 从哪里入手 |
| --- | --- |
| 整座园区、站址、桥梁 | [survey.ts](survey.ts) 定义控制点与标高。 [artery](artery/scene.ts) 放样桥面和管线，地表与树林同时给桥留出空间。 |
| 雪峰、冰湖、冻土与花汀 | [山脊](basin/ridges.ts)、[水脉与热源](basin/deltas.ts)、[地面整形](basin/land.ts)、[分层选色](basin/colors.ts) 依次确定地貌。桥下保留河道。 |
| 风机与光伏排架 | [terrain-plan.ts](terrain-plan.ts) 设定朝向、叶长、轮毂高、排架分布和禁植区。[fields.ts](fields.ts) 按坡度求基脚。 |
| 三座主体建筑 | [曦冠](stellarator/scene.ts) 的实例名为 `corona`，[潮汐](compute/scene.ts) 为 `compute`，[候鸟园](research/scene.ts) 为 `research`。三者可独立编辑。 |
| 山林、花木、动物 | [wilds](wilds/scene.ts) 依照水距、坡度和地热选种。[fauna](fauna/scene.ts) 布置鸟群航线和兽群，为树木分布预留间隙。 |
| 雪原小站 | [归雁](haven/scene.ts)、[听雪](lookout/scene.ts)、[鹿鸣](hide/scene.ts)、[豆芽](gardener/scene.ts)、[留灯](hearth/scene.ts)。 |
| 金灯与书 | [journal/stops.ts](journal/stops.ts) 保存讲台、读者脚下格与札记正文。挪动建筑后记得同步调整书台和来访落点。 |
| 山肩崖屋与观景洞 | [hearth](hearth/scene.ts) 定义洞口、屋壳、坡顶和室内陈设；门边站立点在 `63, 116, -404`。 |

海拔、桥面、树根和鸟兽的落脚点相互关联。修改山脊、河岸或大型建筑后，建议沿松明径、南门、两侧热桥和观测塔再走一遍。子建筑里的 `java.json` 保留各自的材质映射。重新选材后可以用 `bindings --missing` 查缺，再以 Java 模式检查实际效果。

## 默认版的尺度

- 方块范围为 X ∈ [−608, 607]，Y ∈ [−22, 266]，Z ∈ [−576, 575]。水平 1,216 × 1,152 格，垂直 289 格。按方块导出范围计算，建模包围盒会包含额外的空白。
- 31 个建筑定义，4,468 个实例。默认总图合并后约 8,735 万个非空气实心体素（深层片麻岩基岩通过 16³ 均匀分块 O(1) 压缩表示），923 项 Java 材质绑定，覆盖二百余种方块状态。
- 整图导出为 Sponge v3，数据版本 5023。导入前请确认工具能处理这一体积，建议在独立空世界中使用，并留出地下空间。只想移用一栋时，可单独导出相应模块。
- 地貌自地表褶皱岩层至 `BASE_Y = −22` 全程 100% 实心基岩贯通，无内部空腔或薄壳，支持自由漫游、局部剖切与实心导出。供热、融雪、风机、索道和鸟兽造型采用静态方块。配套的 Java 26.3 存档另外写入了地表群系、已装订的讲台书、可自由活动的动物与光照。这些资料需在组装存档时添加，单纯重导 `.schem` 只保留方块和状态。
