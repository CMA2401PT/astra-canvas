# 共享建筑

可以跨作品使用的建筑直接放在这里，一座建筑一个目录。只为某件作品设计的部件跟着作品放。用 `./astra-canvas list "@/shared"` 查看当前目录，用 `files` 查实际参数与依赖。

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [山樱](cherry-tree/scene.ts) | `@/shared/cherry-tree` | `height` 树高，`crown` 树冠比例，`blossom` 花量 |
| [滨水行道树](street-tree/scene.ts) | `@/shared/street-tree` | `height`、`width`、`blossom`，适合沿街成排放置 |
| [山林](grove/scene.ts) | `@/shared/grove` | `width`、`depth`、`density`，用 `relief` 调地势 |
| [潮汐公寓](apartments/scene.ts) | `@/shared/apartments` | `width`、`depth`、`floors`，带层叠露台 |
| [帆影办公楼](office/scene.ts) | `@/shared/office` | `floors` 楼层，`pitch` 层高，`setbacks` 退台 |
| [白帆旋塔](helix-tower/scene.ts) | `@/shared/helix-tower` | `radius`、`floors`、`twist` |
| [街区](district/scene.ts) | `@/shared/district` | `width`、`depth`、`spacing`、`density`，自动排楼 |

[harbor-style.ts](harbor-style.ts) 提供几种楼型共用的色样和造型函数。它是普通的 TS 模块，不能独立打开。

## 在作品里种一棵山樱

```ts
import { defineBuilding } from "astra-canvas"
import cherryTree from "@/shared/cherry-tree"

export default defineBuilding({
  name: "庭前",
  build({ place, seedFor }) {
    return [
      place("courtyard-tree", cherryTree, {
        params: { height: 15, blossom: 0.7 },
        seed: seedFor("courtyard-tree"),
      }),
    ]
  },
})
```

只改这一棵树时，改 `place` 里的参数。共享建筑的源码和 `java.json` 会影响所有引用它的作品。要独立改造一棵树，可先用 `./astra-canvas pack "@/shared/cherry-tree" --out out/tree-study` 复制它和依赖。完整的组合例子见[河畔新区](../plan/scene.ts)。
