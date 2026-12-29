# 在形体上画方块

几何形体决定“占地在哪里”，填充函数 `Fill.apply(sample)` 决定“每一格放什么材质或是否留空”。拖动形体、调整参数或修改密度，都会用同一份 `scene.ts` 重新光栅化。

可以先用[山麓花园](../buildings/projects/garden/scene.ts)体会一次查询：

```sh
./astra-canvas studio "@/projects/garden" --web
./astra-canvas evaluate "@/projects/garden" --cell 8,1,0
```

第二条命令可在另一个终端单独运行。原稿中这一格的来源是 `drive`，材质为 `rail`。路面在局部 Y = 1，厚度 2，填充函数用底层铺路，在上层两侧放护栏。把厚度设为 0 就只剩一层格子。规则只能在形体命中的范围内写入。

## 自己写一条规则

用 `./astra-canvas new my-lights` 新建作品，将新目录中的 `scene.ts` 换成下面的内容。调整折线顶点，灯会沿新的折线重新排列。改 `spacing` 可调灯距。

```ts
import { defineBuilding, type Fill } from "astra-canvas"

const lights: Fill = {
  name: "节庆灯串",
  preview: "gold",
  params: { spacing: 4 },
  apply({ along, params, random }) {
    if (along % Math.max(1, params.spacing) >= 1) return "brass"
    return random() < .75 ? "light" : "gold"
  },
}

export default defineBuilding({
  name: "节庆灯串", seed: 17, fills: { lights },
  build() {
    return [{
      id: "string", kind: "line", fill: "lights", params: { spacing: 5 },
      points: [[-12.5,8.5,.5],[.5,4.5,.5],[12.5,8.5,.5]],
    }]
  },
  cameras: [{
    id: "front", name: "正面", eye: [0,6,23], target: [0,6,0],
    fov: 45, ortho: 30, rect: [0,0,1,1],
  }],
})
```

`preview` 指定模型视图的代表材质。体素视图及无头求值会对每个命中格调用一次 `apply`。返回素材库键名可绘制，返回 `undefined` 保留底下已有的内容，返回 `"air"` 挖空。只使用一种材质时可直接写 `fill: "gold"`。素材和内置规则见[素材库](../src/scene/builtins.ts)。

## 用哪种坐标

采用右手坐标系，Y 向上，世界中一个单位等于一格。整数格 `[x,y,z]` 的中心是 `[x+.5,y+.5,z+.5]`。例如宽 5 格的箱体沿 X 从 0 延伸到 5，中心就放在 2.5。变换按局部缩放、旋转、平移的顺序应用，再套用上级变换。`rotate` 单值绕 Y 轴，三元组依次绕 X、Y、Z 轴，单位为度。

| `apply` 中的字段 | 适用场景 |
| --- | --- |
| `cell`、`world` | 世界整数格与格心。跨部件铺同一张地砖图案用 `cell` |
| `local` | 把格心逆变换回当前形体的局部坐标。画随墙旋转的砖缝用它 |
| `uvw` | 按局部包围盒归一化到 0–1，零跨度轴取 0.5。让树冠始终占上半部可读 `uvw[1]` |
| `part`、`params` | 当前叶节点与合并后的规则参数 |
| `along`、`distance` | 折线起点到最近投影点的累计长度，以及格心到线段、三角面或点的距离。都用局部单位 |
| `random(salt)` | 由当前建筑的种子、部件局部 ID、局部格坐标与可选整数盐值决定，范围为 [0,1)。同格要独立选择花色和密度，可分别用 `random(1)`、`random(2)` |
| `coverage` | 比例采样时为估算的覆盖率，其余命中格取 1 |

## 组与覆盖顺序

- `group` 可嵌套。各叶节点继承最近的 `fill` 和 `sampling`，也能自行指定。参数按规则默认值、外层组、内层组、叶节点依次合并，同名项以后者为准。隐藏组会隐藏整个子树。
- 各部件按 `build` 返回值和 `children` 的声明顺序绘制，后写入的材质覆盖前者。不同叶节点可先后命中同一格。同一条折线的多个线段或同一面的多个三角形在一格内只调用一次规则。作品的 `scene.edits` 和工作台手修最后叠加。
- 用 [建筑文件](buildings.md) 组合重复结构。比如 [山林](../buildings/shared/nature/trees/grove/scene.ts) 放置 18 棵独立的 [山樱](../buildings/shared/nature/trees/cherry-tree/scene.ts)，每棵树自己决定形体、花色和树皮。保持 ID 稳定，才能保留按部件关联的手修和随机图案。

## 采样与规模

| `sampling` | 适用场景及边界 |
| --- | --- |
| `"center"` | 默认取格心。恰好压在边界时沿世界正轴轻微偏移以消除平局。细杆可能漏格 |
| `"touch"` 或 `0` | 适合细杆、栏杆、线脚。轴对齐的常规实体用解析区间判定。旋转体、折线胶囊、厚三角面等递归细分，细至 1/16 格仍不确定时保留，轮廓可能稍厚 |
| 大于 0 且不超过 1 的数 | 按每格 3 × 3 × 3 个子样点估计体积占比，达到阈值才绘制。很薄的形体可能落在样点之间 |

零半径的点、线和零厚度的面自动按相交取格。整数平面上的点或薄面归入 `floor` 所在层。折线逐段裁剪，面按三角形裁剪。面默认从首个顶点扇形展开，凹多边形和复杂网格应显式给出 `triangles` 顶点索引，编号从 0 开始。每片三角形沿自己的法向向两侧各挤出一半厚度。

每次求值最多写入 900 万个不同格坐标，含写入后挖空的坐标。候选采样预算为 1 亿，单个形体最多 4000 万次，比例采样每个候选格计 27 次。几何体间的空地不会分配稠密网格。制作大地图时，可将远景分到独立组，先隐藏暂时用不到的组，分区检查。[完整类型](../src/scene/types.ts)列出了形体、材质和相机的所有字段。

## 让线变得平滑

给含三个以上控制点的 `line` 加 `smooth: true`。每两个控制点之间取 12 段向心 Catmull–Rom 曲线采样。模型预览、体素碰撞、沿线距离和笔触定位共用这些采样。视口里拖动的仍是原控制点。切换平滑模式会改变内部顶点数，已有笔触会退回包围盒定位并给出提示。
