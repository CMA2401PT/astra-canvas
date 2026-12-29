# 从新天堂到两岸书院

把参考地图里的做法用在新设计里，先问一个可以通过变化验证的问题。例如，给三开间的楼添两间后，中门还居中吗？把陆上的柱廊架到水面，路、桥、岸还能接起来吗？

[两岸书院](../buildings/projects/jade-river/scene.ts)可以单独打包。场景及四个生成器都由 TypeScript 定义，无需原始地图或任何 `.schem` 输入。下面的命令在 astra-canvas 中运行。

```sh
node src/cli/main.ts files "@/projects/jade-river"
node src/cli/main.ts studio "@/projects/jade-river" --mode java --web
node src/cli/main.ts render "@/projects/jade-river" --mode java --width 1920 --height 1400 --out out/spring.png
node src/cli/main.ts render "@/projects/jade-river" --mode java --param bridgeBays=5 --param towerFloors=2 --param spring=0 --out out/summer.png
node src/cli/main.ts export "@/projects/jade-river" --param bridgeBays=9 --param towerFloors=4 --out out/nine.schem
```

## 把观察转成参数

1. 在 astra-analysis 里用 `segment` 拆图，有现成的 `manifest.json` 可直接选样。用 `contact` 看相反两面的轮廓，排除独立屋顶、错分的邻居和残缺构件。尽量挑同类但大小不同的作品。ID 仅在本次分件清单内有效。
2. 用 `style` 比较正立面、纵剖、平面、材料接触关系和占比。程序按连续层中相近的占地轮廓寻找稳定截面。截面上的重复色带可能是柱子、窗或墙角，需要结合图像判断。
3. 选出变化后应保持的关系，写成可局部编辑的构件。分开记录观察值、抽象出来的规则和新设计的取舍。用同一份构件做另一种用途，再检查门洞、接头、材料与原型的区别。

```sh
# 从 astra-analysis 目录运行
.venv/bin/python -m astra_engine.contact out/luna/schem/新天堂 building_31 building_38 building_68 building_83 -o out/ai/reference.png
.venv/bin/python -m astra_engine.style out/luna/schem/新天堂 B31 B38 B68 B83 --sheet out/ai/cuts.png -o out/ai/measurements.json
```

样本来自工作区的 `resource/结构文件/schem/新天堂.schem`。测量含义和限制见 astra-analysis 的 `docs/style.md`。

| 原作观察 | 提炼的做法 | 新设计中的变化 |
| --- | --- | --- |
| B31 下层柱圈宽 27，柱宽 2，中心距 7、11、7。上方最宽 45 | 固定明间，两侧按次间柱距增长，梁枋跟柱心走 | 书楼用 7、7、11、7、7，山门改用 5、9、5 |
| B31 和 B38 的柱、深色窗棂和白墙沿进深错开，后者白色石英退两格 | 朱柱在外，深色格扇在第二排，白墙在第三排 | 通廊去掉内墙，保留两侧托檐与靠栏，中央留通道 |
| B31、38、68、83 都常用暗海晶石、红陶和金合欢木台阶。六段截面的上方宽与核心宽之比中位数约 1.65 | 让颜色与构件用途对应。檐缓脊陡，角部额外抬高 | [瓦顶](../buildings/shared/parts/chinese/jade-roof/scene.ts)按进深逐圈内收，方亭成攒尖，长廊出正脊。曲线由作者拟定 |
| B329、380 去掉地面后高 29、27，约第 16 格才见叶 | 根部收细，偏枝托起多簇高低不同的树冠 | [云冠花树](../buildings/shared/nature/trees/cloud-tree/scene.ts)按地面标高落根，用种子和季节控制枝形和色彩 |

## 在一份新作品中组合

```ts
import { defineBuilding } from "astra-canvas"
import hall from "@/shared/architecture/chinese/jade-hall"
import bridge, { bridgePlan } from "@/shared/parts/chinese/jade-bridge"

export default defineBuilding({
  name: "桥头驿",
  params: { bays: 7 },
  build({ place, params: { bays } }) {
    const { landing } = bridgePlan(bays)
    return [
      place("bridge", bridge, { params: { bays } }),
      place("gate", hall, {
        params: { bays: 3, rows: 1, gate: 1, spacing: 5, centerBay: 9 },
        transform: { rotate: 90, translate: [landing + 18, 0, 0] },
      }),
    ]
  },
})
```

- [厅堂](../buildings/shared/architecture/chinese/jade-hall/scene.ts)的 `bays`、`rows` 控制横向开间和进深间数，分别取 1–9 和 1–5 的奇数。`spacing` 和 `centerBay` 给出普通间和明间的柱心距，取 5–9 和 7–13 的奇数。`floors` 取 1–4。门楼用 `gate: 1`，沿 X 贯通的敞廊用 `open: 1, rows: 1`。各层独立生成，较高楼层每次减少两间，屋心按上层柱圈开口。`hallPlan` 返回各层宽深、高度和柱网。
- [廊桥](../buildings/shared/parts/chinese/jade-bridge/scene.ts)沿 X 跨水，`bays` 取 5、7、9。`bridgePlan` 给出两端的 `±landing` 和建议河宽 `riverWidth`。书院用它确定水域、桥头石阶、院落、道路的相对位置。各楼、树、路和灯都有独立 ID。
- [屋顶](../buildings/shared/parts/chinese/jade-roof/scene.ts)可以直接和别的墙体组合，`width/depth` 为含檐的奇数尺寸，`rise` 控制正脊升高，`flare` 控制角部起翘。`cutWidth/cutDepth` 可让出上层楼身。柱顶接局部 Y=0。
- 以上构件着重外部形制、比例与组合。楼内没有完整的楼梯、家具或游戏任务设计。两岸书院的布局是本次创作，尚未从任意地图自动归纳出整套规划规则。

## 原貌素材和回拼

需要保留原作细节时，可直接放置选出的分件。十件原貌素材收在 `@/shared/paradise`。这个目录里的每件由原始或经校正的 `model.schem` 与 `scene.ts` 构成。

| 路径末段 | 新天堂来源 | 放置提示 |
| --- | --- | --- |
| tower、pavilion | B31 朱楼、B38 双檐方阁 | 已去掉下垂的基础，朱楼另去掉东侧粘连树干 |
| house、kiosk | B143 朱墙民居、B183 青瓦方亭 | 民居周边 54 格转交街景。方亭东北檐角从 B56 收回 68 格 |
| shop、shrine | B245 沿街铺、B255 金顶小祠 | 底部街面留给街景，祠门朝 +Z |
| bridge、tree | B297 朱栏石桥、B380 石池庭树 | 桥沿 X 放，桥端步道在底部上方约两格。树池可下沉一格 |
| lotus、lamp | B400 浮荷、B971 四面宫灯 | 荷叶落水面，灯柱落地 |

```sh
node src/cli/main.ts list "@/shared/paradise" --search 新天堂
node src/cli/main.ts import ../astra-analysis/out/luna/schem/新天堂/building_38.schem --name 双檐阁试作 --crop 0,1,0,45,73,49 --out out/pavilion
node src/cli/main.ts render out/pavilion --mode java --out out/pavilion.png
```

导入后用普通的 `place` 组合。支点默认为裁剪后底面中央的整数格，`anchor: "min"` 使用底部最小角。裁剪范围是相对原始分件最小角的局部 XYZ，包含下界，不含上界。空气方块透明。可以在定义里写 `replace: { oak_stairs: "birch_stairs", spruce_wood: "air" }`。同类楼梯等可保留原属性。绕 Y 轴每 90 度旋转处理常见朝向、轴向、四面连接与铁轨，镜像、任意角度及特殊方块的全部朝向未保证。

直接导入支持 Sponge v2/v3，解压上限 128 MiB，非空气格上限 900 万。Canvas 导出使用自身的 Java 数据版本，保留导入的方块状态字符串，不自动迁移所有旧版 ID。资源包没有模型的方块可能仅近似预览。原始世界偏移、实体、方块实体和生物群系不随单件转移。

- [西街原貌](../buildings/projects/paradise/scene.ts)还原九个分件及原街景。用 `astra_engine.district` 按范围抽出后修正了两处归属，父场景仍还原原坐标差。源窗口为 `[1749,64,1478]` 至 `[1864,155,1617)`。导出忽略最上方三层空气，补齐后逐格比较。
- [荷津](../buildings/projects/lotus-town/scene.ts)演示十件固定形状的素材在新布局中复用，可以和程序化构件混搭。
- 整图原样复原则在 astra-analysis 中用 `astra_engine.rebuild` 和可选的方块实体补充包。操作与限制见该仓库的 `docs/rebuild.md`。1,790 个分件可以回拼，1,163 个建筑候选仍需检查是否为一座完整的建筑。

## 新天堂实验记录

以下数字来自本机。西街和荷津保留了原始方块数据，书院的三种布局都可以从空白场景生成。书院的代码与 Java 绑定单独打包后再次导出，与原工程导出的文件逐字节相同。

| 布局 | 入参 bridgeBays / towerFloors / spring | 尺寸 X × Y × Z | 非空气格 | 输入依赖 |
| --- | --- | --- | --- | --- |
| 五间夏荫 | 5 / 2 / 0 | 218 × 83 × 193 | 519,844 | TS 和 Java 绑定 |
| 七间春樱 | 7 / 3 / 1 | 232 × 97 × 193 | 540,956 | TS 和 Java 绑定 |
| 九间高塔 | 9 / 4 / 1 | 246 × 118 × 193 | 561,847 | TS 和 Java 绑定 |

已有分件时，四个参考样本的测量和剖面图生成用时 0.11 秒。书院脚本加载完毕后，复用同一个 `ChunkRaster`，从三层改为四层时重算 96 个部件、更新 8 个区块，组装加体素化用时 15.77 毫秒。把七间桥扩成九间，位置发生连带变化，耗时 418.89 毫秒。上述数字均不含网格生成与显示。新进程导出三种布局分别用时 0.84、0.96、1.17 秒，1920 × 1400 Java 预览用时约 5 秒。它们不包含最初看图、归纳并实现生成器的时间。

原图有 550,218,589 个非空气格，历史分件耗时 159.392 秒。本次用 1,790 件和原图方块实体信息复原，用时 38.399 秒。另用 11.777 秒回读和核验。逐格对照 1,684,275,200 个位置，方块及状态差异为 0。24,827 条方块实体与 Metadata 的原始载荷也通过比对。该结果检验的是原貌回拼能力。自主设计一张与原图同等规模和品质的新地图仍需另外验证。
