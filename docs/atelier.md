# 建筑入库与复用 · 听云阁

先定房间、楼位和轮廓，再交给构件处理交脊、檐口、柱距、窗格和其他重复细节。这里的五个共享构件都能单独运行，无需原地图或分析工具。

## 先试用

在 astra-canvas 下执行。看成品用 Java 或体素视图，模型视图只显示填充前的包围体。

```sh
./astra-canvas studio "@/projects/showcase/waterfront-atelier" --mode java --web
./astra-canvas render "@/shared/parts/chinese/joined-roof" --param form=4 --mode java --out out/ring.png
./astra-canvas export "@/shared/architecture/folk/mesa-barn" --param bays=4 --param vents=2 --out out/granary.schem
./astra-canvas export "@/projects/showcase/waterfront-atelier" --param rise=21 --param width=95 --param tone=1 --out out/grey.schem
```

[听云阁](../buildings/projects/showcase/waterfront-atelier/scene.ts)把连檐水阁、月洞墙、迎风幡阶放到一座石台上。`width` 取 67 到 111 格，`rise` 是 12 到 26 格的台高，`tone` 取 0 为青瓦朱幡，1 为灰瓦青幡。改台高后，阶长和幡数跟着变。

## 几块屋面共用一条檐线

常用平面可直接放置 [连檐瓦顶](../buildings/shared/parts/chinese/joined-roof/scene.ts) 或 [连檐水阁](../buildings/shared/architecture/chinese/jin-veranda/scene.ts)。两者共用平面参数。水阁另有 `upper` 开关，开启时增加楼座、上檐与木梯。

| 参数 | 含义 |
| --- | --- |
| `form` | 0 丁字、1 曲尺、2 十字、3 三合、4 回字。主屋居中，伸出方向为 +Z |
| `width`、`depth` | 主屋含檐宽、深，默认 75、25 格。偶数向下取奇数，分别限制在 43–181、17–51 |
| `wing`、`reach` | 翼楼含檐宽和伸出长度，默认 19、30 格。翼楼留出中央通道，回字形会保留至少 8 格宽的天井 |
| `rise`、`tone` | 瓦面起坡高度，0 按进深估算，正值至少 5 格，脊饰另占高度。0 碧瓦，1 灰瓦 |

自画偏心抱厦时，直接调用 [cover](../buildings/shared/parts/chinese/joined-roof/tiles.ts)。每块矩形用 `[西, 北, 东, 南]` 四个整数格号表示，含两端。下面让抱厦偏向正殿的右前方，再从后侧伸出一道短廊。

```ts
import { defineBuilding } from "astra-canvas"
import { cover, roofPalette, joinedTiles } from "@/shared/parts/chinese/joined-roof"

export default defineBuilding({
  name: "偏厦",
  environment: "ink",
  palette: roofPalette,
  fills: { joinedTiles },
  build() {
    return [cover("canopy", [
      [-35, -12, 35, 12],
      [6, 0, 24, 40],
      [-26, -28, -10, 0],
    ], { rise: 11 })]
  },
})
```

- 先合并所有矩形，再从轮廓向内逐格收进。外角产生垂脊，内角产生斜沟。屋内同一列只保留一层相连的瓦和承檐木，不会叠出第二排内檐。
- `roofField(rects).at(x,z)` 给出从檐口向内的格数，檐口为 0，外部为 −1。柱、窗和墙可以依次退进。使用同一组矩形就能让柱廊跟着屋顶转弯。
- 天井用四边围合，水流可以往内院方向落。阁楼穿屋时用 `cover("lower", bays, { holes: [[-12, -6, 12, 6]] })`。穿楼开孔在起坡后裁去，孔周围的坡向保持不变。楼座外墙紧贴开孔外缘。上层独立调用一次 `cover`，再通过 `transform.translate` 抬高。
- 这个做法只处理同一檐高、沿 X/Z 方向的矩形组合。分层设计需要明确每层的高度和接缝。斜向相交、任意坡度之间的交线和异形曲面留给单独设计。整座建筑可正常旋转。旧瓦顶、宫楼与民居没有切换实现。

## 从三张地图取样

对照原件来自 astra-analysis 已有的 `out/luna/schem/<地图名>/building_N.schem`。以下坐标为分件局部 X、Y、Z，裁剪范围的上界不含在内。按需查看原件即可，运行时只用生成规则。参数均可传给 `place` 或用 CLI 的 `--param` 覆盖。

| 构件 | 实测与取舍 | 复用方式 |
| --- | --- | --- |
| [悬晶鹰喙门](../buildings/shared/parts/stone-arch/lume-gate/scene.ts) | 《光与影的城堡》B1 裁剪 `[48,78,266,84,204,403]`，B2 参考深色砌法。圆玺厚度从 21 格收到 15 格。喙部内沿在 Y=180、188、196 处的 Z 为 313、318、331，拱顶急收。简化零碎砌缝，用连接件托住悬晶。 | `@/shared/parts/stone-arch/lume-gate`，沿 X 展开，沿 Z 通行。`span` 取 17–97 的奇数，`height` 取 61–181。`shadow=1` 深色，`pendant=0` 去悬晶。用 `lumePlan` 取尺寸。 |
| [折坡红谷仓](../buildings/shared/architecture/folk/mesa-barn/scene.ts) | 《Western》B6 裁剪 `[0,4,0,36,25,24]`。主仓 12×17，每 8 格一道排架。屋脊到檐口的高度序列为 16、16、15、15、14、13、11、9。保留折坡、气楼、石筒仓和木栈台，另做门扇、马厩和草料夹层。 | `@/shared/architecture/folk/mesa-barn`，正门朝 +Z。`span` 取 12–24 的偶数，`bays` 取 1–6，`vents` 不超过开间数，`silo` 取 0–3，`shed=0` 关耳房马栏。`tone` 取 0 红、1 蓝绿、2 米白。用 `barnPlan` 取尺寸。 |
| [迎风幡阶](../buildings/shared/parts/chinese/kasumi-stair/scene.ts) | 《樱花之灵寺》B2 裁剪 `[24,11,11,107,69,48]`。两格一级，栏轴相距 32 格，六对幡杆每 11 格一对，石英菱花每 8 格合拢。另做石灯、折幡和空心梯腹。 | `@/shared/parts/chinese/kasumi-stair`，下端地砖 `(0,0,0)`，上端 `(0,rise,-2*rise)`。`rise` 取 5–64，含旗总宽 `width` 取 15–49 的奇数，幡距 `spacing` 取 8–18，`tone` 取 0 朱、1 青。用 `stairPlan` 取两端、幡位和尺度。 |

## 验证

```sh
node --test tests_ts/{joined-roof,lume-gate,mesa-barn,kasumi-stair}.test.ts
```

用原尺寸和另一种尺寸检查分件边界、造型和通行。合坡另测矩形分割和重叠顺序、凹角、天井与开孔、瓦列是否相连。听云阁在最终体素上检查石阶、月洞、梯子、阁楼净空和整体连通性。
