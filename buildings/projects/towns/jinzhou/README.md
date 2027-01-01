# 锦州 · 云津阙 (`@/projects/towns/jinzhou`)

依水墨北山与穿城碧水展开的东方宫阙城池。南岸十里灯市与临水商号经三曲石桥跨河入城，中轴御道穿过可展宽翼角的城门楼（`gateBays`）、夹城坊院（`jin-court`），直抵须弥高台上的折殿宫群与侧翼双塔（`jin-ensemble`），西峰绝顶立五级密檐塔（`jin-pagoda`）。

## 模块结构

| 文件 | 职责 |
| --- | --- |
| `valley.ts` | `jinzhouTerrain()` 山水岛洲、5 格深运河与东西外湖，配合 `strataFill` 水墨岩脉地质底座（`BASE_Y = -10`）及须弥台基/螭陛/御路/石桥填充 |
| `decor.ts` | 山顶塔座、临水戏台驳岸、迎风旌幡、沿街灯索与台基盆景填充 |
| `scene.ts` | 宫阙主群、可调跨度城门、城垣游廊、市集坊院与两岸花树乌篷船总装 |

## 常用命令

```bash
./astra-canvas evaluate "@/projects/towns/jinzhou"
./astra-canvas render "@/projects/towns/jinzhou" --camera river --out out/jinzhou.png --force
```
