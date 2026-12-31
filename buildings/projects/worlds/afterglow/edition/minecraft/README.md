# 日出存档

这里把 AstraCanvas 导出的整幅图纸转换成 Minecraft Java 版 26.3 可直接读取的创造世界。图纸保留原点，导览书使用同一张地图里的脚位和视线。主世界数据包扩展了建造高度，让港口和云上的窗同时存在，天空停在清晨。

解压交付的存档后，把含有 `level.dat` 的 `FirstLight` 文件夹放到对应实例的 `saves` 目录。保留随附的 `datapacks/FirstLight` 目录，游戏需要用里面的维度定义读取高空。

## 在地图里

第一次进入时，玩家站在桅顶，面朝港口。右键打开《第一万零一页》，点击青色地名可以传送。输入 `/trigger dawn` 能重新打开聊天路标，选择「天空」可翻到高处的站点。

书的末页是旁观视角。要恢复创造模式，点聊天栏的「回港」或输入 `/trigger dawn set 3`。

站在日光总馆的两枚地钉上，望向的是同一格日面。客户端视距也受垂直距离影响，馆内看不到云上的全程。选末页的「穿过天窗」，视角会沿着同一束光移到云隙。能否一次看清整个港湾取决于本机视距。

## 从图纸生成

在 AstraCanvas 根目录运行以下命令。需要 Python 3、JDK 25 和已在本机安装的 Java 版 26.3。脚本沿用 `year-of-the-ram/minecraft` 的 `env.sh` 和 `BookMetrics.java`，前者定位离线依赖，后者按原版字体检查书页。

`MINE` 指向游戏目录，`JHOME` 指向 JDK 根目录。默认使用 macOS 启动器的标准位置。脚本只把类文件、临时数据和存档写到 `out/daybreak/java`，无需登录。

```sh
edition=buildings/projects/worlds/afterglow/edition/minecraft
map=out/daybreak/java/FirstLight.schem
export ATLAS=../FirstLight/Visit/atlas.json
./astra-canvas export @/projects/worlds/afterglow --out "$map"
"$edition/run.sh" check "$map"
"$edition/run.sh" build "$map" FirstLight
"$edition/run.sh" verify "$map" FirstLight
```

`ATLAS` 必须指向对应图纸的机位文件。默认出生站点为 `mast`，可通过 `LANDING` 指定另一处有完整地面的站点。构建成功后，成品在 `out/daybreak/java/generated/FirstLight`。要保留多份存档，给构建与复核命令传入同一个新名称。

## 校验范围

`check` 用原版加载器解析数据包和书页，核对站立碰撞箱、天窗和舷窗的日光路径。`build` 从压缩图纸中流式读取方块，分带计算天空光和方块光。每带向外多取两排相邻区块，让原版引擎为边缘空区正确分配光照。

每带落盘后都会重新打开区域文件，比较所有方块状态、群系、方块实体、高度图和照明。单独的 `verify` 命令再把计算边界平移半带，复核原来各带交接的地方。校验日志中的实际计数来自输入图纸和读回的原版区块。
