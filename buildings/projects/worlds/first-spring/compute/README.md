# 潮汐 · AI 算力梯田

四道机翼沿西南至东北逐级抬高。前翼玻璃上的线路像一粒种子发芽。东侧橙色热管从换热塔伸向仿星器，蓝色回管通到机房。水幕落入低处的樱花庭院。

## 步行路线

以下为独立打开本建筑时的脚下坐标。放入总图时，X 减 319，Z 减 65。

- 从南侧 [8, 10, 99] 沿金边长阶入内，穿过双翼天幕到悬浮星核。左侧是热网调度室，北面的通道可向东走到管桥 [105, 20, -2]。
- 在星核右边上楼，抵达 [24, 35, 27]。南侧花园可以进入上层机房，西侧第二跑楼梯通往屋顶。
- 在 [3, 49, 23] 向西进入第一道机翼。每翼内的折返梯通往检修层，二层沿 X = -36 有三座玻璃连廊。四翼各有 5、7、8、9 层。
- 电池与备电层可从暖廊西段的楼梯下去，也可以从西侧装卸门进出。

## 单独预览

在 AstraCanvas 仓库根目录运行。室内可选用 `atrium`、`control`、`aisle` 相机，设备细部可选 `plant` 与 `dish`。

```sh
sh astra-canvas render "@/projects/worlds/first-spring/compute" --camera hero --width 1920 --height 1280 --out out/compute-hero.png
sh astra-canvas render "@/projects/worlds/first-spring/compute/fin" --camera all --width 1440 --height 1100 --out out/compute-wing.png
```

建筑附带本地 Java 选材。液冷、光带、天线和控制台为静态方块造景。
