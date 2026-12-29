# 松湾立交

[场景源码](scene.ts)里，一条河穿过山体和湖泊，流到地块的南边。十字路口的北口接入弧形匝道，先跨过通往湖畔的桥，再跨过南路。

在 AstraCanvas 根目录运行以下命令。

```sh
npm run canvas -- studio "@/projects/crossing" --web
npm run canvas -- render "@/projects/crossing" --out out/crossing.png
npm run canvas -- render "@/projects/crossing" --solo land --mode model --out out/land.png
npm run canvas -- render "@/projects/crossing" --solo land --param waterways=0 --out out/before.png
npm run canvas -- render "@/projects/crossing" --solo land --param waterways=1 --out out/after.png
```

- **改路**　选中 `ramp`，拖动中心线上的点来调整弯道。移动 `cross`，观察四条路的端点如何跟随路口。西路和南路只写 `[x, z]`，默认沿用路口高度。匝道用 `[x, y, z]` 抬高路面，跨过另两条路。
- **挖河湖**　选中根组，把 `waterways` 从 1 改到 0 查看原始山地，再改回 1 看自动开挖的结果。平原和山体共用底面 Y = −7。也可以单独显示 `land`，在「当前轮廓」选中湖泊并删除，原来湖底的位置就会变回草地，只留下穿过这里的河。
- **调高度**　选中根组，调 `peak` 改变山高，调 `lakeDepth` 改变湖深。把 `rise` 从 11 调到 15，可同时抬高匝道和桥墩。桥墩是示例中另放的圆台，在视口单独拖动匝道控制点时不会跟着移动。
