# 花火云津 · 2027 丁未灯会

从八瓣花心广场出发，向北过桥登云津门，往南逛年货街，向西猜灯谜，向东跳二十七盏花灯。出生脚位为 `(0.5, 65, 58.5)`，面北仰望金羊。主城横跨 X、Z 各 −250 到 250 格。

在 AstraCanvas 仓库根目录打开工程或导出方块。

```sh
./astra-canvas studio "@/projects/worlds/year-of-the-ram" --mode voxel --web
./astra-canvas export "@/projects/worlds/year-of-the-ram" --out out/yunjin.schem
```

## 可玩存档

单独的 `.schem` 保存建筑和方块机关。要包含中文路牌、年货、灯会帖、传送、集印、跑酷存档点和烟花秀，请从上面的导出继续构建 Java 26.3 存档。需要本机已安装该版本和依赖库、JDK 25、Bash、Python 3 和项目使用的 Node.js。默认查找 macOS Apple Silicon 的游戏目录，可用环境变量 `MINE` 和 `JHOME` 指向本机 Minecraft 目录和 JDK。

在仓库根目录执行以下命令。每次重建使用新的输出目录，以免覆盖已有存档。

```sh
work=$(mktemp -d "$PWD/out/yunjin.XXXXXX")
cp -R buildings/projects/worlds/year-of-the-ram/minecraft/. "$work/"
(
  cd "$work" || exit 1
  set -e
  node ../../buildings/projects/worlds/year-of-the-ram/minecraft/stations.ts
  python3 -B festival/festival.py
  ./run.sh Yunjin book -
  ./run.sh Yunjin build ../yunjin.schem Yunjin2027
)
echo "$work/generated/Yunjin2027"
```

将输出的 `Yunjin2027` 文件夹复制到游戏的 `saves`。进城后打开《灯会帖》，输入 `/trigger yunjin` 可找回路引。玩法依赖本城的绝对坐标，存档默认使用冒险模式、静止夜空和和平难度。
