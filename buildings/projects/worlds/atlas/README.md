# 星海图志

按总图上一个像素对应一格的尺度布置海岸、主干道和地标。从左上角出发，X 向东，Z 向南，Y 向上。全城覆盖 1280 × 1160 格，海面高 0，陆地平原高 1。

默认种子生成 13 个片区，含 1048 栋普通楼宇、11167 棵树和多个独立地标。整图海床与群山自地表全实心基岩贯通至 `BASE_Y = −20`（通过 16³ 均匀分块压缩承载）。总图和海上横幅来自同一个场景，使用不同相机。

## 打开和取景

从仓库根目录运行。想先看一个局部，可以直接打开 `buildings/projects/worlds/atlas/islands/garden` 或 `buildings/projects/worlds/atlas/precinct`。

```sh
./astra-canvas studio "@/projects/worlds/atlas"
./astra-canvas render "@/projects/worlds/atlas" --camera map --width 2560 --height 2320 --out out/atlas.png
./astra-canvas render "@/projects/worlds/atlas" --camera gate --width 1920 --height 1080 --out out/atlas-coast.png
```

| 相机 | 视角 | 适合检查 |
| --- | --- | --- |
| `map` | 俯视正交，建议宽高比 32∶29 | 海岸、道路、街区边缘与林带 |
| `sky` | 东南向西北斜俯视 | 新金融城、老港和立交层次 |
| `gate` | 从南面海上望向城区 | 海上穹顶、滨水花园和城市天际线 |

## 改动一个片区

[东南游园](islands/garden/scene.ts)的湖心栈道在 `islands/garden/landing` 交汇。四端都能吸附，拖住节点可以同步调整路面。两处水上旋转亭落在独立承台上。岛岸和湖床共用[原有的岸线控制点](terrain/lagoon.ts)，全城用 `terrain/garden-bed`，单开乐园用 `shore`。摩天轮、黄杨迷宫、南岬悬索桥和白帆信标可以在[共享素材](../../../../docs/assets.md)中直接找到。

```sh
./astra-canvas evaluate "@/projects/worlds/atlas" --solo financial --tree
./astra-canvas render "@/projects/worlds/atlas/precinct" --param zone=3 --param density=0.7 --param height=1.2 --seed 429 --out out/financial.png
./astra-canvas render "@/projects/worlds/atlas" --subtree islands/garden --out out/garden.png
```

`--solo` 保留实例在城市中的参数和变换，方便核对实际布局。`--subtree` 取出文件本身的默认版本。比如乐园单独打开时自带地面，在全图中只显示乐园时则沿用海岛地形，独立的地形层会暂时隐藏。

[主场景](scene.ts)的 `density` 控制建楼概率，默认 0.96。`height` 是普通楼层数的倍率，`forest` 和 `relief` 分别影响山林密度与起伏，三者默认都为 1。修改主种子会改变楼型、选址和部分绿化。主干道、地标和岸线由坐标控制。

以下编号对应 [zones.ts](zones.ts) 中的 `zone` 参数。

| 编号 | 实例路径 | 片区 |
| --- | --- | --- |
| 0、1、2 | `exchange`、`east`、`harbor` | 中央交易区、东大街、小港北站 |
| 3、4 | `financial`、`museum` | 新金融城、滨海新城 |
| 5、6、7、8 | `west`、`west-bank`、`sports`、`estate` | 西岸花园城、运河公寓、运动公园、南岸里 |
| 9、10、11、12 | `lake`、`river`、`old`、`industries` | 镜湖小镇、河谷镇、船坞老街、东岸工场 |

[街廓生成器](precinct/scene.ts)在各自的多边形内按局部方向划地，尝试调整建筑位置和占地。四角落在陆地上且避开道路后才放下楼宇。每处地块有独立的种子，院子和树也随地块一起生成。

## 可单独使用的建筑

- [写字楼](slab/scene.ts)、[折角公寓](terrace/scene.ts)、[灯塔公寓](crown/scene.ts)、[湖镇洋房](villa/scene.ts)和[机厂](warehouse/scene.ts)都接受 `width`、`depth`、`floors`。灯塔公寓按短边决定半径。
- [双星广场](plaza/scene.ts)通过 `temple` 在滨海馆群和红顶礼堂之间切换。各馆复用[天文馆](rotunda/scene.ts)，可调半径、高度、顶色。`stadium` 是西侧体育场，`train` 是中央天幕车站。
- [跨海桥](bridge/scene.ts)沿局部 Z 轴延伸，`span` 同时调整塔距与悬索。道路中心线见 [roads.ts](roads.ts)，[道路建筑](roads/scene.ts)用到中心线的距离与沿线里程生成标线、护栏和桥墩。
- [地形与森林](terrain/README.md)按海岸和坡度布置树木。`islands/tower` 是西南圆塔，`islands/aquarium` 是星海馆，`islands/garden` 是东南乐园，`islands/retreat/beacon` 是南岛的 [OBJ 信标](islands/beacon/scene.ts)。带 OBJ 的项目请用工作台或 CLI 打开，工程加载器会读取配套的 MTL 文件。

## 边界与取舍

道路和岸线根据参考图手工取控制点，局部路网、建筑与树木由规则补足。楼高、立面和材质是根据鸟瞰图设计的变体。主干道用于视觉布局，尚无可供车辆寻路的连通性保证。楼宇主要塑造外壳和屋顶，内部留空；大陆、海床与群山自地表至 `BASE_Y = −20` 全实心基岩贯通，无内部空腔。大幅改动地标尺寸后应检查邻近道路和建筑是否相交。调整局部参数时可先单独打开对应目录，减少整图生成开销。
