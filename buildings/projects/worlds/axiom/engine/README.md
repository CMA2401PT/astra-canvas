# 星动 · V8 分解图

从正上方看，左右两列各有四个活塞。最上方的螺栓、凸轮轴、缸盖、活塞和缸体沿装配次序分开。沿薄荷色箭头向下追，可以看见连杆大端落入缸套。正中间留出曲轴，两侧的窗口能看到内壁。原图下缘以外的部分补出了前盖、减振带轮和带散热筋的油底壳。

这是《万物可解》中的机械雕塑。缸列按插图的透视展开，每副连杆的大端圆心沿本缸轴线伸入缸口 12 格。曲轴在 X = 0 的纵剖面内从飞轮法兰向正时盖抬升，五道主轴颈与下方的半圆轴瓦共用轴线。主轴颈半径 17.5 格，曲柄销半径 16 格，偏心距 31 格。四道曲拐的默认相位依次为 25°、115°、295° 和 205°。

从飞轮端向正时盖看，四对扇形配重的半径依次为 54、59、64、68 格。每片曲柄臂从 8 格厚的臂根过渡到 12 格厚的锤腹，外缘展开 144°。油槽随配重分段变径，五道带孔横隔板从半圆轴瓦接到两侧缸裙。

## 看图与进入内部

从 `astra-canvas/` 运行。整件作品里对应的实例路径是 `engine`。

```sh
sh astra-canvas studio @/projects/worlds/axiom/engine --web
sh astra-canvas render @/projects/worlds/axiom/engine --camera engine --width 1920 --height 1080 --out out/engine.png
sh astra-canvas render @/projects/worlds/axiom/engine --camera side --width 1600 --height 1100 --out out/engine-side.png
sh astra-canvas render @/projects/worlds/axiom/engine --camera stroke --mode java --out out/engine-piston.png
sh astra-canvas evaluate @/projects/worlds/axiom/engine --structure --tree
```

| 机位 | 可以观察的结构 |
| --- | --- |
| `engine`、`side` | 正投影总图、斜向剖面 |
| `timing`、`stroke`、`drive` | 配气机构、活塞组、曲轴与输出轮 |
| `oil` | 轴心的双侧仪表，八个编号各有一对示意曲线 |
| `cross` | 从轴心油道通往展馆序厅的发光踏板 |
| `shaft` | 八圈依次旋转的六角加强环 |

默认场景的坐标采用 X、Y、Z 顺序。以下两条入口都适合在创造模式下飞行探索。展馆由上层作品单独放置。

- 在飞轮端的 `(0.5, 144, 212.5)` 落脚。朝正 Z 沿油道上行，两侧依次是八组相位仪表。在 Z = 408 进入水平连廊，沿地面箭头直行至 Z = 424 的展馆北门。连廊地板在 Y = 192，净宽九格、净高八格。
- 飞到前盖中心的 `(0, 310, 485)`，沿负 Y 穿过锁紧螺母。六角井通至 Y = 224，入口下方留空。保持飞行即可从井底观察展厅。

## 构造与参数

`machine.ts` 用截面生成内外壁、车削轮廓、钻孔和螺旋线。孔口与孔壁共用边界。斜向曲面使用薄壁采样，保留内部空间。`alloy.ts` 根据轴向和表面位置分配金属明暗，实际方块由各子建筑的 `java.json` 绑定。油道灯和飞行井的节点使用海晶灯。

| 子建筑 | 内容 |
| --- | --- |
| `bank` | 四缸铸件、水套窗口、紧固孔、缸套和行程引线 |
| `camshaft`、`head` | 26 齿正时轮、偏心凸轮、弹簧、气道和法兰 |
| `piston` | 气环、油环、活塞销、工字连杆和大端轴瓦 |
| `crankshaft` | 四组曲拐、五处主轴颈、平衡孔和带照明的轴心油道 |
| `crankcase`、`passages` | 前盖、带轮、油底壳、连廊和飞行井 |

`guides=0` 可隐藏活塞行程线和缸列外侧的旋向箭头。`spread` 控制活塞到缸面的距离，默认值为 1。分解距离增大到活塞冠接近气门时，缸盖和配气机构会一起退让。`phase` 以度为单位转动曲柄臂，默认值为 0。调整时可先单独查看一列。

```sh
sh astra-canvas render @/projects/worlds/axiom/engine --solo right --camera stroke --param spread=1.05 --out out/stroke.png
sh astra-canvas render @/projects/worlds/axiom/engine/crankshaft --camera phase --width 1200 --height 560 --out out/gauge.png
sh astra-canvas bindings @/projects/worlds/axiom/engine --missing
```

默认独立版本占用 3,179,726 格。从 0° 到 345° 每隔 15° 检查一次，曲轴与两列缸体、曲轴箱、前盖、带轮和展馆均无体素重叠。油道至展馆北门的中央九格宽通路从 Z = 205 到 424，最低净高八格，相邻踏面高差不超过一格。
