# 暮星观象殿 · 几何塑形与奇幻展廊 (`@/projects/showcase/celestial-hall`)

演示回转网格（`revolve`）、三维脊线盘龙（`defineSplineWyrm`）、布尔雕刻圣殿与昼夜双色调切换（`night = 0 | 1`）的高阶几何特性示例。

## 核心演示特性

- **回转体与三维脊线扫掠**（`stone.ts`、`scene.ts`）：东峰青金盘龙沿螺旋脊线盘升并探向湖面激起水纹；主峰守护雕像（`seraph-vigil`）背负双倒角立体三十二芒日冕与黄道悬坠星环。
- **古典与天文构件精确贴地**（`mount()`）：自动测量变换后的包围盒底面/顶面，将古典圆厅（`forum-rotunda`）、门廊（`forum-portico`）、浑天星仪（`meridian-orbit`）与折射望远镜（`meridian-scope`）严丝合缝安置于子午星台。
- **昼夜双态材质表**（`terrace/`、`sanctuary/`）：`night=0` 呈现晨曦白石与青铜孔雀蓝，`night=1` 切换为星夜黑曜石与鎏金赤铜。

## 常用命令

```bash
./astra-canvas evaluate "@/projects/showcase/celestial-hall"
./astra-canvas render "@/projects/showcase/celestial-hall" --camera grand --out out/celestial-hall.png --force
```
