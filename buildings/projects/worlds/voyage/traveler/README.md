# 旅人 · 初次见面

她的右手搭在朱栏上，左手抬起来。耳坠亮着一点蓝，和[窗室](../window/README.md)那颗星的颜色相近。

雕这只手时，我起初把腕骨放得太靠里。侧影看起来已经在望太阳了，从她的眼睛出发，光却被自己的手挡住。于是我把手腕转向外侧，留下了这一道缝。

## 到她的眼睛里去

从总图打开 `first-sight`。这台相机位于右眼睫毛前的第一个空气格，太阳和云来自总图。不打开画面也可以沿下表中的两点查一条光路。

| 位置 | 旅人局部 | 全图 |
| --- | --- | --- |
| 脚下的平台原点 | 0, 0, 0 | -163, 481, 104 |
| 右眼前 | 4.09, 68.46, 2.43 | -158.91, 549.46, 106.43 |
| 日心 | 348, 134, -174 | 185, 615, -70 |

[入口](scene.ts)导出局部眼点 `travelerEye`、看太阳的 `travelerSight` 和看她的 `travelerCameras`。单体没有远景，可以用 `outline` 看侧影，`salute` 看左手，`wrist` 看右手搭上朱栏的位置。瓷片之间露出黄铜关节，连续几何里还有眼睫、发丝和盘金线。

在 `astra-canvas` 根目录可以运行这些命令。

```sh
./astra-canvas studio "@/projects/worlds/voyage/traveler" --web
./astra-canvas render "@/projects/worlds/voyage/traveler" --camera outline --width 1000 --height 1100 --out out/traveler.png
./astra-canvas render "@/projects/worlds/voyage/traveler" --camera salute --mode model --width 1600 --height 900 --out out/salute.png
./astra-canvas render "@/projects/worlds/voyage/traveler" --camera outline --mode java --width 1000 --height 1100 --out out/traveler-java.png
node buildings/projects/worlds/voyage/traveler/verify.ts
```

[自检](verify.ts)用单体体素核对两只靴子和三根柱子的落点、手指与栏面的接触、全身六个方向的连通性。它还从右眼向半径 26 的日轮取 317 条射线，检查日面是否被旅人自身遮住。船骨、帆、云等其他部分的遮挡要在全图核对。

[脸和眼睛](face.ts) · [银发](wind.ts) · [围巾和风衣](coat.ts) · [瓷手](hands.ts) · [朱栏](rail.ts) · [放样和材质](tailor.ts) · [Java 方块](java.json)
