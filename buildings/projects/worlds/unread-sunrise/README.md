# 还没读过的日出

给 Dots 的新年礼物。

一个孩子向海上抛出一颗球。如果它一直往下落，而大地也恰好一直向下弯呢？

从孩子的手心出发，越过昨日港，追上协和号与旅行者一号。海的另一边，一头从铅字和概率里醒来的鲸，眼睛里已经有了一颗太阳。它第一次看见真正的太阳时，会想改掉哪一笔？

## 打开群岛

入口是 [scene.ts](scene.ts)。在安装过依赖的 AstraCanvas 仓库根目录运行，使用 Node.js 24 及以上版本。

```sh
./astra-canvas studio "@/projects/worlds/unread-sunrise" --web --mode voxel
./astra-canvas evaluate "@/projects/worlds/unread-sunrise" --structure
./astra-canvas render "@/projects/worlds/unread-sunrise" --camera map --width 1440 --height 810 --out out/sunrise.png
```

海面宽 1280 格、深 960 格。全图有 64 个实例，默认带一层拍摄正面全景的[晨曦天幕](sky/curtain.ts)，共 7,354,073 格。绕到太阳背面之前，在根节点把 `sky` 调为 `0`，撤下天幕后保留 6,043,353 格。

| 参数 | 默认 | 作用 |
| --- | --- | --- |
| `sky` | 1 | 开关天幕，保留实体日轮、云和星轨 |
| `hour` | 1 | 在 0 到 1 之间升起太阳，天幕上的日晕跟着移动 |
| `sparks` | 1 | 在 0 到 1 之间调节鲸背光点的密度 |
| `wake` | 1 | 开关协和号的四道凝结尾迹 |

## 从哪里看

在工作台的「场景」里选视口。按 Home 回到该镜头的初始位置。

| 机位 | 看点 |
| --- | --- |
| `map` · `chart` | 正面全景与正交航图。两边的[岛屿](islands/scene.ts)从同一片[海](tide/scene.ts)升起 |
| `ball` · `far` | 从[孩子](throw/scene.ts)身后看橘子球与太阳重合，再沿着两条抛物线找落点 |
| `town` · `concorde` | [昨日港](town/scene.ts)的钟楼与追过晨昏线的[协和号](concorde/scene.ts) |
| `voyager` | 绕到[旅行者一号](voyager/scene.ts)的天线背面找金唱片 |
| `book` · `whale` · `eye` | 从[书页](archive/book/scene.ts)上的零和一，沿铅字一直看到[鲸](cetacean/scene.ts)瞳孔里的日出 |
| `seat` · `dawn` | [码头](pier/scene.ts)上有两把椅子。坐到蓝色那把，看[日轮](dawn/scene.ts)上的 365 道刻度 |

## 离线漫游

```sh
node buildings/projects/worlds/unread-sunrise/edition/build.mjs
```

用支持 WebGL 2 的浏览器打开生成的 `out/unread-sunrise.html`。按左右方向键换镜头，拖动环绕，右键拖动平移，滚轮缩放。「读信」会随每个机位翻到[给 Dots 的信](edition/letter.json)里对应的一页。「存图」导出当前视角的 PNG。

[构建脚本](edition/build.mjs)将场景源码和渲染器打包进单个文件。打开时，[工作线程](edition/raster.js)用 AstraCanvas 分块采样，自动取下天幕。[远海与天空](edition/horizon.glsl)在相机转动时实时绘制。
