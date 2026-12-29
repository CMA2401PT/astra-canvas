# 悬掌与长袖

`hand` 沿五根指骨的空间曲线放样，另做甲片与甲缘。掌弓、大小鱼际和腕部共用一圈圈截面。墨线落在朝向观众的棱边，背面保留肌腱的起伏。

`drape` 的银边环抱手腕，两道细滚边接入扇褶。衣角向背面卷回，左右后襟的扬起方向略有不同。网点用斜交的经纬线生成。两个子目录各自提供 Java 方块绑定。

手腕是局部坐标原点。总装里的 `reach` 控制两臂各向外移多少格，`lift` 控制双手朝观众抬起多少格，默认均为零。在 AstraCanvas 根目录可单独检查掌纹、侧面和衣摆。

```sh
sh astra-canvas render "@/projects/worlds/axiom/gesture" --camera all --width 1600 --height 1040 --out out/gesture.png
sh astra-canvas render "@/projects/worlds/axiom/gesture/hand" --camera profile --mode java --out out/fingers.png
sh astra-canvas evaluate "@/projects/worlds/axiom/gesture" --part west-cloth
```
