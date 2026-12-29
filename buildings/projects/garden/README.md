# 山麓花园

一块丘陵、一条大道、一座花园。先看模型里的长方体、四点面和圆柱，再切到体素看土层、树林、标线和花圃。[山林](../shared/grove/scene.ts)在坡面上放置独立的[山樱](../shared/cherry-tree/scene.ts)，通用填充见 [builtins.ts](../../src/scene/builtins.ts)，物件的位置和组合写在 [scene.ts](scene.ts)。

在 AstraCanvas 根目录运行第一条命令，打开终端给出的网址。后两条命令可独立渲染全景与花圃特写。

```sh
./astra-canvas studio "@/projects/garden"
./astra-canvas render "@/projects/garden" --out out/garden.png
./astra-canvas render "@/projects/garden" --camera flower --out out/blossom.png
```

## 让树林跟着地形生长

在左侧选中「山林与丘陵」组 `hills`，切到体素视图，在右侧「生成器」里改两个参数。

- 把 `relief` 从 1.24 降到 0.3，山坡会变缓，树根跟着地表下降。调到 0 可以看到平地。
- 把 `density` 从 1 降到 0.5，保留大约一半树木。调回 1 时，原来的 18 棵树会回到各自的位置。

脚本也可在 `hills` 组上写 `controls: { relief: 0.3, density: 0.5 }`。生成器把同一个起伏参数交给丘陵填充和 `forest()`，两者都用 `terrainHeight()` 求地表高度。改整片地形请优先调组参数。单独移动某棵树后，保存的中心坐标会覆盖它的自动落点。

## 试试逐格填充

- 选择「圆形花圃」`bed`，把 `density` 从 0.8 降到 0.2，或把 `hedge` 调高。第一层铺草，第二层按密度与花带位置挑选叶丛和花朵。调整圆柱半径可以检验边界。
- 选择「庭樱」`sakura`，把 `blossom` 调为 0 得到绿树，也可以调 `crown` 改变树冠高度。「山林」`grove` 里每棵树都继承这套 `tree` 规则。
- 从 `road` 相机看「林间大道」`drive`。改 `dash` 能改变虚线周期，把 `rails` 设为 0 会撤去护栏。道路按局部 X 量宽、沿 Z 延伸，厚度 2 为护栏留出上层。这套标线适合直路，拖成斜四边形时标线仍沿局部 Z 轴。
