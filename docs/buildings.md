# 一栋楼怎样成为一座城的一部分

每个[建筑目录](workspace.md)的 `scene.ts` 默认导出一个 `defineBuilding`。同一个入口既能单独预览，也能被父层反复放置成街区或城市。设计背后的作用域与覆盖层机制见[架构说明](architecture.md)。

## 建筑自己的材质与填充

参数有取整、联动或上下限时，可在定义中提供 `normalize(params, seed)`。返回校验过的参数及其实际值，其他键照旧。它在生成和测量前执行，输出只能包含已声明的有限数值。参数变化会在工作台和命令行产生提示。未指定的随机选项尽量保留原来的自动值，让换种子仍然有效。可参考[摩天轮](../buildings/shared/lib/ferris.ts)、[锦巷民居](../buildings/shared/architecture/chinese/jin-house/scene.ts)与[选材方法](assets.md)。

把下面的文件放在作品的 `art/block/tower/scene.ts` 中。它可以在没有父场景、没有相机配置时直接运行。

```ts
import { defineBuilding } from "astra-canvas"

export default defineBuilding({
  name: "海蓝公寓", namespace: "blue-house",
  seed: 17, params: { floors: 8, width: 14 },
  palette: {
    glass: { name: "深蓝窗", color: "#326282", pattern: "glass", opacity: .84 },
    frame: { name: "乳白框", color: "#f6f2df", pattern: "tile" },
  },
  fills: {
    facade: {
      name: "窗墙", preview: "glass",
      apply({ local: [x,y,z], part, random }) {
        if (part.kind !== "box") return
        const edge = part.size[0]/2 - Math.max(Math.abs(x), Math.abs(z))
        if (edge > 1 && y > 1 && y < part.size[1]-1) return
        if (edge > 1 || Math.floor(y)%4 === 0) return "frame"
        return random() < .05 ? "light" : "glass"
      },
    },
  },
  build({ params: { floors, width } }) {
    const h = 4 * floors + 1
    return [{ id: "wall", kind: "box", size: [width,h,width],
              center: [0,h/2,0], fill: "facade" }]
  },
})
```

`glass` 和 `frame` 的名称只在本建筑里有意义。`fill`、规则的 `preview`、以及 `apply` 的返回值都会在这个文件的词表内解析。另一栋楼也能定义自己的 `glass`。所有建筑都可以直接用 `light` 等内置素材。想复用某种色样或函数，可以像 [海湾色样](../buildings/shared/lib/harbor-style.ts) 一样直接导入。颜色、透明度、纹样、发光、栅栏与花的外形和规则定义放在一起。

展开后，专属材质会显示为 `blue-house::glass`。命名空间默认用 `name`。要改展示名称或有同名建筑，建议预先指定稳定且不同的 `namespace`。反复放置同一建筑会复用同一份定义。保留 `air` 表示挖空。

## 排成街区

在上一层写 `art/block/scene.ts`。本例只导入一栋楼，增加楼型时加入 `designs`，为不同的文件传入各自声明的参数即可。可对照 [商业街区](../buildings/projects/plan/block/scene.ts) 或 [含道路和树的街区](../buildings/shared/architecture/modern/district/scene.ts)。

```ts
import { defineBuilding, lots } from "astra-canvas"
import tower from "./tower/scene.ts"

export default defineBuilding({
  name: "蓝街", seed: 8, parcel: { min: 24, max: 360 },
  params: { width: 96, depth: 48, density: .9 },
  build(ctx) {
    const { width, depth, density } = ctx.params
    return lots(ctx, {
      designs: [tower], width, depth, density, spacing: 24, margin: 3,
      params(_design, lot) {
        return { floors: 3 + Math.floor(8 * ctx.random(lot.id + "/height")) }
      },
    })
  },
})
```

`lots` 将以局部原点为中心的矩形按 `spacing` 划分。每格从候选中按种子尝试，先按相同参数与种子生成并测量整棵子树，扣除 `margin` 后能放下才加入。全都超出范围时地块留空。`rotate: true` 允许 90° 整数倍旋转。`ground` 可传高度或返回高度的函数，排布时按包围盒最低点落地。实际体素会因采样与格点取整在几何边界附近略有变化。手动改动已放置实例的尺寸后，需要自行检查有无越界。

布局也能完全自定义。`ctx.measure(tower, { params, seed, transform })` 返回 `min`、`max`、`center`、`size`。边界由当前可见的连续几何形体决定，包含嵌套变换，填充留下的空气仍计入设计占地。按地形函数放树见 [山林](../buildings/shared/nature/trees/grove/scene.ts)。

## 放入更大的场景

最外层的 `art/scene.ts` 可以这样写。

```ts
import { defineBuilding } from "astra-canvas"
import block from "./block/scene.ts"
import tower from "./block/tower/scene.ts"

export default defineBuilding({
  name: "小城", catalog: { block, tower }, seed: 409,
  build({ place, seedFor }) {
    return [
      place("west", block, { seed: seedFor("west"), transform: { translate: [-58,0,0] } }),
      place("east", block, { seed: seedFor("east"), params: { depth: 72 },
                             transform: { translate: [58,0,0] } }),
    ]
  },
})
```

`catalog` 是可选的编辑器菜单。声明了 `parcel` 和 `width`、`depth` 默认值的建筑可在地面拖出矩形。工具栏「框地」使用目录中第一种支持框选的建筑。菜单还允许直接放置默认实例。

```sh
./astra-canvas evaluate art/block/tower --param floors=18 --structure
./astra-canvas evaluate art/block --tree
./astra-canvas studio art
```

## 稳定的地址与随机性

- 文件内每个局部 ID 必须唯一，禁止使用斜杠。普通 `group` 提供变换和继承，`place` 引入新作用域。两个街区可各自拥有相同的门牌。生成树根记为 `$root`。楼内一面墙的完整路径可以是 `west/lot-1-0/wall`。
- 每个建筑独立读取参数默认值和整数种子。未提供种子时使用建筑自己的种子，缺省为 1。需要父级控制变化时传 `seed: seedFor(id)`。`random(key)` 按键返回 [0,1) 的数，增删旁边的楼不会消耗随机序列。形体的 `params` 给填充使用，需要的建筑参数由 `build` 显式传给形体。
- 允许有限递归。重新进入相同定义且参数与种子都相同会报循环，最大嵌套深度 64。用参数保证终止，并尽量让分支数较小。详见 [云上丹阙](../buildings/shared/landmarks/fantasy/cloud-citadel/README.md)。
- 入口修改层中的 `changes` 以地址为键。`variants` 将界面里修改的嵌套实例按建筑类型路径隔开，切换楼型时旧参数和附着笔触暂存，换回后恢复。`placements` 保存框地和放置的目录实例。`marks` 保存手修。按世界格落笔时，若材质随楼型切换而暂时不可用，工作台提示并保留笔触。
- `--subtree` 取出的是建筑定义。查看城里的实际版本用 `evaluate --part` 或 `render --solo`，单独试它的某个变体用 `--subtree` 加 `--param` 和 `--seed`。程序接口见 [building.ts](../src/scene/building.ts) 和 [index.ts](../src/index.ts)。
## 给作品设置首屏

只保留一个 `rect: [0, 0, 1, 1]` 的相机即可占满画布。`ortho` 给出竖直方向的跨度，`fitAspect` 是构图宽度除以高度。打开 `avoidPanels` 后，工作台用工具条与侧栏之间的空间来取景。导出图片仍使用完整画布。按 `Home` 或从「更多」选择「回到初始视角」可恢复当前相机在源文件中的预设，保留调整过的画框位置。

在作品上设置 `environment: "ink"` 可使用深青色背景和柔和顶光，并关闭默认地面和格线。它只改变预览和渲染。需要把底色带进游戏时，可以像 [万物可解](../buildings/projects/worlds/axiom/vault/slate.ts) 一样另铺实体底板。

```ts
environment: "ink",
cameras: [{
  id: "front", name: "全景", rect: [0, 0, 1, 1],
  eye: [0, 300, 0.001], target: [0, 0, 0], fov: 43,
  ortho: 90, fitAspect: 16 / 9, avoidPanels: true,
}],
```
