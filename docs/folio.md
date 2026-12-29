# 拾构 · 建筑图录

从 11 张地图取样，保留可以独立复用的细节。12 件构件都能直接 `place`，也能单独渲染或导出。几何、材料和连接位置写在 `buildings/shared`，生成时无需原地图。地图作者安排的地形、天际线和叙事留给新作品自行设计。

```sh
node src/cli/main.ts list "@/shared" --search "星轨"
node src/cli/main.ts files "@/shared/architecture/folk/quay-house"
node src/cli/main.ts render "@/projects/asterion" --mode java --camera inside --out out/orrery.png
node src/cli/main.ts export "@/shared/architecture/chinese/akane-loft" --param floors=4 --param width=19 --seed 83 --out out/inn.schem
```

## 用两件搭出一座水边小楼

《盗贼贸易岛》的吊脚楼和《The Haven Island》的格棚只需约定两件事。桩高相同，台面就齐平。水台后沿在局部 Z=−4，紧跟楼前廊沿放置时，向前挪五格。可改 `depth` 试门前的三格宽通路。

```ts
import { defineBuilding } from "astra-canvas"
import house, { housePlan } from "@/shared/architecture/folk/quay-house"
import pergola from "@/shared/parts/special/quay-pergola"

export default defineBuilding({
  name: "靠岸",
  environment: "ink",
  params: { depth: 15, stilts: 6, tone: 1 },
  build({ params, place }) {
    const { stilts, tone } = params
    const z = housePlan(params).front + 5
    return [
      place("loft", house, { params: { ...params, width: 15 } }),
      place("deck", pergola, {
        params: { stilts, tone, bays: 2 },
        transform: { translate: [0, 0, z] },
      }),
    ]
  },
})
```

## 让星轨仪落进天窗下

[昼星馆](../buildings/projects/asterion/scene.ts)把《The Roman City》的圆厅与短廊放在同一层，沿 +Z 主轴接入前阶。厅的半径是 22 格，天窗在相对地板 32 格处。把《阿曼》的斜轨和垂珠收成半径 10 格的陈设，台座落在地板上方一格。两侧镜台的中心距轴线 34 格，容纳《行星宝库》的斜镜筒。入口放一对《春之小径》的檐灯。

整馆的 `angle` 控制两支镜筒，`tilt` 转动黄道，`tone` 联动屋顶、灯檐和仪器材质。可以从 `main` 看轮廓，用 `inside` 从厅内看星仪。机库另有同类用法，见 [flux-hangar](../buildings/shared/architecture/modern/flux-hangar/scene.ts) 中向上翻转的涡轮灯窗。

## 取样与改造

路径相对 `resource/结构文件/`，B 编号对应 astra-analysis 本次切分的 `building_编号.schem`，坐标在分件内。下列尺寸取实际导出包围盒，按 X、Y、Z 排列，含挑出的装饰。第二组只覆盖列出的参数。每件源码导出的规划函数可在放置前读取台面、门洞或净空。

### [茜楼 · 叠檐客栈](../buildings/shared/architecture/chinese/akane-loft/scene.ts) · `@/shared/architecture/chinese/akane-loft`

`schem/茜之地.schem` · B12 全件 29×68×39，取楼身和正脊。暗红檐带沿 Y=14、22、29、36、43、50、57 反复出现，后六道相隔七格。上檐横跨 X=1–23、Z=15–35，正脊升到 Y=66–67。

七格一层，挑台换向、墙身轻错，木梯固定在同一条竖线上。最上一层改起凹坡山墙，悬臂灯与垂藤给立面添上不规则的节奏。首层朝 +Z，地板 Y=0。width 取奇数 13–27，depth 取奇数 13–23，floors 取 1–9。tone=1 换黛瓦，ivy=0 去藤，seed 改错层和挑台。loftPlan(seed, params).front 是首层廊沿，灯臂与出檐另留空间。

默认 27×55×28。传入 `{ width: 25, depth: 17, floors: 3, tone: 1 }` 得到 33×35×30。

### [日晷 · 山花柱廊](../buildings/shared/parts/stone-arch/forum-portico/scene.ts) · `@/shared/parts/stone-arch/forum-portico`

`litematic/The Roman City by Kaizen87.litematic` · B3 局部 [0,40,0,45,70,41)，按门面方向取景。长边柱列由 X=4 延伸到 39，每 5 格一对柱石，短边正中放宽成门。Y=50 是泥砖环，51、52 为海晶石，53 换蓝陶。红瓦沿坡每两格升一级。

沿用层叠彩釉柱头和红瓦坡度，将短边日轮改成透光山花。长殿可以缩成通透的前廊，另配白石铜绿瓦。柱廊正面朝 +Z，地板 Y=0。bays 为正面柱数，取 4 到 10 的偶数，rows 为进深模数，取 2 到 12 的偶数，height 控制柱高 8 到 22，cell=1 在 rows≥6 时加入内殿，tone=1 为白石铜瓦。porticoPlan 返回尺寸。

默认 35×29×41。传入 `{ bays: 4, rows: 2, cell: 0, height: 8, tone: 1 }` 得到 27×23×17。

### [天光 · 铜窗圆厅](../buildings/shared/architecture/classical/forum-rotunda/scene.ts) · `@/shared/architecture/classical/forum-rotunda`

`litematic/The Roman City by Kaizen87.litematic` · B6 局部 [0,4,0,43,29,30)，含原作前廊。主厅围绕 X=16、Z=15 收成圆形，最外壁柱位于 Z=1、29。穹顶在 Y=22 到 26 逐圈退进，顶部保留 9 格见方的方形采光框。

把前廊拆出，圆厅独立复用。按半径安排壁柱和铜格拱窗，保留砖红阶顶与浅蓝内衬。方天窗可以封玻璃，中央留给吊灯。地板 Y=0，+Z 留七格宽九格高的门。radius 为 11 到 31，height 控制墙高 12 到 30。tone=1 白石铜顶，glass=1 封天窗。内半径 radius−4 留空，rotundaPlan 的 oculus 是玻璃所在高度。

默认 33×25×33。传入 `{ radius: 23, height: 21, tone: 1, glass: 1 }` 得到 49×33×49。

### [帆港 · 陡脊吊脚楼](../buildings/shared/architecture/folk/quay-house/scene.ts) · `@/shared/architecture/folk/quay-house`

`schem/盗贼贸易岛.schem` · B6 整栋 17×37×20，沿 Z=12 取屋面横剖。楼板在 Y=7、13、18、23，首层向内收一格。深色云杉框住浅色桦木墙，丛林木的屋面每向内一格升两格。室内还能找到木梯、书架与瓜。

以楼板标高反推梁柱、窗台和出挑榫头，屋脊随楼宽升高。向海一侧挑出条纹帆篷和灯，下层码货、上层安床，梯井直通阁楼。width、depth 取 11、15、19、23，floors 取 2–4，stilts 为 1–12 格桩高，tone 选 0 木褐、1 青瓦、2 赤瓦。门朝 +Z，廊口在 (0, stilts, housePlan().front)。

默认 15×37×16。传入 `{ width: 15, depth: 19, floors: 4, tone: 1, stilts: 5 }` 得到 19×44×24。

### [帆港 · 晴棚水台](../buildings/shared/parts/special/quay-pergola/scene.ts) · `@/shared/parts/special/quay-pergola`

`litematic/The Haven Island by Kaizen87.litematic` · B6 北台 X=22–34、Y=0–12、Z=0–8，另取 B7 的 X=6–12、Z=28–34 伞面。蜂房铺成的台面在 Y=5，Y=11 用砂岩墙织出 11×7 的格顶，每隔两格一道。另一处的白色遮阳伞长宽各七格。

将花格、柱础、躺椅和挂灯设成可连排的单元。前端可伸出一段双伞水台，把两处细节组合起来，中线始终保留三格通道。bays 取 1–4 间，台宽为 10×bays+3，height 为 6–11 格净架高，tone 取 0–2，shade=0 收起伞台。与吊脚楼共用 stilts 桩高，向 +Z 平移 housePlan().front+5 格即齐平接通。

默认 13×13×17。传入 `{ bays: 3, height: 8, tone: 1, stilts: 7 }` 得到 33×16×17。

### [松糖 · 卷草老虎窗](../buildings/shared/parts/stone-arch/forum-dormer/scene.ts) · `@/shared/parts/stone-arch/forum-dormer`

`schematic/巨人花园修复版.schematic` · B20 [0,0,0,17,23,11)，观察朝 −Z 的小山墙。Z=0 处的桦木山墙围绕 X=7 展开，Y=10 两侧相距七格，Y=15 收到两格，Y=17 又向两侧挑出。绿陶坡面后退一格，底下露出深色木柱。

借用桦木线脚在坡脚、坡顶反折的做法，套入彩玻窗、花槽和两颗发光的窗心。后面敞口，能接进屋面或挑出墙外。地板 Y=0，前沿 Z=run，后口 Z=−run，玻璃退入两格。radius 为 4 到 10，run 控制半进深 2 到 7，knee 控制檐高 5 到 10，tone=1 换朱瓦蓝玻。dormerPlan 返回尺寸。

默认 13×14×7。传入 `{ radius: 8, run: 5, knee: 8, tone: 1 }` 得到 19×19×11。

### [春径 · 四隅檐灯](../buildings/shared/props/lighting/haru-beacon/scene.ts) · `@/shared/props/lighting/haru-beacon`

`schematic/春之小径.schematic` · B13 全件 11×23×11，取水平截面。四根砖柱围白石芯。Y=3、4 各有八块金合欢木楼梯。底宽 5 格，Y=6、8、10 依次扩成 7、9、11 格。四角上翘，尖刹高至 Y=22。

把砖柱、灯芯和逐格外挑的檐托分开，改成能透光的灯身。以瓦宽反推收坡与翘角，既能缩成台灯，也能放大成一对门灯。灯底中心 Y=0，四面相同。width 为含翘角的奇数宽度 9–19，height 控制灯身 5–24。tone=0 朱檐绢灯，tone=1 铜檐玉灯。beaconPlan 返回含刹总高 height。

默认 11×23×11。传入 `{ width: 17, height: 10, tone: 1 }` 得到 17×29×17。

### [子午 · 仰角望远镜](../buildings/shared/props/decor/meridian-scope/scene.ts) · `@/shared/props/decor/meridian-scope`

`schem/行星宝库.schem` · B2 全景，沿 X=41 量取斜镜筒。在 Z=46，镜筒青陶的水平跨度是 X=39–43。到 Z=60 扩成 35–47，再到 Z=66 扩成 34–48。白玻璃镜片嵌在高处，横跨 13 格。

沿仰角定义镜轴，镜管向前逐段放宽，四道铜箍收边。耳轴把它接到叉形镜架，短目镜的离地高度随仰角自动修正。台座中心 Y=0，朝 +Z 仰起。length 取 17–59，angle 取 12–72 度，radius 为 3 到镜长的四分之一。tone=1 换木筒银边。scopePlan 的 north、south 是前后预留边界，pivot 是转轴高度。

默认 21×38×34。传入 `{ length: 23, angle: 24, radius: 4, tone: 1 }` 得到 15×22×24。

### [子午 · 垂珠星轨仪](../buildings/shared/props/decor/meridian-orbit/scene.ts) · `@/shared/props/decor/meridian-orbit`

`schematic/阿曼-不朽之地.schematic` · B17 高塔上部 [0,80,0,86,202,90)。弧顶沿对角线排出一串大小不同的木星，下方接垂珠。Y=191 的云杉木剖面从 X、Z 的 51 延伸到 67，到 Y=200 只剩 55 到 63。

只取星列和垂珠，缩成一座厅内陈设。用直立的子午圈交叠倾斜的黄道，透光的日轮挂在交心，星体沿斜轨等角度排开。台座中心 Y=0，radius 为轨道半径 7–20，tilt 为 12–50 度，stars 取 3–7，tone=1 换铜木。orbitPlan 返回球心标高 center、总高和各颗星的位置。轨道外还要给星体留 4 格。

默认 27×33×28。传入 `{ radius: 17, tilt: 18, tone: 1, stars: 7 }` 得到 38×43×39。

### [日轮 · 翼角垂楣](../buildings/shared/parts/stone-arch/relic-lintel/scene.ts) · `@/shared/parts/stone-arch/relic-lintel`

`schem/黄金骷髅神殿.schem` · B21 全件 95×58×20，取门楣 x=0–94、y=27–57。中轴 x=47 的面具与冠顶合计深 17 格，侧翼 x=0–18 的双角饰只占 z=11–15。每侧由一对角、两枚镶嵌和两束垂饰组成。

把翼角、镶宝和两束吊灯挂在梁端，用可延长的纹带连接中央面具。换高冠时，回钩变成上扬羽翼，内侧灯串同步收短。沿 X 架在两柱上，正面朝 +Z，原点在承托面中央，柱轴取 ±lintelPlan().post。span 取奇数 29–71，含翼总宽加 26，中央下探 2 格。drop 3–16，crown 0 回钩、1 高冠，tone 0 金、1 铜、2 象牙红。

默认 63×21×10。传入 `{ span: 57, drop: 13, tone: 1, crown: 1 }` 得到 83×31×10。

### [星环 · 涡轮灯窗](../buildings/shared/parts/special/flux-iris/scene.ts) · `@/shared/parts/special/flux-iris`

`schematic/赛博朋克城.schematic` · B189 全件，局部 (0,0,0) 至 (18,18,7)，19×19×8。背板 89 格海晶灯与次层 89 格黄色玻璃重合，前置八根辐条，银白内圈与黄边分层伸出。

按半径分出灯盘、内圈和机壳，厚度控制叶片与前圈的错位。大口径逐渐增加叶片后掠角，拆掉叶片也能当舷窗。锚点在背板中央格，向 +Z 伸出。diameter 取奇数 13–49，depth 6–19，blades 0–12，tone 0 黄、1 蓝、2 红。irisPlan 返回实际尺寸。

默认 19×19×8。传入 `{ diameter: 35, depth: 12, blades: 10, tone: 1 }` 得到 35×35×12。

### [拓翼 · 分舱机库](../buildings/shared/architecture/modern/flux-hangar/scene.ts) · `@/shared/architecture/modern/flux-hangar`

`litematic/[二创盒子君]心灵终结-命运科技机库.litematic` · B1 全件 439×138×244，门面 x=2、y=25，侧肋 x=163–301。八扇磨光安山岩面板各宽 23 格，留 1 格黑缝。中段四道蓝肋的中心依次相隔 46 格。

门宽决定八扇分缝与斜肩高度，机身按跨距排肋，平甲板按净长容纳翻转朝上的星环灯窗。后门封闭，前门可开启。锚点在地板中央格，前门朝 +Z。span 取奇数 33–93，bays 1–10，open 0 关、1 开，tone 0 蓝、1 橙、2 青，vents 0–4。hangarPlan 返回尺寸、门净高和风机中心。

默认 49×28×85。传入 `{ span: 65, bays: 6, vents: 2, tone: 1, open: 0 }` 得到 65×44×127。
