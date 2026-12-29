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
| [锦阙楼群](jin-ensemble/scene.ts) | `@/shared/jin-ensemble` | [三种关系](../../docs/jinzhou.md)，`form` 折殿、错轴双塔、三券城门，`gap` 调间距 |
| [重檐宫楼](jin-palace/scene.ts) | `@/shared/jin-palace` | `bays` 开间、`floors` 层数、`style` 屋顶、`links` 二层通桥 |
| [八角塔](jin-pagoda/scene.ts) | `@/shared/jin-pagoda` | `floors` 五或七层，`tone` 瓦色 |
| [廊墙](jin-walk/scene.ts) | `@/shared/jin-walk` | `kind` 月洞墙、游廊、城墙、廊桥，`length` 奇数，`gate` 侧门 |
| [合院与前店后宅](jin-court/scene.ts) | `@/shared/jin-court` | `width`、`depth` 定地块，`market=1` 临街开铺，`peak` 控制后堂层数 |
| [民居与茶楼](jin-house/scene.ts) | `@/shared/jin-house` | `kind` 业态，`form` 单座、偏厦、抱厦、双翼，`floors` 一至三层 |
| [连檐瓦顶](joined-roof/scene.ts) | `@/shared/joined-roof` | [组合矩形](../../docs/atelier.md)或选 `form` 丁字、曲尺、十字、三合、回字，`reach` 伸出长度 |
| [连檐水阁](jin-veranda/scene.ts) | `@/shared/jin-veranda` | 与瓦顶同参数，自带柱廊、灯和格扇，`upper=1` 加阁楼和木梯 |
| [霞阶](kasumi-stair/scene.ts) | `@/shared/kasumi-stair` | 《樱花之灵寺》半砖长阶，`rise` 高差，`width` 含幡总宽，`spacing` 幡距 |
| [悬晶鹰喙门](lume-gate/scene.ts) | `@/shared/lume-gate` | 《光与影的城堡》双钩拱，`span` 净跨，`height` 门高，`shadow` 深色，`pendant` 吊坠 |
| [折坡红谷仓](mesa-barn/scene.ts) | `@/shared/mesa-barn` | 《Western》`span` 正面跨度，`bays` 纵向开间，`vents` 气楼数量，`silo` 筒仓箍层数 |
| [茜楼 · 叠檐客栈](akane-loft/scene.ts) | `@/shared/akane-loft` | 用 `floors` 控制叠檐，换种子改变墙线、挑台和檐藤 |
| [日晷 · 山花柱廊](forum-portico/scene.ts) | `@/shared/forum-portico` | `bays` 正面柱数，`rows` 进深，`cell=0` 去内殿 |
| [天光 · 铜窗圆厅](forum-rotunda/scene.ts) | `@/shared/forum-rotunda` | `radius` 半径，`height` 墙高，`glass=1` 封方天窗 |
| [帆港 · 陡脊吊脚楼](quay-house/scene.ts) | `@/shared/quay-house` | `stilts` 桩高，`floors` 楼层，`housePlan` 给出廊沿 |
| [帆港 · 晴棚水台](quay-pergola/scene.ts) | `@/shared/quay-pergola` | `bays` 花格架间数，`shade=0` 收起双伞平台，与吊脚楼共用 `stilts` |
| [松糖 · 卷草老虎窗](forum-dormer/scene.ts) | `@/shared/forum-dormer` | `radius` 控制卷草山墙，`knee` 檐高，`run` 半进深，背面留口 |
| [春径 · 四隅檐灯](haru-beacon/scene.ts) | `@/shared/haru-beacon` | `width` 含翘角宽度，`height` 灯身高，`tone` 朱檐或绿铜 |
| [子午 · 仰角望远镜](meridian-scope/scene.ts) | `@/shared/meridian-scope` | `angle` 仰角，`length` 镜长，`radius` 口径半径 |
| [子午 · 垂珠星轨仪](meridian-orbit/scene.ts) | `@/shared/meridian-orbit` | `radius` 轨道半径，`tilt` 黄道倾角，`stars` 星体数量 |
| [日轮 · 翼角垂楣](relic-lintel/scene.ts) | `@/shared/relic-lintel` | `span` 跨度，`drop` 垂距，`crown` 端饰，`lintelPlan` 给出柱轴 |
| [星环 · 涡轮灯窗](flux-iris/scene.ts) | `@/shared/flux-iris` | `diameter` 直径，`depth` 厚度，`blades=0` 拆叶成舷窗 |
| [拓翼 · 分舱机库](flux-hangar/scene.ts) | `@/shared/flux-hangar` | `span` 跨度，`bays` 纵深模数，`open` 舱门，`vents` 复用灯窗作风机 |

[拾构图录](../../docs/folio.md)记录这 12 件的原作坐标、设计取舍、可调范围与两套尺寸。可先试[昼星馆](../asterion/scene.ts)的圆厅、柱廊和观星设备。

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
