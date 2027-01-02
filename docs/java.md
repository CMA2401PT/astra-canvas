# 从视觉材质到 Java 方块

AstraCanvas 把视觉创作与 Minecraft 方块选材解耦：填充函数只输出抽象材质名（如 `rail`），交付前再通过 `java.json` 把它映射到具体 Java 方块（如 `minecraft:iron_bars` 或 `minecraft:oak_fence`）。原理见[架构说明](architecture.md)。

先打包一份副本，便于在工作台里对比同一机位下的体素与 Java 效果：

## 在工作台试选

```sh
./astra-canvas pack "@/projects/garden" --defaults --out out/garden-study
./astra-canvas studio out/garden-study --mode java --web
```

1. 在底部点「绑定」。左侧按建筑列出当前场景实际用到的视觉材质和格数。搜索「铁护栏」，或先在画布点一下路旁的栏杆再开面板。看不到的格子可以在体素模式点选，再从「更多」打开「绑定 Java 方块」。
2. 右侧搜索「木 栏杆」或输入 `oak_fence`。不输入时，形状相符且颜色接近的候选靠前。也可从下拉菜单筛选玻璃板与栏杆、栅栏、台阶等。首批展示 30 种，点「显示更多」继续看。
3. 选中缩略图，查看底部的目标方块和可选属性。连接方向保持「自动连接」即可。只有点「绑定」或「解除绑定」才写入文件。可以连续改几种材质，按 Esc 关面板看整座建筑。
4. 切回体素比较。未绑定的格子只在 Java 视图中留空。新建筑初次打开 Java 时可能完全空白，点「绑定」再勾「仅未绑定」即可开始。左侧隐藏建筑或只显示某个实例，可以缩小选材范围。

## 绑定跟着哪一座建筑走

每个直接产生方块的建筑可以在 `scene.ts` 旁存一份可选的 `java.json`。其他入口如 `gate.ts` 对应 `gate.java.json`。纯布局父级无需收集子建筑的方块。以`山麓花园`为例，文件中的两条映射就能决定整条路的护栏和台阶。

```json
{
  "rail": "minecraft:iron_bars",
  "step": "minecraft:smooth_quartz_slab"
}
```

- 建筑私有材质由定义它的文件绑定，键是局部材质名。使用内置共享色样时，由产生该格子的建筑绑定。因此，两座不同的建筑可以把相同的 `wood` 分别映射为樱花原木和云杉木板。附着笔触跟随所属部件，未附着的共享色样由入口负责。
- **同一个文件的所有实例共用绑定**，包括其他工程对共享库的引用。想独立试色可以像上面那样先打包一份副本。`pack` 会带上引用链中的绑定文件，即使传入 `--defaults`。绑定与 `edits.json` 分开，点击绑定立即保存，画布撤销不会回退绑定。
- 从外部编辑绑定文件时，Java 视图会在面板关闭后检测变化。未识别的名称或状态会标出错误、对应格子留空。先按原顺序处理形体覆盖和笔触，再映射最终格子。未绑定处不会重新露出同一格被覆盖的旧材质。

## 给 agent 的查找与检查

```sh
./astra-canvas blocks 铁栏杆
./astra-canvas blocks --shape slab --color '#e7e2d5' --limit 6
./astra-canvas blocks oak_stairs
./astra-canvas bindings "@/projects/garden" --missing
./astra-canvas render "@/projects/garden" --mode java --camera all --out out/garden-java.png
```

`blocks` 返回候选数量、方块 ID、中文检索名、形状、代表色、默认属性和各属性可用值。可用的形状有 `cube`、`glass`、`leaves`、`slab`、`stairs`、`fence`、`pane`、`wall`、`flower`、`door`、`light`、`fluid`、`other`。中文检索名用于找方块，写入文件时使用 Java ID。

`bindings` 按实际出现的建筑文件和材质键统计。未绑定项会给出最多三个候选，建议只作参考。写入时使用返回的 `file` 和 `key`，省略 `--file` 时默认写入根建筑的定义文件。下面的命令只改新花园中的树。

```sh
./astra-canvas new out/sakura
./astra-canvas bindings out/sakura --missing
./astra-canvas bindings out/sakura --file ./tree/scene.ts --bind 'wood=cherry_log[axis=y]'
./astra-canvas render out/sakura --mode java --out out/sakura-java.png
./astra-canvas bindings out/sakura --file ./tree/scene.ts --unbind wood
```

属性只需填写想固定的部分，例如 `minecraft:oak_stairs[facing=west,half=top]`。栅栏、栏杆、玻璃板和墙会根据相邻方块推断水平连接，跨建筑和分块边界也能连接。显式设置的方向优先。选材卡片为便于辨认会展示示例连接，不会把它写入文件。

## 导出 Java 建筑

在「更多」里点「导出 Java 建筑 .schem」。模型、体素和 Java 视图都能使用。比如在「星海图志」中选择南岛的白帆信标，按 S 只显示这一座，再导出就只会得到信标。按 Esc 恢复全景后可以导出整座城市。

- **范围取决于场景**。包括当前参数、手修和「单独试验」里的临时改动，排除隐藏部件。仅选中部件、转动相机或放大画面都不会裁剪建筑。导出操作本身不会保存试验修改。
- **未绑定的位置写为空气**。完成时显示已导出和未绑定格数。当前范围全空、全部未绑定或绑定的方块状态有误时，会解释原因并停止导出。用 `bindings --missing` 找到对应建筑与材质。
- **粘贴原点在包围盒最小角**。取所有可见体素的 XYZ 最小值，包括尚未绑定的格子。文件内的偏移量为零，`Metadata.AstraCanvas.Min` 记录原作的最小坐标。Y 轴向上，保留相对位置和朝向。
- **按预览连接**。使用与 Java 视图相同的邻接规则生成每格的栏杆、玻璃板和墙状态。导出时补全含水属性的默认值，树叶默认设置 `persistent=true` 来保留造型，显式指定的 `persistent=false` 仍然生效。

命令行可直接导出，无需 Chrome。文件已存在时需显式加 `--force` 才会覆盖。命令返回文件路径、尺寸、原作最小坐标、调色板条目数（含空气）、已绑定格数和未绑定格数。

```sh
./astra-canvas export "@/shared/landmarks/fantasy/lotus-lantern" --out out/forms.schem
./astra-canvas export "@/projects/worlds/atlas" --solo islands/retreat/beacon --out out/beacon.schem
./astra-canvas export "@/projects/worlds/atlas" --defaults --out out/atlas.schem
```

要在 WorldEdit 中使用，把文件放进对应的 `schematics` 目录，用 `//schem load forms.schem` 加载。用 `//paste -n` 检查范围，再用 `//paste -a` 跳过空气。其他方块仍会覆盖目标位置，请先在测试区域确认。详见 [WorldEdit 剪贴板说明](https://worldedit.enginehub.org/en/latest/usage/clipboard/)。

文件采用 [Sponge Schematic v3](https://github.com/SpongePowered/Schematic-Specification/blob/master/versions/schematic-3.md) 的 GZip 大端 NBT。与默认资源对应的目标为 [Java 26.3](https://minecraft.wiki/w/Java_Edition_26.3)，`DataVersion=5023`。旧版本可能缺少部分方块。导出内容为方块和状态，不包含实体、生物群系、箱子物品、告示牌文字或完整存档。游戏中的重力、流水、植物存活和邻居更新可能改变造型。

大地图直接按 16³ 调色板分块（`SectionTile`）扫描并分段压缩空气与均匀块，零稀疏哈希表开销。文件格式要求每一边不超过 65,535 格，编码后的方块数据不超过 2,147,483,647 字节。即使文件压缩后很小，读取端仍可能按包围盒体积申请内存。建议先用单个建筑测试粘贴，再导入整座城市。

导出后可以在工作台重新导入 `.schem`，检查方块和朝向。

## 资源和精度

模型与体素创作不需要游戏资源。Java 预览、查找和导出需要同版本的方块表 `tables.zip` 与浏览器默认材质包 `default-materials.zip`。也可用包含 `browser-materials/default-materials.zip` 的配套 `render.zip` 代替独立材质包。

将两份文件放入仓库下的 `.astra/java/`，或设置 `ASTRA_JAVA_ASSETS` 为存放它们的目录。服务优先使用环境变量指定的目录，同一目录中的独立材质包优先于合集。更换资源后重启工作台。仓库与作品包均不附带这些压缩包。

这套资源将朝向、连接等状态归到 1,279 种可预览的方块名下。视图使用资源中的模型、纹理和透明区域。实际光照、着色、透明层的遮挡和部分连接与游戏可能有差异。当前不模拟方块更新、流体或红石，也不会自动补齐门的另一半。

[星海图志](../buildings/projects/worlds/atlas/README.md)的海域示范了按外观选材。为了保留浅滩和深海的颜色分区，[地形文件](../buildings/projects/worlds/atlas/terrain/java.json)用五种实心方块近似原来的 24 档水深。想让海面使用水，可以单独调整这个文件。
