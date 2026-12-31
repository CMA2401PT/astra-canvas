# 留灯 · 悬崖暖屋

> 雪把山肩压得很低。屋里留一盏灯，给从北坡下来的人。

这是初春号北侧山肩里的一间小屋。它嵌在雪壁里：先在南坡的雪壁上挖出洞口，再把一间十一格宽的房间退进山体。南面留出八格宽的观景窗，正对中央电站和河谷的花洲。洞口外只剩两格深的木阳台，再往南就是雪坡；山体自己留下雪檐，屋子把屋顶和灯留在檐下。

## 位置与打开

- 总图坐标：正门和地板所在的山肩为 `59, 115, -400`；从门边站着看的脚下格是 `63, 116, -404`。
- 主入口：[scene.ts](scene.ts)。在 `astra-canvas` 根目录运行：

```sh
sh astra-canvas studio "@/projects/worlds/first-spring/hearth" --web
sh astra-canvas render "@/projects/worlds/first-spring" --camera hearth --width 1600 --height 1000 --out out/hearth.png
sh astra-canvas render "@/projects/worlds/first-spring" --camera window --width 1600 --height 1000 --out out/window.png
```

`hearth` 看崖屋和洞口，`hearth-wide` 看它在整片山肩里的位置，`window` 看从沙发望出去的窗景。独立打开时，`front` 看屋壳，`inside` 看窗框。

## 屋内

房间十一格宽、九格深、五格高。南窗前是一张面南的砖红沙发，西墙有石砌壁炉、黄铜水壶和铜灯，后墙是一面五彩书墙，东侧是带床头灯和暖垫的卧铺，卧铺旁有一棵挂着暖灯的小松。窗两边垂着红帘，窗顶有深木过梁和吊灯；茶炉和书都靠着墙，中央留出一块旧地毯。门和窗都朝南，冬夜里从雪坡上回来，先看见的是窗里的灯。

洞口高到山墙，山墙上的两扇小窗外是雪檐；坡顶只在脊上压了一层雪。全部 39 个材质都已绑定到 Java 方块（`bindings --missing` 为 0），包括山墙黄玻璃、营火、灯笼和暖色羊毛。整图包含本屋后，默认总图约 576.8 万个方块。
