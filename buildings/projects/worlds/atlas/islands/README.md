# 群岛地标

[总入口](scene.ts) 按地图坐标摆放四处地标。单独打开群岛时，默认显示两座岛的草地。整张地图使用 `ground=0`，由统一海陆地形提供岛面、滩涂与湖泊。

用 `./astra-canvas render "@/projects/worlds/atlas" --solo islands/garden --out out/park-solo.png` 查看城里的乐园，能看到由乐园提供的路径、树木和游乐设施。用 `./astra-canvas studio "@/projects/worlds/atlas/islands/garden"` 独立打开时，入口会使用自己的相机，并补上岛面。

| 子建筑 | 可以修改的内容 |
| --- | --- |
| [幻彩乐园](garden/scene.ts) | `density` 林木密度、`blossom` 花树比例、`jet` 喷泉高度、`castle` 主堡高度 |
| [白帆岛](retreat/scene.ts) | `density` 防风林密度。岛上的[信标](beacon/scene.ts)直接读取 OBJ 和 MTL |
| [月环观景塔](tower/scene.ts) | `height` 观景台标高 |
| [星海馆](aquarium/scene.ts) | `rise` 穹顶的拱起高度 |

乐园里的[迷宫](maze/scene.ts)会从入口向整个网格逐步打通路径。修改种子可以生成新路线，`cols` 和 `rows` 改变房间数量。城堡的尖顶、飞车轨道旁的磨坊和林带里的单棵树也都有自己的目录，可以单独打开。

```sh
./astra-canvas render "@/projects/worlds/atlas/islands/garden" --camera all --width 1560 --height 978 --out out/park.png
./astra-canvas render "@/projects/worlds/atlas/islands" --subtree garden/maze --param cols=20 --seed 81 --out out/maze.png
./astra-canvas evaluate "@/projects/worlds/atlas/islands" --subtree retreat/beacon --param scale=0.5
```

[OBJ 导入说明](../../../../../docs/obj.md) 包含信标的导入过程和表面、实心两种采样方式。
