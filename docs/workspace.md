# 管理建筑目录和实例

一座城、一幢楼、一棵树都可以作为入口独立打开。每个入口目录存放这件作品的源码、模型与素材，目录间通过 TypeScript `import` 串联。展开时，装配器按当前参数、种子和编辑层把定义树变成实例树（原理见[架构说明](architecture.md)）。

## 打开另一座建筑

点底部 **AstraCanvas** 右边的「打开」或按 **Ctrl+O**。在窄屏上找文件夹图标。按名称或路径搜索，单击结果打开，也可以用上下键选择后按回车。按 Esc 取消。

工作台默认展示作品。点「查看部件」进入作品内的案例和子建筑，或切到「共享素材」查看可单独使用的建筑、构件和陈设。已有的 `projects/`、仓库根目录下直接创建的工程和自定义建筑库也会列出。放在其他位置的建筑可以直接输入路径。列表仅读取名称、说明和本机预览。打开或放置建筑会运行 TypeScript 代码，请只使用可信来源。详见[选材、试放和共享](assets.md)。

| 输入 | 从哪里找 |
| --- | --- |
| `buildings/projects/worlds/atlas` | AstraCanvas 仓库根目录 |
| `./islands/beacon` 或 `../scene.ts` | 当前建筑目录 |
| `@/shared/architecture/modern/helix-tower` | 当前工程配置的建筑库。独立打开外部库中的建筑时，若它没有自己的配置，会沿用这个库 |
| `~/作品/钟楼` 或绝对路径 | 工作台所在电脑上的目录或 TypeScript 入口 |

切换会先等待当前工程保存。发生写入冲突或新入口无法加载时，当前页面保留。不同建筑可以分放在不同标签页，分别写入各自的修改文件。可以用浏览器后退、前进或刷新。切换生成的地址仅在这次工作台服务运行期间有效，服务重启后可从首页再次打开。

## 看一个真实的建筑

[白帆信标](../buildings/projects/worlds/atlas/islands/beacon/scene.ts)的几何来自模型文件，[白帆岛](../buildings/projects/worlds/atlas/islands/retreat/scene.ts)决定把它放在哪个台座上，[群岛](../buildings/projects/worlds/atlas/islands/scene.ts)再把整座岛放进[城市](../buildings/projects/worlds/atlas/scene.ts)。四层都有各自的默认参数。

```text
buildings/projects/worlds/atlas/
├── scene.ts
├── zones.ts
├── islands/
│   ├── scene.ts
│   ├── site.ts
│   ├── retreat/
│   │   └── scene.ts
│   └── beacon/
│       ├── scene.ts
│       ├── beacon.obj
│       └── beacon.mtl
└── terrain/
    ├── scene.ts
    ├── surface.ts
    └── forest/
        ├── scene.ts
        └── tree/
            └── scene.ts
```

这里省略了其他建筑。信标的**源文件路径**是 `./islands/beacon/scene.ts`，它的**实例路径**是 `islands/retreat/beacon`。若再放一件同款信标，新增的是一条实例路径，两件共用一份定义。

| 想做什么 | 运行什么 |
| --- | --- |
| 查看实际加载的建筑、实例数、私有方块和依赖文件 | `./astra-canvas files "@/projects/worlds/atlas"` |
| 确定某个实例来自哪份代码，查看实际参数和世界边界 | `./astra-canvas evaluate "@/projects/worlds/atlas" --structure --part islands/retreat/beacon` |
| 只显示城里的这一件，保留当前位置与改动 | `./astra-canvas render "@/projects/worlds/atlas" --solo islands/retreat/beacon --camera all --out out/lamp.png` |
| 从信标的默认参数开始，临时缩小一半 | `./astra-canvas evaluate "@/projects/worlds/atlas" --subtree islands/retreat/beacon --param scale=0.5` |
| 直接编辑信标自己的工程 | `./astra-canvas studio "@/projects/worlds/atlas/islands/beacon" --web` |

## 在工作台里找到它

点底部悬浮工具栏的「场景」。左侧面板提供场景树、工程文件、添加菜单（＋）、编辑工具和相机列表。点击左侧的部件、相机或绘制工具，右侧会显示相应属性。两个面板都可以用顶部按钮折叠。若右侧已折叠，直接点视口不会展开它，回到左侧点选要编辑的条目即可。

点左侧面板标题旁的「工程文件」图标，按名称或路径过滤。选中子建筑后，点「定位」或「只显示」可以查看它在当前场景中的实例。点「独立打开」则会切换到该建筑自己的工程，读取它自己的编辑记录。

从实例反查文件时，在场景树点「白帆信标」，再点右侧属性里的源码路径。文件预览只读，每份文件最多显示前 20 万个字符。在外部编辑器保存代码或模型后，工作台会重新加载。

场景树每行的眼睛更改可见性。旁边的虚线框、Shift 点击眼睛或按 S 都可以临时只看选中项。可以选择整个城区、一个实例、组或单个几何形体。祖先的变换、填充继承、实例参数与附着在部件上的手修都会保留。即使先前隐藏了该实例或其父级，也能单独查看。内部已隐藏的子项仍然隐藏。

第一次只显示时，相机沿原有方向对准目标。按 Esc 或点击「只显示」栏回到进入前的全景、相机和画框布局。若正使用编辑工具，先按 Esc 回到选择工具。再进入同一部件时，工作台会恢复上次的局部取景，包括临时增加的视口和最大化状态。在外部编辑器修改脚本也能保留当前局部取景。若脚本删除了当前部件，工作台会回到全景，选中仍存在的上一级。

最近 32 个局部取景只保留在当前标签页里。复制地址可在同一台电脑上打开同一部件，新的标签页会重新取景。切换视图不写入作品，期间对实例参数和笔触的修改仍会保存。原场景里没有所属部件的世界笔触在局部视图中省略，局部视图中新绘制的世界笔触会标记该视图的路径。详见[局部更新](chunks.md)。

「单独试验」另开窗口，参数从建筑定义的默认值开始，改动只在试验窗口有效。命令行的 `--solo` 对应只显示，`--subtree` 对应单独试验。两者都需要先展开父工程来确定所选的实例。只想快速迭代一栋楼时，直接传它的目录可以省去父工程的开销。

画布铺满窗口。底部工具栏可以切换模型、体素和 Java、增加视口、撤销或重做。点「更多」可导出 PNG 和 Java 建筑、平铺视口和查看操作说明。

拖动相机标题可移动画框，拖动右下角可调整大小。左键环绕，右键平移；**按住右键配合 `WASD`/`QE`（或直接用方向键 / `PageUp` / `PageDown`，按住 `Shift` 加速）** 可在透视与正交视角下自由飞行漫游。滚轮以光标在相机焦平面上的位置为中心缩放，能退多远取决于当前显示范围。按 **F** 对准选中部件，按 **Home** 退出局部并恢复当前视口的预设镜头。作品已移出画面或缩得过小时，点击「找回作品」可沿当前方向重新取景。

在 `voxel` 与 `java` 视图下，画面右上角提供**渲染控制面板**：可即时切换 **`体素 / 基础 / 光影`** 三档着色、一键切换 **`正交 / 透视`**、开启 **`静止累积`**（软阴影与全局漫反射反弹）、拖动日照时刻，或展开设置抽屉调整相机视场角/朝向/俯仰/漫游速度、太阳方位与高度、直射光与天空补光、背景底色、远景雾/薄雾/云影/太阳辉光，以及多采样累积拍照与超采样高清 PNG 导出（本地参数组支持保存与 JSON 导入导出）。

左键拖控制点沿屏幕平面移动，在点上滚轮调深度。Ctrl 拖动吸附整数，Shift 滚轮微调。想从控制点上开始观察时，按住 Alt 拖动或滚轮就能环绕或缩放，右键拖动也可直接平移相机。画笔可以随部件移动，也可以固定在世界格上。

「场景 ＋」中的[道路、十字路口和实体地形](landscape.md#在-studio-操作)沿水平面拖动。道路和路口用滚轮调高，地形用属性面板调整高度。选中路口后可从橙色吸附点拉出道路。画完平原后，在同一地形中添加山体或河湖就能看到开挖效果。

保存相机时若同时收到新的脚本，工作台会核对磁盘上的编辑层和相机 ID。仅当编辑层未变、相机 ID 及顺序一致且本地只改了相机，才会用新修订号重试一次。其他冲突会暂停保存，页面保留本地修改并提供下载入口。

## 先画一块地

用 `./astra-canvas studio "@/projects/plan" --web` 打开较轻量的框地示例。

1. 打开「河畔新区」，点底部的「场景」，选择左侧的「框地」。在河流下方拖出一块至少 36 × 36 格的空地。两个视口同步显示范围，松开生成商业街区。按 Esc 可取消。
2. 在左侧场景树点新街区，改右侧的 `floors`、`density` 或种子。展开街区选中一栋楼，可以只改这一栋。按 F 聚焦，Tab 切换模型与体素。
3. 从「场景 ＋」选择「框选地块 → 山林」，再画一片树林。选择「放置建筑」可直接放入一个带默认参数的实例。菜单合并了脚本的 `catalog` 和从「共享素材」主动加入的条目。
4. 在左侧点带星号的子建筑，按 S 只显示当前实例，按 Esc 恢复。点右侧的「单独试验」，新窗口会从该建筑的默认参数开始，修改仅在试验窗口有效。

框地在世界 XZ 平面上进行，地面高度为 0。范围与坐标取整。每个地块独立排布，已有建筑、河流和道路不会自动避让。后放置的形体可以覆盖先前的方块。

## 新建和组合

```sh
./astra-canvas new "@/art"
./astra-canvas list "@/art"
./astra-canvas list
./astra-canvas studio "@/art" --web
```

`new` 给出一个可运行的花园。入口 `buildings/art/scene.ts` 放置花圃和树，`buildings/art/shape.ts` 生成拱线，`buildings/art/tree/scene.ts` 声明树的参数、形体、樱花方块和填充。可把几何、生成、素材、填充分开写在普通的模块里。工作台只要求建筑入口默认导出定义。子目录下有自己的 `scene.ts` 就可以独立打开。

要给这片花园再加一片共享库里的树林，可以把 `buildings/art/scene.ts` 写成下面这样。

```ts
import { defineBuilding } from "astra-canvas"
import tree from "./tree/scene.ts"
import grove from "@/shared/nature/trees/grove"
import { arch } from "./shape.ts"

export default defineBuilding({
  name: "林边花园", seed: 121, params: { width: 52 },
  catalog: { tree, grove },
  build({ place, params, seedFor }) {
    return [
      arch(),
      place("hero", tree, { params: { height: 17 }, seed: seedFor("hero") }),
      place("wood", grove, {
        params: { width: params.width, depth: 36 },
        seed: seedFor("wood"),
        transform: { translate: [0, 0, -28] },
      }),
    ]
  },
})
```

一份定义可以只调用子建筑，可以直接产生几何形体，也能同时做这两件事。单个建筑的 `palette` 和 `fills` 随其定义一起加载。不同建筑可以各自定义 `glass`，同名建筑若还用了同名素材，需给它们分配不同且稳定的 `namespace`。只有要在「场景 ＋」菜单里出现的建筑才需要列入 `catalog`。参见[组合、测量与填充](buildings.md)、[用模型生成建筑](obj.md)和[有限递归](../buildings/shared/landmarks/fantasy/cloud-citadel/README.md)。

## 建筑库和迁移

`@/` 默认从 [buildings/](../buildings/) 开始。新作品直接放在 `buildings/<作品>/`，在作品中用相对路径导入自己的子建筑。跨作品复用的部件放到 [shared/](../buildings/shared/README.md)，按用途命名。

已有脚本使用旧布局时，`examples/<作品>` 改为 `buildings/<作品>` 或 `@/<作品>`。原 `library/` 里的入口按下表更新。只改导入和打开路径，保留 `place` 的实例 ID 和编辑层。

| 旧导入 | 当前导入 |
| --- | --- |
| `@/park/tree`、`@/park/grove` | `@/shared/nature/trees/cherry-tree`、`@/shared/nature/trees/grove` |
| `@/projects/showcase/landscape-town/tree`、`@/projects/showcase/landscape-town/district` | `@/shared/nature/trees/street-tree`、`@/shared/architecture/modern/district` |
| `@/projects/showcase/landscape-town/cascade`、`@/projects/showcase/landscape-town/curtain` | `@/shared/architecture/modern/apartments`、`@/shared/architecture/modern/office` |
| `@/projects/showcase/landscape-town/helix`、`@/projects/showcase/landscape-town/style.ts` | `@/shared/architecture/modern/helix-tower`、`@/shared/lib/harbor-style.ts` |

- 工作台从打开的入口向上查找最近的 `astra.json`。例如 `{ "library": "./我的建筑库" }` 以该配置文件为基准。没有配置时依次使用环境变量 `ASTRA_LIBRARY` 和仓库的 [buildings/](../buildings/)。直接在命令行输入 `@/` 路径时从当前工作目录查配置。
- `./astra-canvas list` 列出当前建筑库的全部入口，`list "@/shared"` 只看共享建筑，`list --search "山樱"` 搜索名称或路径。`files` 只列出入口实际导入的依赖，包括目录菜单引用但暂时未放置的建筑。与编辑器使用相同的加载器。作品是可执行代码，只打开可信来源。
- 工作台把实例覆盖、相机、隐藏状态和画笔保存到当前入口旁的 `edits.json`。子建筑被引用时采用源码默认值和父级传入的参数。单独打开子建筑时保存的编辑层只在以它为入口时读取。要让每处引用都得到同一项改动，修改子建筑自己的代码。保留实例 ID 和命名空间有助于延续已有的手修。
- [Java 绑定](java.md)跟随对应的建筑入口保存。目录入口用 `java.json`，其他 `name.ts` 用 `name.java.json`。它们在所有实例间共享，独立于编辑层。
- `pack` 把静态导入及编辑层引入的本地代码、模型、所用的库文件、各建筑的 Java 绑定、`asset.json` 素材卡和入口的编辑层复制进一个新目录。加 `--defaults` 可省略编辑层及其引入项。工具保留相对引用，必要时会用新的根入口转发到原始目录结构。写入前先在临时目录重新打开，比较实例数和边界。输出目标必须是新目录。接收方仍需要 AstraCanvas 及所用的第三方依赖，未导入的草稿、截图和其他说明文件不会自动带上。

```sh
./astra-canvas pack "@/projects/plan" --out out/river
./astra-canvas pack "@/shared/architecture/modern/helix-tower" --defaults --out out/tower
./astra-canvas studio out/river --web
```
