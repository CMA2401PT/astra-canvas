# 松湾镇 · 山水路网与河谷小镇 (`@/projects/showcase/landscape-town`)

演示 `terrain()` 多边形地形特征（山峰、平台、河道与湖泊）、`terrainField` 地形查询、`road()` / `junction()` 路网吸附以及跨高度架空索道（`glade-lift`）的综合特性示例。

## 核心演示特性

- **沙盘地形与水文切面**（`valley.ts`）：以 `base: -8` 构建含石墨底座、黄铜嵌线、褶皱岩层、雪线与多格半透明湖水的沙盘模型。
- **路网与高架桥吸附**（`roads.ts`）：通过 `junction` 路口方位连接河谷街道、斜坡引桥与跨河白鹭高架桥。
- **参数化共享建筑协同**（`scene.ts`）：组合 `metro-depot`、`arc-mansard`、`glade-cottage`、`star-wheel` 与山顶瞭望台（`metro-lookout`），通过 `*Plan()` 纯函数对齐门廊台阶与索道塔架。

## 常用命令

```bash
./astra-canvas evaluate "@/projects/showcase/landscape-town"
./astra-canvas render "@/projects/showcase/landscape-town" --camera overview --out out/landscape-town.png --force
```
