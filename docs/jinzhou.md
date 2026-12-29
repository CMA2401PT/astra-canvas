# 云津阙

[场景](../buildings/projects/towns/jinzhou/scene.ts)把《新天堂》里三组楼的屋面关系放进一座新城。北边是两级宫台，南边是店街，中间一条河。每次给一个种子就能看效果。只想要一处建筑时，直接使用下方共享构件即可。

## 先看成品

在 astra-canvas 根目录运行。四个相机分别是 `river` 总览、`high` 折殿和连廊、`south` 灯市、`gate` 桥头望城门。

```sh
node src/cli/main.ts studio "@/projects/towns/jinzhou" --mode java --web
node src/cli/main.ts render "@/projects/towns/jinzhou" --camera river --mode java --width 2160 --height 1408 --out out/river.png
node src/cli/main.ts export "@/projects/towns/jinzhou" --seed 125 --param spring=0 --out out/summer.schem
node src/cli/main.ts pack "@/projects/towns/jinzhou" --out out/jinzhou-source
```

| 种子 | 主殿 | 额外楼距 | 城门 | 布局 |
| --- | --- | --- | --- | --- |
| 616，默认 | 四层碧瓦 | 0 | 七开间 | 双塔在东，蓝釉 |
| 125，另设 `spring=0` | 三层碧瓦 | 12 | 九开间 | 双塔在西，绿树 |
| 79 | 四层金檐 | 8 | 五开间 | 双塔在西，春花 |

可以单独指定 `mirror=0/1` 调整主楼群东西位置，`gap=0..12` 加大楼距，`peak=3/4` 定主楼层数，`gateBays=5/7/9/11` 定门宽。种子还会影响每岸的店铺数量、尺度、立面、招牌和室内陈设。地块边界、河道及中轴由场景定义，换种子会保留它们。

## 只取一组

```sh
node src/cli/main.ts render "@/shared/architecture/chinese/jin-ensemble" --param form=1 --param gap=15 --param mirror=1 --mode java --out out/twins.png
node src/cli/main.ts render "@/shared/architecture/chinese/jin-court" --seed 37 --param market=1 --mode java --out out/shops.png
```

在自己的场景里按楼位接路。局部格号从 0 计，格心坐标为格号加 0.5，门朝 +Z。楼群的地板占 Y=0 这一格。要接入顶面为 Y=18 的台基，平移 17 格。

```ts
import { defineBuilding } from "astra-canvas"
import group, { ensemblePlan } from "@/shared/architecture/chinese/jin-ensemble"
import { face } from "@/shared/architecture/chinese/jin-court"

export default defineBuilding({
  name: "双阁",
  build({ place, seedFor }) {
    const seed = seedFor("twins")
    const params = { form: 1, gap: 10, peak: 3 }
    const { halls } = ensemblePlan(seed, params)
    const south = halls[1]
    // 把南楼门轴对准世界 X=0，楼心落在 Z=-30。
    return [place("twins", group, { seed, params, transform: face(-south.x, 17, -30 - south.z) })]
  },
})
```

| `form` | 样本中的关系 | 新楼群如何使用 |
| --- | --- | --- |
| 0 折殿 | B1 最高三组屋面以折角为原点，另两组相对位置为 (−54, 9)、(0, −82) | 保留折角，把一座低屋接入侧廊。主楼和后楼向外移时，游廊、天井铺地及楼间折道同步延长。 |
| 1 双塔 | B8 两组高檐中心相差 (7, 89) | 两层各从楼门引一段廊，在转折亭里横移七格。宫楼内可以从梯柱上到二层。 |
| 2 城门 | B5 两条瓦带各为 161×39，相距 40 格 | `bays` 决定门宽，按比例推算两道长脊的间隔。前后小阁分别对准三道券。 |

单独使用 `jin-ensemble` 时 `gap` 可放宽到 36。单栋选择 `jin-palace`，`style=0/1/2` 分别为单脊歇山、攒尖和十字歇山。合院用 `jin-court`，地块宽 79–153、深 61–115 格。给 `market=1` 会多排两间铺面，面朝街，厢房朝内。单店的 `jin-house` 按宽深选择偏厦、抱厦或双翼，地块太窄时收成单座。更多参数见[共享目录](../buildings/shared/README.md)。

## 换参考地图

在相邻的 astra-analysis 仓库运行测量工具。先选出分件、确认瓦材，默认用暗海晶石。

```sh
.venv/bin/python -m astra_engine.roofscape \
  out/luna/schem/新天堂/building_{1,5,8}.schem -o out/ai/roof-sample.ts
```

[实测数据](../buildings/shared/architecture/chinese/jin-ensemble/profiles.ts)只含瓦材名、轮廓尺度、位置及相对关系。测量过程会合并相连的瓦面，按投影中心归组，再分出长脊。连成一片的多座屋顶可能合并，分色瓦面也可能漏检。换样本时要对照俯视图核实 `stacks` 和 `strips` 所指的建筑，重选[布局函数](../buildings/shared/architecture/chinese/jin-ensemble/scene.ts)的锚点。屋面识别自动完成，分件的用途、围合方式和构造规则由设计者决定。

## 验证范围

运行 `node --test tests_ts/jin*.test.ts`。测试覆盖屋顶、地块、门洞、梯柱和廊桥，另按最终体素检查从南市、石桥、城门、台阶到后殿的五格宽通道。单格高差需要跳上或开启自动跳跃。山上八角塔用于远景，内部没有逐层楼梯。体素检查不能替代在 Minecraft 内实走。
