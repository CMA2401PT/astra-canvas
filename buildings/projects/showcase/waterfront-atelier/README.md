# 听云渡 · 东方水岸与合坡画卷 (`@/projects/showcase/waterfront-atelier`)

演示传统东方合坡屋面、水岸吊脚构件与高台仪阶精确啮合的特性示例。

## 核心演示特性

- **合坡屋面与连廊组合**（`terrace/`、`bastion/`）：组合 `jin-veranda`、`jade-hall`、`jin-pagoda` 与 `kasumi-stair`，随台高 `rise` 动态推算踏步进深与北侧庭院边界。
- **青江水岸与三叠山瀑**（`banks.ts`、`waterway.ts`）：刻画船埠下水石阶、三券廊桥（`jade-bridge`）、提栅水闸（`arc-grille`）、吊脚水台（`quay-house` / `quay-pergola`）以及自然收坡的西北叠翠山石。
- **市井陈设**（`market.ts`、`garden.ts`）：沿江灯索、果市摊棚、放河灯与古树莲池。

## 常用命令

```bash
./astra-canvas evaluate "@/projects/showcase/waterfront-atelier"
./astra-canvas render "@/projects/showcase/waterfront-atelier" --camera panorama --out out/waterfront-atelier.png --force
```
