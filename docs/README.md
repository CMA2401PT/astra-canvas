# AstraCanvas 文档总览

本目录按“自顶向下、创作者优先”组织 AstraCanvas 的架构设计、创作接口与工具链参考。

## 核心指南

| 文档 | 内容摘要 |
| --- | --- |
| [`workspace.md`](workspace.md) | 工程目录结构、`@/shared` 模块解析、三层包入口（`"astra-canvas"` / `"./engine"` / `"./plates"`）与统一 CLI 命令速查 |
| [`buildings.md`](buildings.md) | `defineBuilding` 参数化建筑协议、`*Plan()` 纯函数布局契约、三维截面扫掠 `sweep()` 与 `@/shared/lib/joinery.ts` 木石作 DSL |
| [`landscape.md`](landscape.md) | 地形、水系与大气系统指南：`terrain()`（含 `ridge` / `heightfield`）、`strataFill` 声明式地层、大世界密封沙盘地质包络与 3D 体积云 |
| [`chunks.md`](chunks.md) | 空间哈希分块体素化管线、增量局部重算机制与体素预算优化 |
| [`java.md`](java.md) | Minecraft Java 1.21 方块映射（`java.json` / `autoJavaBlock`）、连通方块朝向旋转与 `.schem` 导入导出 |
| [`studio-sampling.md`](studio-sampling.md) | 浏览器工作台体素采样模式（中心采样 vs `touch` 接触采样）、拾取与无头渲染（`ASTRA_HOST`） |

## 专题与资产演进参考

- [`collection.md`](collection.md) · [`collection-sources.md`](collection-sources.md)：共享构件库的参数化提炼准则、连通域检查与致谢来源。
- [`folio.md`](folio.md) · [`atelier.md`](atelier.md) · [`city.md`](city.md) · [`jinzhou.md`](jinzhou.md) · [`transfer.md`](transfer.md)：古典观象、东方水岸、现代连廊街坊与宫阙合院的建筑构造笔记。
