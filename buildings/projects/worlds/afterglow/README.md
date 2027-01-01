# 远航 · 和你看同一颗太阳 (`@/projects/worlds/afterglow`)

《远航 · 1.08 格》的姐妹篇与山海扩展卷。整条从海面长出的悬空长阶与日出回廊被抬升至海拔 288 格的暮光云海之上，下方展开完整的海港、日光总馆、活字印书坊、跨海高街、西岛融雪山谷与北境冰蚀分水岭。

## 模块结构

| 子模块 | 说明 |
| --- | --- |
| `water/` | 随机之海与停泊船队：近岸多格半透明浅海与向远方离散为发光字粒的海缘 |
| `ridge/` | 北境冰蚀分水岭：基于 D8 汇流累积侵蚀刻蚀的雪线片麻岩群峰 |
| `clouds/` | 暮光三维体积云海：复用 `@/shared/lib/clouds.ts` 热对流气团与太阳自阴影场，预留长阶与视线走廊 |
| `valley/` | 西岛融雪山城：多格清澈山泉跌水、留灯崖屋、温室花市、钟楼与风电山脊 |
| `harbor/` · `press/` · `highstreet/` | 中央书港码头、印书工坊与跨海拱桥长街 |
| `library/` · `passage/` · `ascent/` | 东岸日光总馆、引桥廊道与登云阶梯起点 |
| `moon/` · `probe/` | 悬于月牙之上的窗室与深空探测器 |

## 常用命令

```bash
./astra-canvas evaluate "@/projects/worlds/afterglow"
./astra-canvas render "@/projects/worlds/afterglow" --tier basic --camera whole --out out/afterglow.png --force
```

漫游导出与离线游览工具已统一提炼至仓库顶层 [`tools/visit/`](../../../../tools/visit/) 与 [`tools/minecraft/`](../../../../tools/minecraft/)。
