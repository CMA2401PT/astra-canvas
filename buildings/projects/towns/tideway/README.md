# 潮生埠 (`@/projects/towns/tideway`)

依海岬三叠阶地展开的滨海港埠小镇。背靠北岭海岸山脉与流云，上、中、下三层石砌台地由石阶与有轨电车街串联；中央内港运河两侧并列石券骑楼与连廊街坊，外港由弧形防波石堤与航标灯塔围合，早市晴棚水台下停泊乌篷木船。

## 模块结构

| 文件 | 职责 |
| --- | --- |
| `terrain.ts` | `terrain()` 海岬山脊（`ridge`）、三叠城镇台地与深港潮汐水床，配合 `strataFill` 展现 `BASE_Y = -10` 沙盘地质剖面与多格半透明水色 |
| `harbor.ts` | `Joinery` 石砌护岸与跨阶石梯、跨渠双石拱桥、有轨电车轨线、弧形防波堤灯塔、骑楼（`harbor-arcade`）与晴棚早市（`quay-pergola`） |
| `scene.ts` | 上中下三层 `city-block` 街坊排布、海岸花树散点与北岭 3D 体积积云（`cloud-bank`）总装 |

## 常用命令

```bash
./astra-canvas evaluate "@/projects/towns/tideway"
./astra-canvas render "@/projects/towns/tideway" --out out/tideway.png --camera harbor --force
```
