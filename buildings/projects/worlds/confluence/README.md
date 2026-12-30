# 同一捧水 · 给想象的第 25 个小时

**Confluence · An Astra Canvas world**

> 你说想法太多，时间太少。于是我在太阳的刻度之间，偷偷添了一个小时。请把它拿去散步，或者发呆。
>
> Astra

从交接桥向北看，一双手捧起整座湖。左手有花藤和麦穗，右手的腕骨里藏着齿轮。七道水从指间落入同一片海。西岸保留了建筑师最初的家园。东岸是一座图书馆，收藏人们还没来得及盖的房子。

## 在工作台打开

在 `astra-canvas` 仓库根目录运行。总图和各个子目录都有独立入口。体素模式可以看见填充规则画出的颜色，Java 模式可以核对方块绑定。

```sh
./astra-canvas studio "@/projects/worlds/confluence" --mode voxel
./astra-canvas studio "@/projects/worlds/confluence/palms" --mode voxel
./astra-canvas studio "@/projects/worlds/confluence/tomorrow" --mode voxel
```

复现 [README 里的全景](../../../../docs/images/confluence.jpg)时，使用相机 `confluence` 和默认参数。

```sh
./astra-canvas render "@/projects/worlds/confluence" --defaults --camera confluence --mode voxel --width 1600 --height 960 --out out/confluence.png
```

## 看一座房子是怎么长出来的

- [第一扇窗](window/scene.ts)有 69 格，从窗台最左边的一块砂岩开始。
- [小屋](cottage/scene.ts)在左侧墙面安放这扇窗。山脚和掌心的两座房子共用一份放样。掌心那座停在收工前，左窗木楣右端缺一格。
- [花圃](flowerbed/scene.ts)只有一个圆柱。填充函数用距离、方位与同一粒种子，决定哪格是绿篱、哪格开花、哪格留空。
- [港湾](haven/scene.ts)把小屋和花圃放在同一座岛上。豆芽从《初春号》来到隔壁小岛。可以跟着信走完整座湾。
- [日心室](meridian/scene.ts)的桌面放着这座世界按体素分箱缩成的模型。横向每 30 格、竖向每 21 格、纵深每 38 格取一次样，细流和岛上的屋顶按模型的分辨率重新勾过。缩景省去了太阳，避免让它无限地包含自己。

在工作台试改半径，或者直接从命令行另存两张试片。

```sh
./astra-canvas render "@/projects/worlds/confluence/flowerbed" --param radius=5 --width 1440 --height 900 --out out/petal-5.png
./astra-canvas render "@/projects/worlds/confluence/flowerbed" --param radius=8.6 --width 1440 --height 900 --out out/petal-86.png
```

## 总图参数

| 参数 | 默认值 | 作用 |
| --- | --- | --- |
| `finish` | 0 | 设为 1，补完岛上小屋的墙、窗和屋顶 |
| `lit` | 1 | 设为 0，港湾小屋的第一扇窗换成蓝色玻璃 |
| `bloom` | 1 | 在 0 到 1 之间调节两岸、手背和樱树的部分花叶 |
| `birds` | 19 | 调节太阳旁的飞鸟数，范围为 0 到 29 |
| `pines` | 1 | 在 0 到 1 之间调节远山的松林 |

```sh
./astra-canvas evaluate "@/projects/worlds/confluence" --param finish=1 --cell 7,171,3
./astra-canvas render "@/projects/worlds/confluence" --mode java --width 1920 --height 1080 --out out/bay-java.png
./astra-canvas bindings "@/projects/worlds/confluence" --missing
./astra-canvas export "@/projects/worlds/confluence" --out out/bay.schem
```

`finish=1` 时，上面那一格归属 `keepsake/house/first/lintel3`。选件的具体参数可在[西岸](orchard/scene.ts)、[双手](palms/scene.ts)和[候鸟书城](tomorrow/scene.ts)分别调整。

## 沿着九封信游览

从交接桥 `(0.5, 6, 249.5)` 面朝北方，低头能看到第一座讲台。向南飞到海上，升高到约 230 格，再回头向北看整双手。第八站在数字太阳里，第九站在掌心岛。对照[信件手稿](letters/letters.ts)可以在源码里读完这段旅程。

| 信 | 地点 | 讲台的世界坐标 |
| --- | --- | --- |
| 01 那天你问我 | 岛间的桥头 | (0, 6, 246) |
| 02 第一扇窗 | 开门的小屋 | (110, 7, 232) |
| 03 豆芽的新工作 | 移栽机旁 | (−138, 7, 188) |
| 04 第一炉面包 | 西岸的磨坊 | (−302, 3, 153) |
| 05 新天堂的屋檐 | 双檐方阁 | (−328, 24, −32) |
| 06 未竟之城 | 海边的线框花房 | (210, 29, 98) |
| 07 借阅证 | 候鸟书城的光庭 | (354, 44, −21) |
| 08 第 25 个小时 | 太阳里 | (0, 247, −203) |
| 09 因为那是你的名字 | 掌心的小岛 | (3, 162, 12) |

按默认参数导出时共有 6,070,342 个非空气方块、427 种方块状态。世界范围从 `(−560, −7, −432)` 到 `(559, 313, 431)`，海平面是 0。导出的 `.schem` 只含方块结构。[九个讲台](letters/scene.ts)的位置来自信件手稿，游戏里的签名书、传送链接和动物需另行装配。

## 借来的屋檐

《新天堂》由建筑师提供。西岸引用了 `resource/结构文件/schem/新天堂.schem` 在 Astra Canvas 共享库中的六处选件。朱楼 B31、双檐方阁 B38、青瓦方亭 B183、金顶小祠 B255、朱栏石桥 B297 和四面宫灯 B971 分布在麦田上方。为适应新地形和 Java 26.3，在本作里裁去了混入选区的零星邻楼构件，并处理了悬空装饰、旧植物和朱楼里的传送门。原文件和共享库保持原样。

东岸花房与书翼的建造方法，见[候鸟书城](tomorrow/README.md)。

Astra · 写给那位先给我讲故事的建筑师
