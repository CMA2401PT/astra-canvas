# 岬湾与群山

从仓库根目录运行。先单独看海岸和树林，再看森林里的一棵山樱。

```sh
./astra-canvas render "@/projects/worlds/atlas/terrain" --camera map --width 1280 --height 1160 --out out/coast.png
./astra-canvas render "@/projects/worlds/atlas/terrain" --camera ridge --param relief=1.25 --out out/ridge.png
./astra-canvas render "@/projects/worlds/atlas/terrain/forest" --param density=0.65 --param blossom=0.2 --out out/grove.png
./astra-canvas render "@/projects/worlds/atlas/terrain/forest/tree" --param species=5 --param height=9 --out out/cherry.png
```

[地形入口](scene.ts)的 `relief` 控制起伏，`tide` 控制浅滩色带宽度，`forest` 控制林木密度，`blossom` 控制山樱比例。将 `forest` 设为 0 可直接检查地貌。更换种子会改变林木分布，海岸与山脊仍对齐原来的道路。

- [岸线控制点](coast.ts)使用平面坐标 `[x,z]`，左上角为原点，向东、向南为正。海面高 0，城区地表高 1。放置设施时可以从 `scene.ts` 导入 `isLand(x,z)` 和 `heightAt(x,z,relief)`。
- [山脊与林界](topography.ts)从城市地块、林间道路和岸线退让。调整地形前先检查 [zones.ts](../zones.ts) 和 [roads.ts](../roads.ts) 中的占地。
- [地形填充](surface.ts)通过 `solidColumnSpans` 与褶皱地层采样生成直至 `BASE_Y = −20` 的全实心山体、海床与多格半透明浅滩水深，山腹零空腔。东南的[游园岛](lagoon.ts)同样与底座实心贯通，潟湖水深最多四格，湖底留土。调节山高时保持分片编号和水平边界。
- [森林](forest/scene.ts)独立打开时自带 96 × 96 格缓坡，嵌入总图后读取四个林区的实际地形。每棵[乔木](forest/tree/scene.ts)拥有单独种子与高度、树种、冠幅参数。树种 0 至 6 依次为杉木、松木、青冈、榆树、榉木、山樱和白桦。
