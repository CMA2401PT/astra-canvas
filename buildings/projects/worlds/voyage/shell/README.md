# 闲星室

> 你先看。我想在这儿坐一会儿，等那颗躲在琥珀后面的星星露出来。
>
> 汐

沿东码头的蓝绿釉砖往里走。转向白石阶，上二十五级，能摸到黄铜望远镜的三只脚。顺着脚下七道亮线穿过七道玻璃拱门，则会到达灯芯绒坐垫前。先试着把几颗星看成一只你认识的动物。它的名字可以一直空着。

## 两个人各自的星空

从 `left` 抬头，找靠画面右下方的蜜色方星。换到 `right` 时，头的朝向不变，只往右挪 1.08 格。远处有一颗银白星从它右边探出来。回到左边，再看看它左上角附近的另一颗暖星。

这三颗星是种子 `240108` 中的 4 号、99 号和 67 号。第一层的 4 号恰好能遮住第六层的 99 号。右边的人看得见 99 号的一角，视线却错过了第五层 67 号的中心。没有为两台相机切换星图。想把自己看见的那片天送给别人，记下种子、机位和星号就够了。

在 AstraCanvas 根目录打开或拍照。

```sh
shell_dir="@/projects/worlds/voyage/shell"
./astra-canvas studio "$shell_dir" --web --mode voxel
./astra-canvas render "$shell_dir" --camera left --width 1200 --height 1000 --out out/left.png
./astra-canvas render "$shell_dir" --camera right --width 1200 --height 1000 --out out/right.png
./astra-canvas render "$shell_dir" --camera right --param star=99 --out out/star-99.png
./astra-canvas render "$shell_dir" --camera all --seed 317 --width 1920 --height 1520 --out out/other-sky.png
./astra-canvas render "$shell_dir" --camera all --mode java --width 1920 --height 1520 --out out/shell-java.png
node buildings/projects/worlds/voyage/shell/check.mjs
```

- `pearl` 看白瓷螺壳，`gate` 看东码头，`drift` 走入星空，`crest` 看黄铜折射镜。
- 星图取整数 `seed`，默认 `240108`。也可传入非零整数参数 `skySeed` 单独指定星图。标记参数 `star` 取 1 至 160，给选中星点套上一只金圈，设为 0 撤去。图中深处还有不编号的星云尘。
- 在 [stars.ts](stars.ts) 里调用 `skyAtlas(seed)` 可得到每颗星的序号、层号、局部整格坐标与颜色。任何复用这一建筑的程序都可以读取同一份目录。若要对着自己找到的星星看，目标取该格坐标各分量加 0.5。
- [java.json](java.json) 把瓷片和金肋分别配给石英、白色陶瓦和金色木纹。七层原版玻璃叠起来会盖住远处的星点，所以玻璃只留在矮墙、背面的弧线与拱门上。上方的星点各自悬在七重球面上。
- [check.mjs](check.mjs) 在实际采样网格里核对入口、路线、可站位置、星点和视差。玻璃边框也会挡住视线，走路时台阶按最高一格计。未做游戏客户端实测。

## 拼接

局部方块 X 为 −48 至 45，Y 为 0 至 87，Z 为 −41 至 41。向 +X 接路。东码头边缘脚点为 `[45,7,10]`，地面格 Y=6，Z 从 7 到 13。星室内左右两处脚点所在格为 `[-3,7,-1]` 和 `[-1,7,-1]`，实际观星相机的眼睛位置见 [stars.ts](stars.ts)。上层从 `[22,7,9]` 往 −Z 爬至 `[22,32,-19]`，再绕过梯口去 `[10,32,8]`。

[porcelain.ts](porcelain.ts) 记录白瓷从小螺心到十片生长纹的展开，[observatory.ts](observatory.ts) 记录时盘、拱廊和仪器，[landing.ts](landing.ts) 记录潮门与码头。望远镜的节长和仰角参照共享库子午镜的试放结果调整过。为让连续模型和方块模式都能看见镜筒、三足和透镜，分别建出了这些部件。
