# 选材、试放和共享

## 从新作品的一个具体需要开始

先写下用途、位置和硬约束。例如游园要一座半径 20、20 舱的摩天轮。空地宽 46、高 50、深 12 格，正面朝南。先查共享库，再按相同条件比较两个可信候选。

```sh
./astra-canvas find "游乐园 座舱"
./astra-canvas fit "@/projects/worlds/atlas/islands/wheel" "@/shared/landmarks/monument/star-wheel" --size 46,50,12 --param radius=20 --param cabins=20
```

| 候选 | 这次的体素宽 × 高 × 深 | 怎么用 |
| --- | --- | --- |
| 滨湖摩天轮 | 44 × 45 × 12 | 可直接用。`occupied.min` 为 `[-22,0,-6]`，说明原点在底座中间附近。 |
| 星盘摩天轮 | 43 × 47 × 15 | 还缺 3 格进深。可以改场地或底座。 |

`fit` 返回示例导入和 `place` 调用。换成当前作品里稳定且唯一的实例 ID，再按锚点平移。上例把第一件的占地左下角放到 `[0,0,0]`，可以这样写。

```ts
import { defineBuilding } from "astra-canvas"
import wheel from "@/projects/worlds/atlas/islands/wheel"

export default defineBuilding({
  name: "北园",
  build({ place }) {
    return [place("lake-wheel", wheel, {
      params: { radius: 20, cabins: 20 },
      transform: { translate: [22, 0, 6] },
    })]
  },
})
```

## 如何决定要改哪里

- **直接用**。指定参数和体素尺寸通过检查后，用 `render` 看风格、接缝与遮挡。`fit` 的可用结论只涵盖本次可验证的条件。`--size` 依次为 X、Y、Z 最大值，按当前朝向测量实际有方块的范围。它不会检查相邻建筑、动线、视线或所有种子。
- **改参数或局部**。看 `unmet` 的差额和 `params` 的实际取值。半径 20 最多 20 舱。锦巷民居的双翼至少要宽 31 格、两层。地块宽度只有 23 格时，`form=3` 会退到 `form=0`。`example` 用已接受的参数写成，请先确认差异。要改造型代码，可用 `pack` 先做独立副本。
- **待核验**。有些老生成器会在函数内部取整、按尺寸选型或忽略某项设置。`check` 会列出缺少校验的参数或生成警告。可查它的 `…Plan` 函数、对比两次体素结果，或用 `evaluate --part` 和同机位渲染确认。
- **新写缺的部分**。未搜到整件时，先把需求拆开，换词并用 `--all` 查案例。做船闸可以复用乌篷船、宫灯和闸楼。提栅有缝，单靠它无法隔开两个水位。闸室、挡水板与水位联动需要另外设计。整片布局、主视角和叙事仍由作者决定。

```sh
./astra-canvas find "中式 连体"
./astra-canvas fit "@/shared/architecture/chinese/jin-house" --seed 9 --param width=23 --param floors=2 --param form=3
./astra-canvas find 初春号 林线 --all
./astra-canvas find 天使像 廊桥
./astra-canvas find "栈桥" --all
./astra-canvas find "升降 闸门"
./astra-canvas fit "@/shared/parts/stone-arch/arc-grille" --param span=17 --param height=22 --param lift=20
./astra-canvas files "@/projects/worlds/atlas/islands/maze"
./astra-canvas render "@/projects/worlds/atlas/islands/maze" --param entrance=2 --param loops=4 --out out/maze.png
```

`find` 在当前 `@/` 库中查名称、所属作品、路径、类别、关键词、出处、说明和样例参数名。空格分开的词要同时匹配。多词没有共同命中时，`related` 会按单词列出少量线索，方便拆开选材。例如「天使像 廊桥」可以分别找到人物和桥，但仍要自己设计承台并检查比例。

默认显示前 8 件，用 `--limit` 调整。`--all` 包括作品和作品内的部件。`list` 仍可直接列指定目录。两者只读文件。`fit` 会运行明确指定的 TS 入口，用默认造型加本次参数，忽略该入口的编辑层，不写入场景。只运行可信代码。

## 一件素材放在哪里

| 用途 | 文件位置和展示 |
| --- | --- |
| 能独立欣赏的作品 | 放在 `buildings/projects/<作品>/`，工作台按 Ctrl+O 默认浏览顶层作品，点「进入目录」顺着子节点逐级展开。 |
| 可独立放置的共享素材 | 通用件按 `buildings/shared/<类别>/<主题>/<名称>/` 归类（每层可用 `folder.json` 写中文标题与说明）。作品里的成熟部件也可以留在原位标 `"share": true`，或随时复制一份到 `shared/` 下。 |
| 程序驱动生成器 | 能通过种子与结构参数批量生成不同变化的建筑，在 `asset.json` 中标 `"generator": true`，工作台会高亮展示并支持「仅看可编程生成」筛选。 |
| 值得参考的局部做法 | 跟作品保存在一起，可加 `"category": "案例"` 和一两句说明。例如看游园如何接路，或看热桥怎样绕过地形。 |
| 私有实现 | 依赖全谷坐标的林线、讲台位置、热桥走向等留在作品内。没有说明文件也能打开。共享件里面的子建筑同样默认留在内部。 |

同一座作品既能展示局部案例，也能贡献独立的建筑、构件、陈设、自然物、地标或组合。星海图志的摩天轮和初春号的单棵冷杉都沿用原来的导入路径。保留已有实例 ID、材质命名空间与笔触。

## 可选的素材说明

`asset.json` 放在 `scene.ts` 旁。只需要 `category`。如果是可批量变换形态的程序化生成器，加上 `"generator": true`。`tags` 填使用者可能会搜的用途、风格和别称，`source` 记录选样来源，`use` 优先写入口朝向、锚点、取值范围和接口。不要把作品内的全局坐标当成通用参数。

```json
{
  "share": true,
  "category": "构件",
  "tags": ["游乐园", "树篱", "迷宫"],
  "source": "星海图志",
  "use": "沿 +X 和 +Z 展开。宽深为 cols、rows 各乘四再加一。入口见 mazePlan().doors。"
}
```

以下命令按需更新默认样例和封面。`--record` 只修改现有说明中的 `sample`，保留其他字段。`sample.size` 是上次测量的默认尺寸，`sample.controls` 是可传入的键名。脚本改动后可重新记录。以当次 `fit` 结果为准。`--cover` 需要 Chromium，将默认造型的预览存到本机 `.astra/covers/`，可指定 `--camera` 和 `--mode`，已有封面用 `--force` 更新。无封面时显示图标。

```sh
./astra-canvas fit "@/projects/worlds/atlas/islands/maze" --record
./astra-canvas render "@/projects/worlds/atlas/islands/maze" --cover --force
```

## 在工作台中放置

从「场景 ＋ → 共享素材」进入，也可用 Ctrl+O。点缩略图打开独立工程，点「复制用法」取导入与放置代码。对可组合的 `defineBuilding` 作品，点「放置」会把素材加入本作菜单，在当前视口中心的 XZ 位置、Y=0 创建并选中实例。高地和屋顶上的摆放需要再调整高度。单独试验模式不插入外部素材。

选择的库路径保存在 `edits.json` 的 `imports`，实例写在 `placements`，不改 `scene.ts`。撤销移除刚放的实例，菜单项仍可复用。删除不再使用的引入前，确认没有实例还在引用它。`--defaults` 会略过这两项。普通 `pack` 会连同入口编辑、相关代码、模型、素材说明和 Java 绑定一起复制。只浏览列表不会加载其他作品的脚本。
