# 镜潮湾

从项目根目录运行 `./astra-canvas studio "@/projects/harbor"`。工作台预设了海上望城、城市总图和樱花大道三台相机。

## 先做一座楼

`@/shared/architecture/modern/helix-tower` 是一座白帆旋塔。半径决定占地，层数决定高度，扭转量控制立面的走向。试着单独渲染一个较高的版本。

```bash
./astra-canvas render "@/shared/architecture/modern/helix-tower" --param floors=21 --param radius=14 --seed 47 --out out/helix.png
```

`@/shared/architecture/modern/office` 提供可退台的办公楼，`@/shared/architecture/modern/apartments` 生成带屋顶花园的公寓。三种建筑各自声明材料和填充。共享色样在 `@/shared/lib/harbor-style.ts` 中，建筑只引入会用到的色样。

## 让街区选择楼宇

```bash
./astra-canvas evaluate "@/shared/architecture/modern/district" --tree --param width=150 --param depth=81 --seed 47
```

街区将这块地分成四列两排。每个门牌号推导一个独立种子，选择楼型、层数和外墙样式。放下建筑前，`measure` 和 `place` 收到相同的参数与种子，用实际生成的外包围盒检查退界。把 `density` 从 1 降到 0.5 可以让一部分地块空出来，余下楼宇保持原样。

| 街区参数 | 含义 |
| --- | --- |
| `width`、`depth` | 街区宽度与进深，分别取 32 到 252 格 |
| `spacing` | 划分地块的参考间距，默认 36 格 |
| `floors` | 普通楼宇的参考层数，每栋楼独立变化 |
| `density` | 各普通地块放置楼宇的概率，0 到 1 |
| `landmark` | 默认为 0。正数在前排保留旋塔，负数保留办公楼 |
| `landmarkColumn` | 地标列号，从 0 开始，负数取中间列 |

[本地林带](grove/scene.ts) 也使用这套方法。它排列 `@/shared/nature/trees/street-tree` 的实例并决定每棵树的大小和花色。`@/shared/nature/trees/street-tree` 的单个填充函数按局部位置和随机数选择树干、枝叶、花瓣或留空。

## 组合城市和取出子树

`scene.ts` 放置街区、海洋馆和沿海配套。修改城市参数 `radius` 会一起改变海洋馆台基、玻璃穹顶、浅滩和两侧栈桥的接入点。海洋馆半径的城市范围是 43 到 68 格。街区分布、岸线与桥梁位置是为本例安排的。自动选址发生在各个街区内部。

```bash
./astra-canvas evaluate "@/projects/harbor" --subtree block-2-0/lot-1-1 --param floors=21
./astra-canvas render "@/projects/harbor" --camera hero --width 1920 --height 1080 --out out/harbor.png
./astra-canvas render "@/projects/harbor" --camera map --width 1800 --height 1500 --out out/harbor-map.png
```

`--subtree` 取出该处的建筑定义并恢复文件中的默认参数，之后可用 `--param` 或 `--seed` 指定变体。试试 `island/wheel`、`island/circus-0` 和 `wood/tree-0-0`。
