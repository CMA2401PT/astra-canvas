# 曦冠 · 仿星器与暖泉庭

晨光落在十段真空室的铜色外壁上。白瓷绕组向上翻起时，底下正好容得下一座小温室。仰头看过这台三百格宽的机器，再到南面的控制室里找找看，桌上还有一台。

## 游览

在总图中，曦冠的局部原点位于 `-18, 0, -65`。独立模型为 302 × 121 × 302 格，最低方块 Y = 4，庭院主要步行面 Y = 6，东西两座桥的步行面 Y = 20。

从南岸过花桥，经过日芒徽章下的迎春门，顺着一排排光拱到日华泉。池中莲花的花瓣既是溢水口，也是天鹅的遮蔽物。沿内廊找到楼梯，上层回廊通往东西两侧换热站。回到下层，可以走进厂房的巡检通道，再从北面的凝雪门看向雪山。

| 想看哪里 | 相机 | 值得靠近看的细节 |
| --- | --- | --- |
| 南麓、北麓 | `south`、`reverse` | 前缘压低，后缘抬升，池子从环下露出来 |
| 整座装置 | `sky` | 两道盘旋的磁体和十段真空室拼成一个闭合环 |
| 南门 | `gate` | 三叶日芒徽章、值班室和两侧的叠水阶梯 |
| 池边 | `swans`、`court` | 雏天鹅、花冠路灯、暖椅、垂柳 |
| 绕组 | `axis` | 冷却歧管、片缝、快卸夹和铆钉 |

```sh
sh astra-canvas render "@/projects/worlds/first-spring/stellarator" --camera all --width 2200 --height 1600 --out out/corona.png
sh astra-canvas render "@/projects/worlds/first-spring/stellarator" --camera swans --mode java --out out/swans.png
```

## 建造

- [magnets.ts](magnets.ts) 以五周期的闭合空间曲线作磁轴，沿切线立截面，绕出反向扭转的白瓷带和铜色热屏蔽。造型为艺术想象。
- [floor.ts](floor.ts) 与 [gallery.ts](gallery.ts) 定义弧形厂房和设备间。承座的位置和高度随磁轴相位变化。调整曲线后须同时查看各托架、维护通道和两端热桥的交接。
- [services.ts](services.ts) 在五处高峰下安排控制室、换热器、蓄热单元、变流装置与育苗亭。[spires.ts](spires.ts) 负责尖塔，[portals.ts](portals.ts) 负责门廊和楼梯。
- [fountains.ts](fountains.ts)、[orchard.ts](orchard.ts) 和 [haven.ts](haven.ts) 共同组成泉庭、花林和天鹅一家。泉边的金灯与讲台由总图的 [journal](../journal/scene.ts) 放置。
