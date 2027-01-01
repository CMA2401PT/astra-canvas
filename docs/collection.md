# 拾构 · 卷二

[建筑](#建筑) · [构件](#构件) · [陈设](#陈设) · [主题地标](#主题地标) · [按原地图反查两卷](collection-sources.md)

先定场景的轮廓、动线和视线，再挑合适的细节。可以用整栋建筑占一个地块，给自己设计的墙面和屋顶装构件，最后在转角、檐下、室内放陈设。主题地标另列，便于先试远处的天际线。36 件都能单独导出，运行时无需打开原地图。

```sh
./astra-canvas list "@/shared" --search "层羽"
./astra-canvas files "@/shared/landmarks/fantasy/seraph-vigil"
./astra-canvas export "@/shared/architecture/classical/seraph-arch" --param width=25 --param glass=1 --out out/star-window.schem
./astra-canvas render "@/projects/showcase/celestial-hall" --camera hall --mode java --out out/hall.png
./astra-canvas export "@/projects/showcase/celestial-hall" --param night=1 --out out/dusk.schem
./astra-canvas export "@/projects/showcase/waterfront-atelier" --out out/dock.schem
```

## 先试一段可以延长的索道

从[滑雪场的吊椅站](../buildings/shared/parts/special/glade-lift/scene.ts)只取站房、双索和吊椅。下一跨沿 +Z 走，起点的高度和距离由上一跨确定。`station=2` 省掉已有的塔架。换一次 `run` 或 `rise`，连作两跨，观察接缝。

```ts
import { defineBuilding } from "astra-canvas"
import lift, { liftPlan } from "@/shared/parts/special/glade-lift"

export default defineBuilding({
  name: "林间换乘",
  params: { run: 34, rise: 9 },
  build({ params, place }) {
    const { run, rise } = liftPlan(params)
    return [
      place("lower", lift, { params }),
      place("upper", lift, {
        params: { station: 2, run: 25, rise: 4 },
        transform: { translate: [0, rise, run] },
      }),
    ]
  },
})
```

## 把不同地图的细节放进一件新作品

- [灯市渡](../buildings/projects/showcase/waterfront-atelier/scene.ts)把《熔岩骨龙》的桥亭和流苏灯冠、《连结城镇》的旅馆、《天堂门》的曲桥、《天空之境》的花灯放在同一对渡口。两岸石面在 Y=7 和 9，桥端坐标是 `(−14,7,11)` 和 `(14,9,11)`。桥弯向外侧，摊位留在转弯前。两端台阶各自通向 Y=3 的小船台。水面用静态玻璃表现。成品为 81×57×58 格。
- [暮星门](../buildings/projects/showcase/celestial-hall/scene.ts)的八角门殿独立设计。殿顶与像底共用 Y=53，四角各有一盏棱晶供灯。吊炉从 Y=48 向下垂，灯盘从 Y=7 向上托，二者对准天使。白昼守望像为 205×229×125 格，`night=1` 切到执剑像和红铜门殿，为 203×228×125 格。
- [双环游龙](../buildings/shared/landmarks/fantasy/wyrm-orbit/scene.ts)和[托松木龙](../buildings/shared/landmarks/fantasy/wyrm-grove/scene.ts)共用[后颈定位的龙首](../buildings/shared/parts/special/wyrm-mouth/scene.ts)。一条按手绘脊线在空中回旋，一条从树池拱起，用龙背托住树冠。可以把龙首单独装上屋脊，先用 `mouthPlan` 算出下颌底线。

## 换翼与换装

人物面容、手势和衣褶保留了原作者的雕刻。这四份 `model.schem` 都只保留人物主体，裁开旧翼，卸下战天使的发光剑刃，补齐仅棱角相接的薄片。每个主体保持固定比例。`vigilPlan` 给出肩部高度和背部位置。四个肩背连接点按姿态校准，长翼、剑、台座由代码构造。下表坐标相对于像座中心，未计台高 `rise`。

| pose | 来源分件 | 人物模型 | 翼根 X, Y, Z | 试放参数 |
| --- | --- | --- | --- | --- |
| 0 捧盏 | ANGEL04-163 B1 | `oracle` | 0, 117, −7 | `reach=86 fold=1 sweep=-14 tone=1` |
| 1 垂绶 | AngelSTv7-164 B1 | `vow` | 0, 105, −9 | `reach=83 fold=2 sweep=-15 tone=3` |
| 2 守望 | AngelSTv18-160 B1 | `vigil` | 0, 106, −6 | 默认参数 |
| 3 执剑 | WarAngelST160 B1 | `war` | 0, 110, −12 | `reach=105 fold=1 sweep=8 tone=2 rise=14 length=92` |

把同组长翼移到[抱翼尖拱](../buildings/shared/architecture/classical/seraph-arch/scene.ts)上，翼根由拱高决定。若只想给窗楣加单侧羽饰，直接放 `@/shared/parts/special/seraph-wings`，用 `side=-1` 或 `side=1`。两把独立仪剑的握心在执剑像 `(±29, 70+rise, 1)`。

## 读图与定位

`B` 编号及取样坐标来自 astra-analysis 的建筑分件。原作的尺寸描述取样范围。下面每件的默认与变体尺寸是 Java 投影实际占用的 X×Y×Z 格数，`min` 为其左下后角在素材局部空间中的坐标。将 `min` 加到放置点就得到未旋转的最小坐标。先确认桥面、吊点、后颈等锚点，再为两侧出挑、下垂物和屋檐留空。

将 `@/shared/` 与每节的英文名拼在一起即可导入。把变体参数传给 `place` 的 `params`。有单列 `seed` 时将它与 `params` 并列。所有例子均可继续改参数。

## 建筑

### [白鹭 · 双山墙旅馆](../buildings/shared/architecture/classical/arc-mansard/scene.ts) · `arc-mansard`

《连结城镇》B10 全件 69×139×99，正立面和 X=6 纵剖。X=6 的白玻璃窗自 Y=26 起每七格出现，顶上一排蓝玻璃。朝街的两道山墙围绕 X=11.5 和 53.5 对称，深青色顶层压在红砂岩客房上。

墙体中间与两翼向外鼓出，保留七格层高与蓝玻璃横楣。把两侧山墙改造成金边钟盘，补上门厅、柜台、带过道的客房和固定梯井。首层入口向 +Z，地面 Y=0。bays 取奇数 5 到 11，depth 取 17、27、37，含檐总深多 8 格，floors 控制客房层数 2 到 8，tone=1 换白墙铜顶。hotelPlan 返回尺寸，−Z 一侧有木梯。

- 默认 `43×69×25`，`min (-21, 0, -12)`
- 变体 `63×53×35`，`min (-31, 0, -17)`，`{ bays: 11, depth: 27, floors: 2, tone: 1 }`

### [红线 · 双翼候车厅](../buildings/shared/architecture/modern/metro-depot/scene.ts) · `metro-depot`

《地铁图》B1 主楼 86×18×61，取 y=4–21。红陶墙夹在 y=4、10、16 三道青灰色楼板之间。进站庭院腹部横跨 x=33–52，前端收至 x=36–49，左侧另加一层。

两翼沿月台伸出，翼端转折内收，进站路径对准穿堂。加深门廊，布置候车凳和售票台，左翼加高出钟楼。锚点在地板中心，前庭朝 +Z。bays 2–7 调整两翼进深，court 为奇数 11–27，翼端净口比前庭窄 4 格，室内留五格宽三格高的贯通线，tower 0 平顶、1 加钟楼，tone 0 砖红、1 奶白。

- 默认 `41×30×37`，`min (-20, 0, -18)`
- 变体 `47×15×47`，`min (-23, 0, -23)`，`{ bays: 5, court: 21, tower: 0, tone: 1 }`

### [星扉 · 抱翼尖拱](../buildings/shared/architecture/classical/seraph-arch/scene.ts) · `seraph-arch`

《AngelWingsNPv3-74》B1 全件 81×74×48，正面在 +Z。中轴 X=40，Y=35 处门心薄至 Z=10 的一格，Y=70 处羽根已前伸至 Z=26–43。NBT 与 Schem 的分件相同，Litematic 的局部装饰略有差别。

用层羽长翼托住双心尖拱。白石柱束、金边、地面星纹共用一条中轴，打开后是通道，嵌入玻璃后可以作祭坛背景。地面 Y=0，width 为净宽 11–35 的奇数，height 为起拱高度 16–48。fold 和 tone 与长翼相同。glass=0 留空，1 加彩玻。archPlan().root 为翼根标高。

- 默认 `99×73×32`，`min (-49, 0, -8)`
- 变体 `149×112×31`，`min (-74, 0, -22)`，`{ width: 25, height: 35, fold: 1, glass: 1, tone: 2 }`

### [炉湾 · 双烟囱工坊](../buildings/shared/architecture/classical/arc-foundry/scene.ts) · `arc-foundry`

《四结构岛屿（中式-中世纪-蒸汽朋克）》B4 全件 58×92×44，取 Y=53 到 90 的双管和出挑木臂。两座烟囱沿对角线错开，中心约在 (31,25) 与 (43,14)。第一座在 Y=67 到 73 围黄玻璃，第二座保留灰色管箍。Y=77 以上用黑灰玻璃模拟烟气。

把烟囱向下接入两座独立火炉，保留黄晶护圈和两种风帽。工坊外挑一臂带吊篮，烟气可以整组关闭。大门朝 +Z，地坪 Y=0，−X 一侧留八格给吊篮。bays 取 4 到 6，height 控制墙高 10 到 21。大门中央三格净高为墙高减二，两边各一格再矮一格。steam=0 熄烟，tone=1 为白墙砖瓦。foundryPlan 返回带吊臂的尺寸。

- 默认 `41×43×27`，`min (-23, 0, -13)`
- 变体 `47×42×33`，`min (-26, 0, -16)`，`{ bays: 6, height: 15, steam: 0, tone: 1 }`

### [泽畔 · 药草小屋](../buildings/shared/architecture/folk/glade-cottage/scene.ts) · `glade-cottage`

《原版生存区域1000x1000》B1 全件 9×7×7，取 Y=1–4 层木柱与门廊。四根原木落在 X=1、6 和 Z=1、5，首层从柱轴多挑两格。楼梯斜边包住 Y=4 平顶，窗下有工作台、炼药锅与红蘑菇盆。

把前檐拆成两根挑梁和灯架，门前留出三格宽的连续地板。屋面按到檐边的距离逐圈退台，屋顶药草床与炉烟囱跟着内圈移动。+Z 朝门，width、depth 为墙体宽深的奇数格，分别取 7–17 与 5–17。stilts 为 1–8 格柱高，pitch 选 0–2 圈坡檐，tone=1 换铜檐浅木。cottagePlan 给出入口 front 和地板标高 stilts。

- 默认 `11×11×10`，`min (-5, 0, -4)`
- 变体 `17×14×14`，`min (-8, 0, -6)`，`{ width: 15, depth: 11, stilts: 4, pitch: 2, tone: 1 }`

### [飞烬 · 银脊桥亭](../buildings/shared/architecture/folk/pyre-wayhouse/scene.ts) · `pyre-wayhouse`

《熔岩骨龙—熔火之镜》图中为 B18，另核对 B21 的完整亭身。两座亭都取 8×16 的柱网，Y=0 的四柱中心分别落在 X=9、17 与 Z=9、25 的交点。B21 的白檐顶盖 27×35 格。

沿桥长增加开间，共用中柱和一条长脊。以半砖画弯坡，在侧面接挑灯，为原本悬空的桥亭补上可步行的桥面。原点在桥面中央格，通道沿 Z，bays 为 1–5 间，span 为 8–20 偶数柱距，height 控制梁高 12–32，tone=1 换碧瓦，lanterns=0 收灯。桥面长 16×bays+5，檐口另有出挑。

- 默认 `27×42×51`，`min (-13, 0, -25)`
- 变体 `35×42×35`，`min (-17, 0, -17)`，`{ bays: 1, height: 14, span: 16, tone: 1, lanterns: 0 }`

### [霜杉 · 折撑瞭望台](../buildings/shared/architecture/folk/metro-lookout/scene.ts) · `metro-lookout`

《阿巴拉契亚战役》B19 主塔 x=0–11、z=2–13，取 y=11–52。木架从 8 格收至 6 格，外挑 12 格的站台落在 y=41，围栏与屋檐相隔三格，内侧留通往上层的梯井。

层间用木撑画交错菱形，顶层挑出绕行平台，护栏包住削角，中央梯向上穿过站台。可换积雪坡顶或明亮的铜皮屋面。锚点在四桩之间的地面，入口朝 +Z。stages 1–6，span 取奇数 7–13，snow 0 铜顶、1 雪顶。lookoutPlan 给出平台高 deck 和梯轴。

- 默认 `13×46×13`，`min (-6, 0, -6)`
- 变体 `15×75×15`，`min (-7, 0, -7)`，`{ stages: 5, span: 11, snow: 0 }`

### [流商 · 卷云乐台](../buildings/shared/architecture/chinese/arc-zither/scene.ts) · `arc-zither`

《天宫PVP》B3 全件 34×44×59，从 X=19 观察卷脊剖面。白柱落在 X=10、29 与 Z=7、47 一带。深色砖瓦收在 Y=34，Y=39 到 43 的丛林木向两头卷起，中央嵌白雪，柱头用音符盒。

把长边转向街面，保留四柱和悬空卷云脊。屋檐提角，琴案、坐榻、吊灯另设在开敞小台上。台面 Y=0，朝 +Z，柱位为 (±a,±b)。width 含檐宽 25 到 49，depth 含檐深 15 到 27，均取奇数。height 为 7 到 17，tone=1 换青瓦桦木。daisPlan 返回柱位和总尺寸。

- 默认 `35×28×21`，`min (-17, 0, -10)`
- 变体 `49×23×15`，`min (-24, 0, -7)`，`{ width: 49, depth: 15, height: 7, tone: 1 }`

### [鹿径 · 拼布营帐](../buildings/shared/architecture/folk/glade-tent/scene.ts) · `glade-tent`

《natural-studio-2022-森林-RPGC》B1 全件 11×9×9，取 X=5 脊线和 Y=2、5 横剖。两根云杉栅杆在 X=5、Z=2 和 7。帐面用了红、棕、灰羊毛各 54、50、39 格，斜边还压着九段激活铁轨，门边摆着花盆与锅。

跨距决定帐面的收坡，支点之间垂下一格，沿每道布缝编出菱纹。把正中帐杆拆成两根门柱，留出三格宽的通道，前厅可加一片带穗挑篷。地垫 Y=0，入口朝 +Z。width 取 11–23 的奇数，bays 取 1–5，每间深六格。rise 控制 7–16 格的脊高，porch=1 加门篷，tone 选 0 猩红、1 野绿、2 蓝白。tentPlan 给出帐口 b 与篷口 front。

- 默认 `15×9×9`，`min (-7, 0, -4)`
- 变体 `21×13×25`，`min (-10, 0, -10)`，`{ width: 17, bays: 3, rise: 12, tone: 1, porch: 1 }`

## 构件

### [照关 · 三门重脊牌楼](../buildings/shared/parts/chinese/arc-paifang/scene.ts) · `arc-paifang`

《回程桥 令人叹为观止的分层创作》B23 全件 20×79×119，沿 Y=20 取柱位。四根朱柱的柱心依次在 Z=14、39、79、104，每根横宽五格、进深七格。中间开间宽四十格，两侧各二十五格，额枋和屋脊都分两级。

保留中高侧低的比例和亮色嵌条，按轴距重排云纹额枋、透空短柱及滴水瓦。由两侧檐向上再挑一道中央短脊。朝 ±Z 通行，路面 Y=0。span 控制中柱轴距，取偶数 14 到 34，side 取 9 到 19，height 为中门额枋标高 16 到 35。tone=1 换青釉。paifangPlan 返回柱位 a、b。

- 默认 `59×43×13`，`min (-29, 0, -6)`
- 变体 `61×38×13`，`min (-30, 0, -6)`，`{ span: 30, side: 9, height: 18, tone: 1 }`

### [浸蓝 · 蝠翼门冠](../buildings/shared/parts/special/metro-wings/scene.ts) · `metro-wings`

《JG185》B1 全件 267×184×348，取左翼 x=0–84 的 y 轴截面。翼缘从 y=75 的 x=7 移到 y=120 的 x=1，再收回 y=150 的 x=13。z=225 截到 36 格青金石、25 格品红陶及 36 格地狱岩与红砖。

把青蓝骨架与暖红翼膜的明暗交界提炼成门楼双翼。每段翼骨从肩部向外放射，膜面在两骨间凹成弧，翼梢回弯。中央底座架在门梁上，面朝 +Z。reach 14–40 控制单翼长度，lift 7–25 控制扬高，fingers 3–6 调整翼骨，tone 0 蓝红、1 金紫、2 绿白。

- 默认 `55×25×11`，`min (-27, 0, -5)`
- 变体 `65×30×11`，`min (-32, 0, -5)`，`{ reach: 32, lift: 22, fingers: 5, tone: 1 }`

### [花信 · 曲阶花桥](../buildings/shared/parts/stone-arch/arc-promenade/scene.ts) · `arc-promenade`

《天堂门》B5 全件 57×49×45，取阶面与花座。浅砂岩台阶下面托一层紫陶。两组红花分别跨 X=6–12 与 31–37，白花高至 Y=48，海晶灯藏在花心和花台里。

让每半阶沿曲线移位，花台交替探向桥外。双生红花与高白花随跨度增减，桥下再垂一串灯。既可架平桥也能接入高台。两端在 X=±l、Z=0，左端路面 Y=0，右端 Y=rise。length 取奇数 25 到 73，width 取奇数 7 到 15，rise 为 0 到 l，bend 可正负，绝对值不超过 l/2。tone=1 换蓝花。promenadePlan 的 path 列出各阶坐标。

- 默认 `43×28×23`，`min (-21, -5, -6)`
- 变体 `61×25×30`，`min (-30, -5, -22)`，`{ length: 61, width: 11, bend: -13, rise: 4, tone: 1 }`

### [朝祷 · 露钟亭](../buildings/shared/parts/stone-arch/arc-belfry/scene.ts) · `arc-belfry`

《普拉瓦尼亚》B7 局部 [17,18,16,26,29,25)，取朝西的一座角亭。角亭围绕 X=21、Z=20。Y=21 到 23 每层四根砂岩柱配八条栅栏，Y=26 到 28 每层砖半阶从 21 收到 13、5。

按半径重算屋檐和四角细柱，补入开口的铜钟、钟轭与钟舌。可置于教堂翼楼或长廊尽头。底层 Y=0，四面透空。radius 取 4 到 8，height 为支架高度，从 radius+5 到 19，tone=1 换石英柱青瓦金钟。belfryPlan 的 lip 为钟口标高。

- 默认 `11×20×11`，`min (-5, 0, -5)`
- 变体 `15×25×15`，`min (-7, 0, -7)`，`{ radius: 7, height: 14, tone: 1 }`

### [镇垒 · 提栅闸楼](../buildings/shared/parts/stone-arch/arc-grille/scene.ts) · `arc-grille`

《监狱风云类主城》B14 全件 27×48×18，量取门柱和上檐。X=2–3、23–24 两组高柱夹着 X=8–18 的暗芯板。深木枋在 Y=34、37 分层，灰瓦收至 Y=47 的十一格短脊。

把暗色芯板换成能按高度收进门楣的铁栅。保留两道深木枋，左右配导槽、铜绞轮和吊链。地面 Y=0，沿 ±Z 通行。span 为奇数净跨 9 到 23，height 为 11 到 27，lift 为栅下净高 0 到 height−1，调到 0 落栅。tone=1 换青釉瓦。grillePlan 返回尺寸。

- 默认 `25×29×13`，`min (-12, 0, -6)`
- 变体 `33×27×13`，`min (-16, 0, -6)`，`{ span: 21, height: 15, lift: 0, tone: 1 }`

### [霜翎 · 层羽长翼](../buildings/shared/parts/special/seraph-wings/scene.ts) · `seraph-wings`

《AngelSTv7-164》STv7 B1 全件，另看 STv18 的侧向飞羽与翼门的前掠。STv7 的羽尖在 Y=152 仍伸到 X=4 和 156，下垂的长羽延至 Y=44。STv18 的外缘在 Y=108 横跨 X=9–154。

绘出三组羽轴，飞羽弯曲，覆羽填进相邻主羽的空隙。两翼可分别放置，肩羽、羽尖与描金沿轴线变化。原点为翼根，朝 +Z。reach 取 24–115 控制单侧展幅，sweep 在 ±42% 展幅内前掠。fold 为 0 上扬、1 扇展、2 收拢，side 为 0 双翼、−1 左、1 右。tone 取 0–3。

- 默认 `165×109×20`，`min (-82, -53, -12)`
- 变体 `101×64×38`，`min (-50, -42, -3)`，`{ reach: 50, fold: 2, sweep: 14, tone: 1 }`

### [衔珠 · 脊兽龙首](../buildings/shared/parts/special/wyrm-mouth/scene.ts) · `wyrm-mouth`

《DragonHeadV03-93》B1 全件 88×92×88，沿鼻梁量前后错位。中线附近，上颌在 Y=44 伸至 Z=87，下颌在 Y=28 只到 Z=76。双角在顶端向后收，Y=84 落在 Z=27–36。

以颈后为安装点，单独构造前挑的吻部、开合的下颌、眼窝、獠牙和曲角。侧鬃和长须朝外张开。可以嵌上明珠，或缩到飞龙和树龙的比例。安装点在后颈，鼻端朝 +Z。radius 取 7–21，gape 取 2 到半径加 2，间隙至 5 格才容纳明珠。pearl、whiskers 取 0 关闭，tone 为 0 青石、1 碧鳞、2 木雕。mouthPlan 返回下颌底线 chin 和鼻端 nose。

- 默认 `55×45×43`，`min (-27, -20, -13)`
- 变体 `77×65×59`，`min (-38, -30, -18)`，`{ radius: 17, gape: 12, tone: 1, whiskers: 1 }`

### [雪线 · 双索吊椅站](../buildings/shared/parts/special/glade-lift/scene.ts) · `glade-lift`

《滑雪场》B26 全件 25×28×70，取 Z=11 站房剖面、Z=48 和 52 吊椅。雪拱在 Y=8–14 包住三层黑色玻璃，Z=48 和 52 各有三格并排的地狱砖座椅，两端夹铁活板门。主支柱在 X=5、Z=53。

用同一条升高的索线控制托轮、支架与吊杆。两侧三人椅按跨长自动错位，座面保持水平。雪顶、深色玻璃带和两列候车椅都可随站头收起。沿 +Z 出站。run 取 15–60 格，rise 控制升高且不超过跨长一半。gauge 为 4–7 格半轨距，tone=1 换蓝边。station=0 仅留双塔，station=2 只加下一跨，平移 (0, rise, run) 后接前段。liftPlan 返回 cable、rear 与 front。

- 默认 `13×16×45`，`min (-6, 0, -18)`
- 变体 `15×23×42`，`min (-7, 0, -2)`，`{ run: 37, rise: 12, gauge: 5, tone: 1, station: 0 }`

### [鸦阁 · 四尖拱塔冠](../buildings/shared/parts/stone-arch/glade-spire/scene.ts) · `glade-spire`

《君士坦丁岛-万圣节大厅》B1 局部 X=24–38、Y=51–71、Z=10–22，中心轴 X=31、Z=16。Y=63 的四向木山尖伸至 X=26、36 和 Z=11、21。Y=69 地狱砖叠环的轴距收至三格，顶部两层又换成深色橡木。

按四面共用的剖面抬起尖山墙，两层挑肩在转角合拢。内嵌琥珀玻璃和发光石，顶心可保留矮烟冠，也能升成向 +X 弯曲的尖帽。放在屋顶或塔身中央，Y=0 为底板。radius 取 5–10，wall 取 5–13，curl=1 加歪顶，tone=1 换石灰墙与铜绿檐。spirePlan 返回底板半宽 base、山尖 peak 与总高 height。

- 默认 `11×20×11`，`min (-5, 0, -5)`
- 变体 `17×42×17`，`min (-8, 0, -8)`，`{ radius: 8, wall: 10, tone: 1, curl: 1 }`

### [水镜 · 悬环采光顶](../buildings/shared/parts/special/metro-halo/scene.ts) · `metro-halo`

《弹丸论破 V3 - 终极学院》B9 冠部 x=0–64、y=44–59、z=0–64。冠心在 x=z=32。y=50 处整圈交织青、白、浅蓝玻璃与石边，内侧直径从 29 格收至 11 格，海晶灯从底层照亮中央。

把玻璃环分作等角花瓣，瓣间石肋连住内外两圈，内鼓逐层收成透光宝顶。穹顶和环带的半径可独立调整。锚点在内圈支座中央。radius 10–33，hub 4–16，rays 4–24，tone 0 蓝、1 粉、2 琥珀。haloPlan 给出内环和高度。

- 默认 `35×11×35`，`min (-17, 0, -17)`
- 变体 `49×15×49`，`min (-24, 0, -24)`，`{ radius: 24, hub: 13, rays: 16, tone: 1 }`

### [苔钟 · 砖石尖塔](../buildings/shared/parts/stone-arch/metro-spire/scene.ts) · `metro-spire`

《辐射区：废城》B7 尖塔 x=15–29、y=31–92、z=12–27。塔身中轴落在 x=22、z=20。砖墙从 13 格收到约 7 格，47 和 53 层可见安山岩楼板，石墙接铁杆组成细尖顶。

抽出砖塔作为屋顶或转角构件，底层对开，梯井穿过楼板。逐层排拱窗，砖柱外贴垂藤，种子改变藤蔓的起点和长度。底板中央为锚点。width 是含檐奇数宽 15–25，stages 1–5，spire 3–15，growth 0–100，tone 0 红砖、1 浅石。

- 默认 `15×57×15`，`min (-7, 0, -7)`
- 变体 `21×45×21`，`min (-10, 0, -10)`，`{ width: 21, stages: 2, spire: 6, growth: 18, tone: 1 }`，`seed=44`

## 陈设

### [云樱 · 琉璃花灯](../buildings/shared/props/lighting/glade-glassblossom/scene.ts) · `glade-glassblossom`

《天空之境BYmccaca》B24 全件 15×19×14，取 Z=7 枝干纵剖。X=8、Z=7 的五格桦木座从 Y=0 起，细橡木栅过渡到金合欢树枝。粉白两色玻璃分布在 Y=11–18，形成透光花冠。

将木座缩为一座铜环花器。花枝从同一根心轴伸出，每朵灯在枝梢围着灯芯开成四瓣，边缘逐格上翻，副枝交错压低，四角另垂穗灯。底座中心在原点。stem 取 6–20，petal 是 2–5 格花瓣半径，reach 是枝梢到主轴的水平距离，最短为花瓣半径加一。full=1 加四枝，tone 选 0 粉、1 青、2 金。blossomPlan 返回总宽深与花顶高度。

- 默认 `17×17×17`，`min (-8, 0, -8)`
- 变体 `27×24×27`，`min (-13, 0, -13)`，`{ stem: 16, petal: 4, reach: 9, full: 1, tone: 1 }`

### [灯会 · 系礼彩球](../buildings/shared/props/decor/glade-balloon/scene.ts) · `glade-balloon`

《万圣风格pvp》B41 全件 15×33×15，取 X=7 正中纵剖。白玻璃系绳从 Y=0 延至 14，红玻璃球腹在 Y=23–27 宽 15 格，向上很快收成五格顶，向下逐层变细。

按上下两段弧线把实心玻璃改成带星纹的透光球壳，用交错的白玻璃连接底部礼盒。横向偏移决定细绳的弯折，选三球时副球错开高度。礼盒落在原点。radius 取 4–12，tether 为 6–29 格系绳，drift 控制沿 X 的偏移，bunch=1 系三只，tone 选 0 红、1 金、2 蓝、3 紫。balloonPlan 返回占地左右界 west、east。

- 默认 `18×35×15`，`min (-3, 0, -7)`
- 变体 `43×47×19`，`min (-25, 0, -9)`，`{ radius: 9, tether: 20, bunch: 1, drift: -4, tone: 2 }`

### [曙光 · 双锋仪剑](../buildings/shared/props/decor/seraph-blade/scene.ts) · `seraph-blade`

《WarAngelST160》B1 右手至剑尖，量取明亮的菌光体。从 Y=67 到 34，右侧刃线从 X=113–115、Z=49–52 移到 X=155–156、Z=109–111。

以握心为轴，护手向刃端回勾，金线包住灯芯。可以交叉成纹章、垂挂在大门上，也能装回执剑像。length 取 22–115，width 取奇数 5–15，短剑按比例收窄。lean 从朝上 0° 到朝下 180°，yaw 从 +Z 向 +X 转。tone 取 0 银、1 火、2 玄铁。bladePlan().tip 返回相对握心的尖端。

- 默认 `35×70×27`，`min (-8, -14, -13)`
- 变体 `68×65×50`，`min (-54, -13, -11)`，`{ length: 82, width: 11, lean: 53, yaw: -55, tone: 1 }`

### [焰核 · 棱晶供灯](../buildings/shared/props/lighting/arc-crystal/scene.ts) · `arc-crystal`

《地狱之塔 (史上最高塔2200x384x2000)》B12 全件 30×60×29，对比 Y=0、4、31、59。黑石座与晶尖之间留三格空隙。晶体在 Y=4 仅三格，到 Y=31 扩为 639 格，顶端重心向 X 正向和 Z 负向偏移。红玻璃围着绯红菌核。

将漂浮棱晶缩成厅内陈设。用透明托柱接回八角座，另加四盏弯爪小灯，沿切面埋入异色晶脉。底座中心 Y=0。radius 为 3 到 12，height 控制晶体高度，下限为 2×radius+4，上限 48。tone=1 换冰蓝，crystalPlan 返回含底座尺寸。

- 默认 `17×28×17`，`min (-8, 0, -8)`
- 变体 `25×36×25`，`min (-12, 0, -12)`，`{ radius: 10, height: 31, tone: 1 }`

### [雨弦 · 拱门水庭](../buildings/shared/props/decor/arc-halo/scene.ts) · `arc-halo`

《巴洛克城市》B12 全件 25×30×33，沿 X=21 与 Z=16 取剖面。铁拱顶部在 Y=29。其下挂 75 片浅蓝玻璃，中央蓝玻璃从 X=1 到 17 每前进四格升一级。

把铁拱和蓝玻璃坡道变成镜池陈设，裹一层贝母嵌线，弧内按波长错落垂珠，加两道对称挑出的水舌。水面全部用玻璃，不会外流。池底中心 Y=0，跌水朝 +Z。radius 为 7 到 18，length 取奇数 13 到 33，height 在 radius+3 与 2×radius+2 之间，tone=1 换铜拱碧水。haloPlan 返回含池沿尺寸。

- 默认 `27×23×21`，`min (-13, 0, -10)`
- 变体 `23×20×29`，`min (-11, 0, -14)`，`{ radius: 9, length: 29, height: 19, tone: 1 }`

### [烬树 · 流苏灯冠](../buildings/shared/props/lighting/pyre-canopy/scene.ts) · `pyre-canopy`

《熔岩骨龙—熔火之镜》B6 局部树簇，高 55 格。这棵熔岩树用了 859 格红陶、388 格岩浆块和 197 格红玻璃板。Y=22 只有 37 格，Y=44 的红冠扩到 150 格。

以细高灯柱替代树干，沿螺旋错开扁平花冠，把原作垂线收成灯穗。换种子能让沿街灯树的枝冠朝向不同。底座中心，height 取 16–64，spread 取 6–20，crowns 取 2–9，tone=1 换雪绿，drop=0 收灯。canopyPlan(seed, params) 给出每个冠心。

- 默认 `25×38×24`，`min (-15, 0, -8)`
- 变体 `45×53×37`，`min (-23, 0, -13)`，`{ height: 46, crowns: 7, spread: 18, tone: 1 }`

### [炽链 · 悬火炉](../buildings/shared/props/lighting/metro-censer/scene.ts) · `metro-censer`

《MON185》B1 全件 181×186×151，取 x=85–109、y=25–105 的两根垂链。其中一根从 y=25 的 z=49–53 斜移到 y=105 的 z=62–65。暗色链身掺浅灰高光，红到亮橙的渐变集中在躯干与尾尖。

把斜向垂链收束到吊点，链环轮流转向，包住下方的镂空炉笼。炉心从赤色过渡到亮黄，改配色能换成寒焰。原点贴天花中央，向 -Y 垂挂。radius 4–10 控制炉口，links 2–7 调整垂链，tone 0 熔岩、1 冰、2 紫。censerPlan 给出总下垂高度。

- 默认 `15×34×15`，`min (-7, -34, -7)`
- 变体 `21×47×21`，`min (-10, -47, -10)`，`{ radius: 9, links: 5, tone: 1 }`

### [弦光 · 变色灯盘](../buildings/shared/props/lighting/metro-prism/scene.ts) · `metro-prism`

《2B2T 太空女武神 3》B20 全件 9×7×9，局部 y=0–6。两道石英圈分居 y=0、2。3×3 紫色玻璃嵌在黑曜石盘心，每边三根细柱上各托一盏信标，共 12 盏。

把边灯绕着削角的双层盘等距排开，白圈的空隙嵌入透光腰带。延长玻璃芯，边灯能绽开放射状的灯冠。原点是底层中心格，diameter 取奇数 9–29，stem 0–12，tone 0 紫、1 青、2 橙。prismPlan 给出总高与每边灯数。

- 默认 `9×7×9`，`min (-4, 0, -4)`
- 变体 `19×15×19`，`min (-9, 0, -9)`，`{ diameter: 19, stem: 8, tone: 1 }`

## 主题地标

### [守望 · 四相天使像](../buildings/shared/landmarks/fantasy/seraph-vigil/scene.ts) · `seraph-vigil`

《AngelSTv18-160》图为 STv18 B1，另取 ANGEL04、STv7 和 WarAngel 各自的 B1。四种姿态的翼根标高分别在 117、105、106、110 格附近。面部和衣褶最薄处只有一格。战天使左右手分别在中轴两侧约 29 格处。

保留原作精雕的人物，沿肩背剥离旧翼，拆下发光剑刃，补上仅棱边相接的薄片。用四个小型人物模型搭配可调长翼、仪剑和八棱台座。正面朝 +Z，底座中心落地。pose 取 0 捧盏、1 垂绶、2 守望、3 执剑。人物固定尺度，reach 取 54–115，fold 选翼形，sweep 控制前掠，tone 换翼色和基座。rise 取 0–28。执剑时可改 length 或用 blades=0 去剑。

- 默认 `197×180×93`，`min (-98, 0, -46)`
- 变体 `213×193×111`，`min (-106, 0, -42)`，`{ pose: 3, reach: 105, fold: 1, sweep: 8, tone: 2, rise: 14, length: 92 }`

### [菌灯 · 双冠伞塔](../buildings/shared/landmarks/fantasy/glade-flycap/scene.ts) · `glade-flycap`

《神秘蘑菇地》B7 全件 49×42×40，取 Z=17、26 的菌柄与伞缘剖面。主伞沿在 Y=33–35，顶点到 Y=41。右侧另有较小的伞，从 Y=26 收到 32。桦木柄弯向一侧，红陶与蘑菇方块交叠，黏土斑点成簇。

主柄长成偏心曲线，侧柄由半腰分出。每顶伞按自身半径排出两圈不等大的斑点，伞底加放射状菌褶和垂灯。换种子会转动斑点和瓣缘。菌柄根部在 (0,0,0)，radius 取 7–23，stalk 是 11–36 格的主伞沿高度，bud=0 收掉副伞，tone 取 0 红、1 紫、2 青。flycapPlan 给出主伞中心 cx 和占地界线 west、east。

- 默认 `42×29×33`，`min (-20, 0, -16)`
- 变体 `21×20×21`，`min (-10, 0, -10)`，`{ radius: 10, stalk: 15, bud: 0, tone: 1 }`

### [回澜 · 双环游龙](../buildings/shared/landmarks/fantasy/wyrm-orbit/scene.ts) · `wyrm-orbit`

《DRAGAL149》DRAGAL149 B1 全件 290×148×245。盘身一大一小，红鬃沿背线渐收，黄金细环围住前身。Y=84 的龙身最远至 X=285，Y=96 的左右端相距 230 格。原作有 10232 格钻石块。

手绘两道错开的空间回环，沿脊线等距排鳞、分棘、四足与扇尾，颈背穿过金环。头部复用脊兽龙首。修改源码里的 flight 控制点可以另画飞行姿态。悬空使用，原点在龙首后颈。radius 取 7–16，stretch 控制水平伸展 85–150%，lift 控制起伏 70–148%，flip=1 换绕行方向，ring=0 去环，tone 取 0–2。

- 默认 `227×110×175`，`min (-101, -67, -138)`
- 变体 `140×103×127`，`min (-77, -63, -100)`，`{ radius: 8, stretch: 89, lift: 138, flip: 1, tone: 2, ring: 0 }`

### [潮鳞 · 盘龙灯柱](../buildings/shared/landmarks/monument/metro-coil/scene.ts) · `metro-coil`

《城市区块》B2 龙身 y=17–56，蓝色尾环 y=24–30。尾环在 y=26 从 z=19 延至 44，上缘从浅蓝羊毛切为浅蓝混凝土。白色头饰与青色翼骨间点缀紫、白、蓝玻璃。

让一条有彩鳞与冠角的龙衔珠绕柱上升。随圈数计算柱高，鳍片、眼珠和尾尖跟随螺线重排，柱芯保留透光。底座中心格落地，龙头朝 +Z。radius 5–12 调整盘绕半径，turns 1–3 决定圈数，tone 0 蓝紫、1 红金、2 翠绿。

- 默认 `23×37×29`，`min (-11, 0, -11)`
- 变体 `29×63×37`，`min (-14, 0, -14)`，`{ radius: 9, turns: 2, tone: 1 }`

### [渊牙 · 守门兽窟](../buildings/shared/landmarks/fantasy/deep-vault/scene.ts) · `deep-vault`

《WardenNP68》B1 全件 74×69×64，沿口缘和两侧尖角观察。在 Y=22 和 29，正面两列口缘分别落在 X=28–29、44–45。Y=60 的双角仍在 X=12–16、57–61，外面另有三对弯曲触须。

把尖角、眼窝、獠牙和垂苔转成可穿行的拱道，门额中心嵌灯。可放下内栅，双角和侧须随开间一起张开。地面 Y=0，兽面朝 +Z，通道沿 Z。width 为拱洞名义宽度 11–31 的奇数，实际净宽受獠牙影响。depth 为主体深度 15–53，horns 控制每侧 1–4 道触须。gate=1 落栅，tone=1 换砂岩。gate=0 时 vaultPlan 返回中央保守净高 clear。

- 默认 `83×59×40`，`min (-41, 0, -19)`
- 变体 `111×85×41`，`min (-55, 0, -19)`，`{ width: 25, depth: 19, gate: 1, horns: 2, tone: 1 }`

### [苔庭 · 托松木龙](../buildings/shared/landmarks/fantasy/wyrm-grove/scene.ts) · `wyrm-grove`

《ForestDragon128》ForestDragon128 B1 全件 110×127×120。木龙的躯体从地面拱起，在 Y=60 收到 X=31–54。Y=96 以上仍有成片的深色橡树叶，树枝从龙颈后方伸出。

让龙尾回到爪前，弓背托住带垂灯的枝杈，爪间嵌一面池镜。复用游龙的脊线采样和鳞甲，另配木雕龙首。原点在龙颈下方的地面，底盘中心向 +X 偏移 0.36 倍半径，正面朝 +Z。radius 为 7–14，height 控制后颈高度，限制在半径的 5–10 倍。branches 取 3–10，season 为 0 青松、1 樱花、2 积雪，种子改变枝位。

- 默认 `92×99×85`，`min (-47, 0, -51)`
- 变体 `74×76×70`，`min (-40, 0, -43)`，`{ radius: 8, height: 55, season: 1, branches: 9 }`

### [金匣 · 剑脊宝阁](../buildings/shared/landmarks/fantasy/glade-hoard/scene.ts) · `glade-hoard`

《剑与宝箱》B2 全件 19×28×16，取 Z=5 剑身剖面与 Z=8 箱盖剖面。青羊毛和金色陶块围成箱体，砂岩台阶叠出圆盖。石英剑刃在 Z=5、X=10–12 穿过屋脊，Y=21 的护手横跨九格。

弧盖的金箍向下延伸为角柱，居中的锁眼兼作门楣。剑刃、镶宝石的护手与剑首从最高一圈瓦上生长，盖子加宽时仍保持中线。地板 Y=0，锁眼朝 +Z。width、depth 为箱体宽深，奇数 13–29 与 9–19。body 取 7–15，blade 取 4–19，tone=1 黑金红宝石，open=0 封闭宝箱。hoardPlan 给出廊前 front 与屋脊 crest。

- 默认 `17×25×12`，`min (-8, 0, -5)`
- 变体 `27×38×18`，`min (-13, 0, -8)`，`{ width: 25, depth: 15, body: 10, blade: 12, open: 0, tone: 1 }`

### [月面 · 兜帽假面](../buildings/shared/landmarks/monument/metro-masque/scene.ts) · `metro-masque`

《[二创盒子君]心灵终结-尤里雕像(迫真)》B1 全件 21×26×21，面部 y=9–22。洋红罩衣从底部 21 格深的圆座向前收，顶端只余 4 格深。白边环着黄色面孔，粉色颊纹与深色弧线各只占一层。

让外罩顺着椭圆后脑渐收，面盘和眼线依宽高展开，金扣、星纹与衣襟分层。可换表情和配色，窄背版本可以嵌进墙龛。锚点在底座中央格，面向 +Z。width 取奇数 15–37，depth 取奇数 7–29，mood 0 笑、1 眠、2 讶，tone 0 紫、1 靛、2 红。

- 默认 `21×26×17`，`min (-10, 0, -8)`
- 变体 `29×36×9`，`min (-14, 0, -4)`，`{ width: 29, depth: 9, mood: 1, tone: 1 }`
