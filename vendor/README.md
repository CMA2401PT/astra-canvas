# 工作台的 R2 依赖

本目录保存 `neomega-r2-core` 和 `neomega-r2-color` 的 npm 发布包。普通安装直接在 Astra Canvas 根目录运行 `npm ci`，不需要克隆或构建另一个仓库。Java 模式使用的方块表与材质按 [Java 资源说明](../docs/java.md) 单独配置。

## 更新

先在上游 R2 工作区执行一次干净构建。回到 Astra Canvas 根目录，传入包含 `r2-core/` 和 `r2-color/` 的目录。

```sh
npm run update:r2 -- /path/to/built-r2
npm ci
npm run check
npm test
```

脚本通过 `npm pack` 收集发布文件，检查所有导出入口，替换旧归档并更新 `package.json` 与 `package-lock.json`。文件名包含版本和内容摘要，锁文件保存完整校验值。请一起提交两个清单和本目录的变化。相同构建产物使用同一 npm 版本重复打包，结果应一致。
