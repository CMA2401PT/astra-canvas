# 候鸟园

东桥的一股余热先走进日冕台下的盘管，另一侧的蓝色罐体收回冷却后的水。从换热平台上看得见三代花木。大的那株长在种库上方，刚移植的果树在弧顶农场里，最小的树苗还在花径旁的手推车上。

## 沿着花期走

从电站走过东桥，穿过两只换热罐后沿桥面向东。在回燕塔下可以选择沿着花径爬升 84 级，到气象台俯瞰整座山谷，或走斜向连桥，进入种库上方的玻璃大厅。母树西侧有一道窄楼梯，通往枝条间的回廊。向东穿过短廊，是燕尾舍的阅览室。中部的楼梯连着厨房、寝舱、模型室和集热翼下的露台。

沿花谷步道从南门来，先看归燕涌泉。两侧白色楼梯上到母树厅，正中的拱门通往种库。往西有一座紫藤花架，北面是番茄与金莓的试验床，南面是玉莲水榭。再往西，木栈道下有一窝小天鹅。

下表的 Y 是脚下楼面的顶面高度。全图原点取自《初春号》的 AstraCanvas 场景。若单独打开候鸟园，请用局部坐标。

| 去处 | 全图 X, Y, Z | 局部 X, Y, Z |
| --- | --- | --- |
| 东换热桥 | 160, 20, −65 | −98, 20, −30 |
| 回燕塔外梯起点 | 234, 20, −63 | −24, 20, −28 |
| 观测舱南入口内 | 232, 104, −77 | −26, 104, −42 |
| 母树厅南门内 | 288, 20, −18 | 30, 20, 17 |
| 树冠回廊 | 288, 33, −16 | 30, 33, 19 |
| 种库 | 288, 6, −15 | 30, 6, 20 |
| 燕尾舍屋顶 | 342, 41, −69 | 84, 41, −34 |
| 归燕涌泉南入口 | 278, 6, 54 | 20, 6, 89 |
| 玉莲水榭 | 226, 6, 15 | −32, 6, 50 |
| 弧顶农场 | 206, 6, −20 | −52, 6, 15 |
| 观鸟廊 | 322, 6, 10 | 64, 6, 45 |

## 单独查看

在 AstraCanvas 项目根目录执行下列命令。

```sh
sh astra-canvas studio "@/projects/worlds/first-spring/research" --web
sh astra-canvas render "@/projects/worlds/first-spring/research" --camera campus --width 2400 --height 1600 --out out/campus.png
sh astra-canvas render "@/projects/worlds/first-spring/research/canopy" --camera tree --width 1600 --height 1200 --out out/mother-tree.png
sh astra-canvas render "@/projects/worlds/first-spring/research/tower" --camera all --width 1600 --height 1080 --out out/observatory.png
```

[总图](scene.ts)中的地表花量由 `bloom` 调节。五座建筑有各自的入口和 Java 绑定。局部修改请分别打开[回燕塔](tower/scene.ts)、[日冕台](heatlab/scene.ts)、[母树厅](canopy/scene.ts)、[温室与水榭](nursery/scene.ts)或[燕尾舍](lodge/scene.ts)。

浅池有独立的池底和岸线。喷泉、楼梯旁的跌水与桌面试验槽使用玻璃和铜等固定方块塑形。天鹅、风向标、望远镜和工作台是静态体素造景。
