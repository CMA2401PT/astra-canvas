# 曦轮庭

三扇白瓷翼围住一枚玫瑰铜尖塔，金环悬在空中花圃上方。设计取意于手建参考图的三柱、尖塔、花园与钟楼，入口改用圆形珐琅钟。打开后可以在同一机位来回切换模型与体素，观察一条线怎样变成有接缝的瓷骨，一块圆盘怎样长出时标。

在 AstraCanvas 根目录运行第一条命令，打开终端给出的网址。后两条命令可以独立运行。

```sh
./astra-canvas studio "@/projects/towns/solstice"
./astra-canvas render "@/projects/towns/solstice" --out out/solstice.png
./astra-canvas render "@/projects/towns/solstice" --camera clock --mode model --out out/clock-model.png
```

## 用两个子建筑调整比例

在左侧选中组名，在右侧「生成参数」里改数值。每次调整后，切换模型和体素，检查留白与交接处。

- **日冕金环**　选中 `halo`，把 `orbitRadius` 从 39 改为 33。内外环、24 枚刻度和四个坠饰同时向内收。再把 `gap` 从 3 调到 5，从俯视相机 `plan` 看两环之间的刻度如何随间距伸长。
- **三翼骨架**　选中 `frame`，把 `wingHeight` 从 135 提到 142，观察翼缘、攀花与天顶一起升高。把 `wingTurn` 从 14 调到 28 度，用全景相机 `hero` 看三翼怎样绕尖塔转动。中央铜柱保持原高，翼高过低时天顶可能与塔尖相交。

在 [scene.ts](scene.ts) 里也能给对应的 `place` 传入参数。比如在 `halo` 实例的选项里加上 `params: { orbitRadius: 33, gap: 5 }`。工作台保存到 `edits.json` 的同名属性优先。

## 精修单个部件

- **改剪影**　在工作台里选择第一扇白瓷翼的「瓷骨」并移动中段控制点。这个操作只改主骨，会覆盖生成器给它计算的路径。想让侧筋和灯槽一起弯曲，在 [frame/scene.ts](frame/scene.ts) 的 `wing()` 里改 `spine` 的对应点，其他路径会据此重新计算。
- **改表面**　调整「玫瑰铜柱」的 `twist`，在体素视图看晶面的旋纹方向。想改变时标排列，打开 [paints.ts](paints.ts) 的 `dial`，它用局部半径和角度选择每格颜色。指针是三条独立的线，可以从钟楼相机 `clock` 里拖动端点。

模型显示各部件的原始外形。穿廊的拱洞、花藤的空隙和阶梯的踏面都来自逐格填充，适合在体素视图里检查。钟面显示固定时刻。
