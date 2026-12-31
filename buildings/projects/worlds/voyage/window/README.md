# 往右一格 · 日出窗室

这次的窗向东开。左边的杯子白釉，右边的杯子青釉。帘子已经系好了。

船尾从西面接月牙铜骨。踏上四步，沿书房的中线进屋，再上两步，地上那方十一格宽、九格深的旧地毯，留着《初春号》暖屋的房间尺度。砖红坐垫上有两处不同颜色的补丁，把双脚停在那儿。先让风铃最下面的绿铜片遮住远星，再往右挪。

## 看两次

以下坐标是窗室内部的，放到全图时统一加 `[-57,604,-25]`。脚下坐标含脚面高度，星星取格心。

| 位置 | 当地坐标 | 全图坐标 |
| --- | --- | --- |
| 西侧接驳脚点 | -32, 6, 0 | -89, 610, -25 |
| 左边站位 | 15.5, 14, 0.5 | -41.5, 618, -24.5 |
| 右边站位 | 15.5, 14, 1.58 | -41.5, 618, -23.42 |
| 左边的眼睛 | 15.5, 15.62, 0.5 | -41.5, 619.62, -24.5 |
| 右边的眼睛 | 15.5, 15.62, 1.58 | -41.5, 619.62, -23.42 |
| 铜片所在格 | 24, 16, 3 | -33, 620, -22 |
| 蓝星中心 | 74.5, 22.5, 20.5 | 17.5, 626.5, -4.5 |

开单体时 `showSun=1` 在窗外放一块试光用的天空和日轮。总图以 `showSun=0` 关掉它们，地平线与日轮来自总图。模型模式能看见小太阳上的二十五道刻纹、铜包边和茶汤。体素模式把未到一格的金工合并到格子中心，保留杯身、杯柄与太阳支架。风铃和蓝星始终都在，两个镜头共用场景和注视点。

[Java 方块](java.json)用完整的涂蜡氧化铜保留遮片的轮廓。茶杯把手和铜丝换成竹栅栏，窗沿用下半台阶。小太阳和远方日轮使用不同的发光方块。

在 `astra-canvas` 根目录可以运行这些命令。

```sh
./astra-canvas studio "@/projects/worlds/voyage/window" --web
./astra-canvas render "@/projects/worlds/voyage/window" --camera window-right --mode model --width 1600 --height 900 --out out/tea.png
./astra-canvas render "@/projects/worlds/voyage/window" --camera window-left --width 1600 --height 900 --out out/left.png
./astra-canvas render "@/projects/worlds/voyage/window" --camera window-right --width 1600 --height 900 --out out/right.png
./astra-canvas render "@/projects/worlds/voyage/window" --camera window-right --mode java --width 1600 --height 900 --out out/right-java.png
node buildings/projects/worlds/voyage/window/verify.ts
```

[自检](verify.ts)在单体真实体素上验证西侧接驳至坐垫的净空、两眼间距和日心视线，再从两处眼睛向蓝星七个方块的迎光面各采九点。左边应全部先碰到风铃，右边应全部先碰到星星。更改桌面高度、帘带或风铃后请复查。

[镜头和坐标](view.ts) · [船底与栈道](hull.ts) · [书房和暖炉](cabin.ts) · [日帆和屋檐](sails.ts) · [窗边细节](table.ts)
