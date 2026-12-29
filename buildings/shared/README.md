# 共享建筑

可以跨作品使用的建筑直接放在这里，一座建筑一个目录。作品中的优质素材也能在原位共享。用 `./astra-canvas find "中式 城门"` 查询两处，用 `list "@/shared"` 单列当前目录。详见[选材与试放](../../docs/assets.md)。

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [山樱](nature/trees/cherry-tree/scene.ts) | `@/shared/nature/trees/cherry-tree` | `height` 树高，`crown` 树冠比例，`blossom` 花量 |
| [滨水行道树](nature/trees/street-tree/scene.ts) | `@/shared/nature/trees/street-tree` | `height`、`width`、`blossom`，适合沿街成排放置 |
| [山林](nature/trees/grove/scene.ts) | `@/shared/nature/trees/grove` | `width`、`depth`、`density`，用 `relief` 调地势 |
| [潮汐公寓](architecture/modern/apartments/scene.ts) | `@/shared/architecture/modern/apartments` | `width`、`depth`、`floors`，带层叠露台 |
| [帆影办公楼](architecture/modern/office/scene.ts) | `@/shared/architecture/modern/office` | `floors` 楼层，`pitch` 层高，`setbacks` 退台 |
| [白帆旋塔](architecture/modern/helix-tower/scene.ts) | `@/shared/architecture/modern/helix-tower` | `radius`、`floors`、`twist` |
| [街区](architecture/modern/district/scene.ts) | `@/shared/architecture/modern/district` | `width`、`depth`、`spacing`、`density`，自动排楼 |
| [连街楼群](architecture/modern/city-block/scene.ts) | `@/shared/architecture/modern/city-block` | `count` 栋数、`peak` 主楼层数、`rhythm` 天际线、`joined` 连接楼层 |
| [港街楼房](architecture/modern/city-house/scene.ts) | `@/shared/architecture/modern/city-house` | [先给种子](../../docs/city.md)，再选 `form` 轮廓、`kind` 用途、`cut` 剖切楼层 |
| [港街灯牌](props/decor/marquee/scene.ts) | `@/shared/props/decor/marquee` | `kind` 业态、`index` 店名、`vertical` 竖排、`tone` 配色 |
| [渔火乌篷](props/decor/sampan/scene.ts) | `@/shared/props/decor/sampan` | `canopy` 船篷色，水面 Y=0，船头朝 +X |
| [青瓦屋顶](parts/chinese/jade-roof/scene.ts) | `@/shared/parts/chinese/jade-roof` | `width`、`depth` 含出檐，`rise` 正脊高，`flare` 起翘 |
| [朱廊厅堂](architecture/chinese/jade-hall/scene.ts) | `@/shared/architecture/chinese/jade-hall` | `bays` 开间、`rows` 进深、`floors` 层数、`gate` 门洞、`open` 通廊 |
| [三券廊桥](parts/chinese/jade-bridge/scene.ts) | `@/shared/parts/chinese/jade-bridge` | `bays` 取 5、7、9，`bridgePlan` 算出桥头和河宽 |
| [云冠花树](nature/trees/cloud-tree/scene.ts) | `@/shared/nature/trees/cloud-tree` | `height`、`width`、`blossom`，换 seed 改枝形 |
| [锦阙楼群](architecture/chinese/jin-ensemble/scene.ts) | `@/shared/architecture/chinese/jin-ensemble` | [三种关系](../../docs/jinzhou.md)，`form` 折殿、错轴双塔、三券城门，`gap` 调间距 |
| [重檐宫楼](architecture/chinese/jin-palace/scene.ts) | `@/shared/architecture/chinese/jin-palace` | `bays` 开间、`floors` 层数、`style` 屋顶、`links` 二层通桥 |
| [八角塔](architecture/chinese/jin-pagoda/scene.ts) | `@/shared/architecture/chinese/jin-pagoda` | `floors` 五或七层，`tone` 瓦色 |
| [廊墙](parts/chinese/jin-walk/scene.ts) | `@/shared/parts/chinese/jin-walk` | `kind` 月洞墙、游廊、城墙、廊桥，`length` 奇数，`gate` 侧门 |
| [合院与前店后宅](architecture/chinese/jin-court/scene.ts) | `@/shared/architecture/chinese/jin-court` | `width`、`depth` 定地块，`market=1` 临街开铺，`peak` 控制后堂层数 |
| [民居与茶楼](architecture/chinese/jin-house/scene.ts) | `@/shared/architecture/chinese/jin-house` | `kind` 业态，`form` 单座、偏厦、抱厦、双翼，`floors` 一至三层 |
| [连檐瓦顶](parts/chinese/joined-roof/scene.ts) | `@/shared/parts/chinese/joined-roof` | [组合矩形](../../docs/atelier.md)或选 `form` 丁字、曲尺、十字、三合、回字，`reach` 伸出长度 |
| [连檐水阁](architecture/chinese/jin-veranda/scene.ts) | `@/shared/architecture/chinese/jin-veranda` | 与瓦顶同参数，自带柱廊、灯和格扇，`upper=1` 加阁楼和木梯 |
| [霞阶](parts/chinese/kasumi-stair/scene.ts) | `@/shared/parts/chinese/kasumi-stair` | 《樱花之灵寺》半砖长阶，`rise` 高差，`width` 含幡总宽，`spacing` 幡距 |
| [悬晶鹰喙门](parts/stone-arch/lume-gate/scene.ts) | `@/shared/parts/stone-arch/lume-gate` | 《光与影的城堡》双钩拱，`span` 净跨，`height` 门高，`shadow` 深色，`pendant` 吊坠 |
| [折坡红谷仓](architecture/folk/mesa-barn/scene.ts) | `@/shared/architecture/folk/mesa-barn` | 《Western》`span` 正面跨度，`bays` 纵向开间，`vents` 气楼数量，`silo` 筒仓箍层数 |
| [茜楼 · 叠檐客栈](architecture/chinese/akane-loft/scene.ts) | `@/shared/architecture/chinese/akane-loft` | 用 `floors` 控制叠檐，换种子改变墙线、挑台和檐藤 |
| [日晷 · 山花柱廊](parts/stone-arch/forum-portico/scene.ts) | `@/shared/parts/stone-arch/forum-portico` | `bays` 正面柱数，`rows` 进深，`cell=0` 去内殿 |
| [天光 · 铜窗圆厅](architecture/classical/forum-rotunda/scene.ts) | `@/shared/architecture/classical/forum-rotunda` | `radius` 半径，`height` 墙高，`glass=1` 封方天窗 |
| [帆港 · 陡脊吊脚楼](architecture/folk/quay-house/scene.ts) | `@/shared/architecture/folk/quay-house` | `stilts` 桩高，`floors` 楼层，`housePlan` 给出廊沿 |
| [帆港 · 晴棚水台](parts/special/quay-pergola/scene.ts) | `@/shared/parts/special/quay-pergola` | `bays` 花格架间数，`shade=0` 收起双伞平台，与吊脚楼共用 `stilts` |
| [松糖 · 卷草老虎窗](parts/stone-arch/forum-dormer/scene.ts) | `@/shared/parts/stone-arch/forum-dormer` | `radius` 控制卷草山墙，`knee` 檐高，`run` 半进深，背面留口 |
| [春径 · 四隅檐灯](props/lighting/haru-beacon/scene.ts) | `@/shared/props/lighting/haru-beacon` | `width` 含翘角宽度，`height` 灯身高，`tone` 朱檐或绿铜 |
| [子午 · 仰角望远镜](props/decor/meridian-scope/scene.ts) | `@/shared/props/decor/meridian-scope` | `angle` 仰角，`length` 镜长，`radius` 口径半径 |
| [子午 · 垂珠星轨仪](props/decor/meridian-orbit/scene.ts) | `@/shared/props/decor/meridian-orbit` | `radius` 轨道半径，`tilt` 黄道倾角，`stars` 星体数量 |
| [日轮 · 翼角垂楣](parts/stone-arch/relic-lintel/scene.ts) | `@/shared/parts/stone-arch/relic-lintel` | `span` 跨度，`drop` 垂距，`crown` 端饰，`lintelPlan` 给出柱轴 |
| [星环 · 涡轮灯窗](parts/special/flux-iris/scene.ts) | `@/shared/parts/special/flux-iris` | `diameter` 直径，`depth` 厚度，`blades=0` 拆叶成舷窗 |
| [拓翼 · 分舱机库](architecture/modern/flux-hangar/scene.ts) | `@/shared/architecture/modern/flux-hangar` | `span` 跨度，`bays` 纵深模数，`open` 舱门，`vents` 复用灯窗作风机 |

[拾构图录](../../docs/folio.md)记录这 12 件的原作坐标、设计取舍、可调范围与两套尺寸。可先试[昼星馆](../projects/asterion/scene.ts)的圆厅、柱廊和观星设备。

从[新天堂实测](../../docs/transfer.md)得到的四种构件都可以独立生成。查找十件原貌素材可用 `node src/cli/main.ts list "@/shared/architecture/chinese/paradise" --search 新天堂`。

[harbor-style.ts](lib/harbor-style.ts) 提供几种楼型共用的色样和造型函数。它是普通的 TS 模块，不能独立打开。

## 拾构图录 · 卷二

[建筑 9 件](#建筑) · [构件 11 件](#构件) · [陈设 8 件](#陈设) · [主题地标 8 件](#主题地标)

取样与复用见[卷二](../../docs/collection.md)。看[灯市渡](../projects/lantern-quay/scene.ts)如何用曲桥接通高低两岸，或看[暮星门](../projects/vesper/scene.ts)如何对齐天使像、吊炉和灯盘。

### 建筑

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [白鹭 · 双山墙旅馆](architecture/classical/arc-mansard/scene.ts) | `@/shared/architecture/classical/arc-mansard` | `bays` 正面开间，`depth` 进深，`floors` 客房层数 |
| [泽畔 · 药草小屋](architecture/folk/glade-cottage/scene.ts) | `@/shared/architecture/folk/glade-cottage` | `width`、`depth` 墙体宽深，`stilts` 桩高，`pitch` 坡檐圈数 |
| [鹿径 · 拼布营帐](architecture/folk/glade-tent/scene.ts) | `@/shared/architecture/folk/glade-tent` | `bays` 纵深间数，`rise` 脊高，`porch=1` 加门篷 |
| [炉湾 · 双烟囱工坊](architecture/classical/arc-foundry/scene.ts) | `@/shared/architecture/classical/arc-foundry` | `bays` 开间，`height` 墙高，`steam=0` 熄烟 |
| [红线 · 双翼候车厅](architecture/modern/metro-depot/scene.ts) | `@/shared/architecture/modern/metro-depot` | `bays` 两翼进深，`court` 前庭宽，`tower=1` 加钟楼 |
| [霜杉 · 折撑瞭望台](architecture/folk/metro-lookout/scene.ts) | `@/shared/architecture/folk/metro-lookout` | `stages` 层数，`span` 跨度，`snow=1` 换雪顶 |
| [飞烬 · 银脊桥亭](architecture/folk/pyre-wayhouse/scene.ts) | `@/shared/architecture/folk/pyre-wayhouse` | `bays` 间数，`span` 柱距，`lanterns=0` 收灯 |
| [流商 · 卷云乐台](architecture/chinese/arc-zither/scene.ts) | `@/shared/architecture/chinese/arc-zither` | `width`、`depth` 含檐宽深，`height` 柱高 |
| [星扉 · 抱翼尖拱](architecture/classical/seraph-arch/scene.ts) | `@/shared/architecture/classical/seraph-arch` | `width` 净宽，`height` 起拱高度，`glass=1` 加彩玻 |

### 构件

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [花信 · 曲阶花桥](parts/stone-arch/arc-promenade/scene.ts) | `@/shared/parts/stone-arch/arc-promenade` | `length` 桥长，`rise` 两端高差，`bend` 弯向和偏移量 |
| [雪线 · 双索吊椅站](parts/special/glade-lift/scene.ts) | `@/shared/parts/special/glade-lift` | `run` 跨长，`rise` 高差，`station=2` 续接下一跨 |
| [照关 · 三门重脊牌楼](parts/chinese/arc-paifang/scene.ts) | `@/shared/parts/chinese/arc-paifang` | `span` 中柱轴距，`side` 侧间轴距，`height` 中门额枋标高 |
| [镇垒 · 提栅闸楼](parts/stone-arch/arc-grille/scene.ts) | `@/shared/parts/stone-arch/arc-grille` | `span` 净跨，`lift` 栅下净高，设为 0 落栅 |
| [浸蓝 · 蝠翼门冠](parts/special/metro-wings/scene.ts) | `@/shared/parts/special/metro-wings` | `reach` 单翼长度，`lift` 扬高，`fingers` 翼骨数 |
| [朝祷 · 露钟亭](parts/stone-arch/arc-belfry/scene.ts) | `@/shared/parts/stone-arch/arc-belfry` | `radius` 半宽，`height` 支架高，`tone=1` 换青瓦金钟 |
| [水镜 · 悬环采光顶](parts/special/metro-halo/scene.ts) | `@/shared/parts/special/metro-halo` | `radius` 外圈半径，`hub` 内圈半径，`rays` 辐条数 |
| [鸦阁 · 四尖拱塔冠](parts/stone-arch/glade-spire/scene.ts) | `@/shared/parts/stone-arch/glade-spire` | `radius` 半宽，`wall` 墙高，`curl=1` 加歪顶 |
| [苔钟 · 砖石尖塔](parts/stone-arch/metro-spire/scene.ts) | `@/shared/parts/stone-arch/metro-spire` | `stages` 层数，`spire` 塔尖高，`growth` 垂藤长度 |
| [衔珠 · 脊兽龙首](parts/special/wyrm-mouth/scene.ts) | `@/shared/parts/special/wyrm-mouth` | `radius` 头部半径，`gape` 张口高度，`pearl=0` 去珠 |
| [霜翎 · 层羽长翼](parts/special/seraph-wings/scene.ts) | `@/shared/parts/special/seraph-wings` | `reach` 单侧展幅，`fold` 翼形，`side` 选左翼、右翼或双翼 |

### 陈设

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [云樱 · 琉璃花灯](props/lighting/glade-glassblossom/scene.ts) | `@/shared/props/lighting/glade-glassblossom` | `stem` 干高，`petal` 花瓣半径，`full=1` 加四枝 |
| [烬树 · 流苏灯冠](props/lighting/pyre-canopy/scene.ts) | `@/shared/props/lighting/pyre-canopy` | `spread` 展幅，`crowns` 冠数，`drop=0` 收灯 |
| [焰核 · 棱晶供灯](props/lighting/arc-crystal/scene.ts) | `@/shared/props/lighting/arc-crystal` | `radius`、`height` 晶体半径和高度，`tone=1` 换冰蓝 |
| [弦光 · 变色灯盘](props/lighting/metro-prism/scene.ts) | `@/shared/props/lighting/metro-prism` | `diameter` 盘径，`stem` 加高，`tone` 灯色 |
| [炽链 · 悬火炉](props/lighting/metro-censer/scene.ts) | `@/shared/props/lighting/metro-censer` | `radius` 炉口半径，`links` 链节数，原点贴天花 |
| [雨弦 · 拱门水庭](props/decor/arc-halo/scene.ts) | `@/shared/props/decor/arc-halo` | `radius` 拱圈半径，`length` 池长，`height` 拱顶标高 |
| [灯会 · 系礼彩球](props/decor/glade-balloon/scene.ts) | `@/shared/props/decor/glade-balloon` | `tether` 绳长，`drift` 横移，`bunch=1` 系三只 |
| [曙光 · 双锋仪剑](props/decor/seraph-blade/scene.ts) | `@/shared/props/decor/seraph-blade` | `length` 剑长，`lean` 倾角，`yaw` 朝向 |

### 主题地标

| 想放什么 | 导入路径 | 常用参数 |
| --- | --- | --- |
| [守望 · 四相天使像](landmarks/fantasy/seraph-vigil/scene.ts) | `@/shared/landmarks/fantasy/seraph-vigil` | `pose` 人物姿态，`reach` 单翼展幅，`fold` 翼形 |
| [回澜 · 双环游龙](landmarks/fantasy/wyrm-orbit/scene.ts) | `@/shared/landmarks/fantasy/wyrm-orbit` | `stretch` 水平伸展，`lift` 起伏，`flip=1` 反向绕行 |
| [盘龙 · 自由脊线游龙](landmarks/fantasy/wyrm-spline/scene.ts) | `@/shared/landmarks/fantasy/wyrm-spline` | `turns` 盘绕圈数×10，`height`/`baseRadius`/`topRadius` 控螺旋包络，亦支持自定义 3D 脊线 |
| [潮鳞 · 盘龙灯柱](landmarks/monument/metro-coil/scene.ts) | `@/shared/landmarks/monument/metro-coil` | `radius` 盘绕半径，`turns` 圈数，`tone` 配色 |
| [苔庭 · 托松木龙](landmarks/fantasy/wyrm-grove/scene.ts) | `@/shared/landmarks/fantasy/wyrm-grove` | `height` 后颈高度，`branches` 枝数，`season` 青松、樱花或积雪 |
| [渊牙 · 守门兽窟](landmarks/fantasy/deep-vault/scene.ts) | `@/shared/landmarks/fantasy/deep-vault` | `width` 名义洞宽，`horns` 单侧触须数，`gate=1` 落栅 |
| [菌灯 · 双冠伞塔](landmarks/fantasy/glade-flycap/scene.ts) | `@/shared/landmarks/fantasy/glade-flycap` | `radius` 伞盖半径，`stalk` 伞沿高度，`bud=0` 收副伞 |
| [金匣 · 剑脊宝阁](landmarks/fantasy/glade-hoard/scene.ts) | `@/shared/landmarks/fantasy/glade-hoard` | `body` 箱高，`blade` 剑脊高度，`open=0` 合盖 |
| [月面 · 兜帽假面](landmarks/monument/metro-masque/scene.ts) | `@/shared/landmarks/monument/metro-masque` | `width`、`depth` 宽深，`mood` 笑、眠、讶 |

## 在作品里种一棵山樱

```ts
import { defineBuilding } from "astra-canvas"
import cherryTree from "@/shared/nature/trees/cherry-tree"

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

只改这一棵树时，改 `place` 里的参数。共享建筑的源码和 `java.json` 会影响所有引用它的作品。要独立改造一棵树，可先用 `./astra-canvas pack "@/shared/nature/trees/cherry-tree" --out out/tree-study` 复制它和依赖。完整的组合例子见[河畔新区](../plan/scene.ts)。
