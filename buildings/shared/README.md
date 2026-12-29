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
| [连街楼群](city-block/scene.ts) | `@/shared/city-block` | `count` 栋数、`peak` 主楼层数、`rhythm` 天际线、`joined` 连接楼层 |
| [港街楼房](city-house/scene.ts) | `@/shared/city-house` | [先给种子](../../docs/city.md)，再选 `form` 轮廓、`kind` 用途、`cut` 剖切楼层 |
| [港街灯牌](marquee/scene.ts) | `@/shared/marquee` | `kind` 业态、`index` 店名、`vertical` 竖排、`tone` 配色 |
| [渔火乌篷](sampan/scene.ts) | `@/shared/sampan` | `canopy` 船篷色，水面 Y=0，船头朝 +X |
| [青瓦屋顶](jade-roof/scene.ts) | `@/shared/jade-roof` | `width`、`depth` 含出檐，`rise` 正脊高，`flare` 起翘 |
| [朱廊厅堂](jade-hall/scene.ts) | `@/shared/jade-hall` | `bays` 开间、`rows` 进深、`floors` 层数、`gate` 门洞、`open` 通廊 |
| [三券廊桥](jade-bridge/scene.ts) | `@/shared/jade-bridge` | `bays` 取 5、7、9，`bridgePlan` 算出桥头和河宽 |
| [云冠花树](cloud-tree/scene.ts) | `@/shared/cloud-tree` | `height`、`width`、`blossom`，换 seed 改枝形 |

从[新天堂实测](../../docs/transfer.md)得到的四种构件都可以独立生成。查找十件原貌素材可用 `node src/cli/main.ts list "@/shared/paradise" --search 新天堂`。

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
