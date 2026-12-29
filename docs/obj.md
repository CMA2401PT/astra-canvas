# 把 Wavefront OBJ 变成一栋可嵌套的建筑

`importOBJ` 把 OBJ/MTL 文本转换为标准 `defineBuilding`，支持表面与实心两种体素化模式，可独立打开、缩放与嵌套。示例见南岛的[白帆信标](../buildings/projects/worlds/atlas/islands/beacon/scene.ts)（模型 [beacon.obj](../buildings/projects/worlds/atlas/islands/beacon/beacon.obj)、材质 [beacon.mtl](../buildings/projects/worlds/atlas/islands/beacon/beacon.mtl)）。

```sh
./astra-canvas studio "@/projects/worlds/atlas/islands/beacon" --web
./astra-canvas render "@/projects/worlds/atlas/islands/retreat" --out out/island.png
```

## 导入本地文件

从工作台根目录执行。把第一条命令中的路径替换成你的文件，输出目录使用一个尚未存在的名字。

```sh
./astra-canvas import "models/门楼.obj" --out out/gate
./astra-canvas evaluate out/gate
./astra-canvas render out/gate --mode model --out out/gate-model.png
./astra-canvas render out/gate --out out/gate-voxel.png
./astra-canvas studio out/gate --web
```

命令会把模型和引用的材质复制到新目录，生成 `scene.ts`。它按 OBJ 里的 `mtllib` 相对于原模型查找材质库。要指定另一个材质库、把整个单体填实或统一改变比例，可使用以下形式。

```sh
./astra-canvas import buildings/projects/worlds/atlas/islands/beacon/beacon.obj --out out/lamp --solid --mtl buildings/projects/worlds/atlas/islands/beacon/beacon.mtl --scale 0.5
./astra-canvas evaluate out/lamp --param scale=0.25
```

单位是一格，Y 轴朝上。默认保留文件中的原点和比例，`--scale` 写入新建筑的默认 `scale` 参数。上面的第二条命令临时将原模型缩到四分之一。大体量模型建议先缩小并检查边界，再逐步调到目标比例。

## 调整材质和方向

也可以把 OBJ 与 MTL 放在自己的建筑目录中，手写入口。工作台会将导入的两个文本文件打包给模型预览、体素工作线程和无头渲染共用。使用普通 Node.js 直接运行脚本时，可用 `readFile` 读取文本再传给 `importOBJ`。

```ts
import { importOBJ } from "astra-canvas"
import mesh from "./model.obj"
import mtl from "./model.mtl"

export default importOBJ(mesh, {
  name: "门楼",
  namespace: "gate",
  mtl,
  scale: 0.5,
  transform: { rotate: [-90, 0, 0], translate: [0, 1, 0] },
  materials: {
    Stone: "marble",
    Brass: { name: "鎏金", color: "#f3c15e", pattern: "metal", texture: 0.12 },
  },
})
```

- `transform` 作用在整件模型上。先应用建筑参数 `scale` 和局部 `transform.scale`，再旋转、平移。示例中的 X 轴负 90 度适用于原文件以 Z 轴朝上的情况。
- `materials` 按 OBJ 原始 `usemtl` 名称匹配。值可以是内置材质名或完整的局部材质定义。没有 MTL 时，有名材质先用中性灰，仍可按名称替换。需要全件统一使用一个内置填充或材质时，传入 `fill`。
- `namespace` 默认按建筑名生成。两个同名建筑同时出现在场景中时，给它们不同的命名空间。复用同一个建筑定义时可共享材质。

## 表面和实心

默认按 `o`、`g`、`usemtl` 分组生成薄面。各组可以分别选中、变换或更换填充。无厚度时会留下所有接触到面的格子。与格子边界完全重合的薄面取坐标向下取整的一侧。需要厚墙时使用 `thickness`，沿每个三角面的法向双向挤出。厚壳和实体可使用 `sampling` 指定格心、接触或覆盖率采样。

`solid: true` 要求一个连通的封闭单体，每条边恰好属于两个面。导入时会合并坐标相同的接缝顶点，检查开放边并统一法向。若文件里有多栋封闭建筑，分别导入后再组合。对存在自交、缝隙或非流形边的网格，建议先在建模软件中修复或改用表面模式。

多材质实心会根据离格心最近的三角面给内部上色。连续模型的实心预览使用第一组材质，切到体素视图可查看各面分色。实心模式不支持额外的 `thickness`。

## 复用同一个文件

把以下脚本放在与 `gate` 同级的另一个作品目录中，就能以两个尺寸使用同一个模型。

```ts
import { defineBuilding } from "astra-canvas"
import gate from "../gate/scene.ts"

export default defineBuilding({
  name: "两座门楼",
  build({ place }) {
    return [
      place("north", gate),
      place("south", gate, {
        params: { scale: 0.35 },
        transform: { rotate: 180, translate: [0, 0, 60] },
      }),
    ]
  },
})
```

## 支持范围

读取 `v` 的 XYZ 分量、`f` 多边形面、正负顶点索引、带斜线的顶点引用、分组和材质名称。平面凹多边形会先投影再三角化。MTL 支持 `newmtl`、`Kd` 三个颜色分量以及 `d`、`Tr` 透明度。贴图、UV、逐顶点颜色、法线、点线图元、自由曲面和动画不参与转换。导出前请将需要的曲面转成网格。
