import { defineBuilding, type Camera, type Part } from "astra-canvas"
import art from "./art.ts"
import { planeLibrary } from "./plane.ts"

const { palette, fills, plane } = planeLibrary(art, { prefix: "etch", preview: "etcha6acac" })
// 近乎不透光的墨面避免在近百格后的底板上投出第二套字。只给白墨与游标单独发光。
for (const ink of Object.values(palette)) ink.opacity = 0.998
palette.etchdedbdd.glow = 0.42
palette.etch1ad5af.glow = 0.74

type Plate = [key: keyof typeof art, u: number, v: number, y: number, name: string]

// 图稿按 1672 × 941 展开。每条公式、每张剖面都能独立移动或隐藏。
const west: Plate[] = [
  ["power", 25, 33, -19, "功率"],
  ["efficiency", 199, 26, -28, "理想热效率"],
  ["heat", 34, 61, -24, "热量比"],
  ["pressure", 202, 67, -13, "驻点压强"],
  ["obliquity", 437, 60, -32, "曲柄连杆比"],
  ["mass", 23, 113, -16, "质量守恒"],
  ["force", 208, 128, -21, "气体作用力"],
  ["gear", 415, 113, -23, "分度圆"],
  ["cam", 394, 141, -39, "凸轮轴角速度"],
  ["console", 20, 159, -28, "迭代窗口"],
  ["solver", 36, 170, -17, "牛顿迭代"],
  ["piston", 10, 277, -7, "活塞与连杆"],
  ["volume", 22, 478, -16, "工作容积"],
  ["area", 20, 511, -24, "活塞面积"],
  ["slider", 22, 576, 50, "活塞销位置"],
  ["cycle", 23, 622, 44, "奥托循环示功图"],
  ["work", 114, 630, 50, "循环净功"],
  ["energy", 33, 800, 48, "循环能量平衡"],
]
const east: Plate[] = [
  ["transmission", 1170, 21, -29, "正时传动比"],
  ["bore", 1363, 22, -17, "排量"],
  ["projection", 1157, 85, -11, "连杆投影"],
  ["conrod", 1342, 87, -24, "倾角"],
  ["adiabatic", 1220, 127, -21, "可逆绝热过程"],
  ["density", 1375, 124, -35, "理想气体密度"],
  ["valve", 1453, 36, -9, "双顶置凸轮轴缸盖剖面"],
  ["wave", 1557, 266, -26, "简谐位移"],
  ["harmonic", 1493, 282, -18, "位移与时间"],
  ["frequency", 1553, 370, -12, "振动方程"],
  ["stroke", 1574, 508, -31, "行程"],
  ["ratio", 1580, 545, -16, "曲柄半径与连杆长度"],
  ["bank", 1418, 628, 50, "单列四缸顶视图"],
  ["torque", 1559, 798, 42, "转矩"],
]

function top(id: string, name: string, x: number, width: number, rect: Camera["rect"]): Camera {
  return { id, name, eye: [x, 1500, -47], target: [x, 0, -47], fov: 43, ortho: 870, fitAspect: width / 870, rect }
}

export default defineBuilding({
  name: "引擎手稿",
  namespace: "axiom-plates",
  params: { lift: 0, spread: 0, thickness: 1, paper: 0, outline: 1 },
  palette: {
    ...palette,
    paper: { name: "校样底纸", color: "#001615", texture: 0 },
  },
  fills,
  build({ params: { lift, spread, thickness, paper, outline } }) {
    const parts: Part[] = []
    if (paper > 0)
      parts.push({
        kind: "box",
        fill: "paper",
        id: "proof",
        center: [0, -58.5, -8],
        size: [1700 + 2 * Math.abs(spread), 1, 968],
      })
    function margin(id: string, name: string, list: Plate[], sign: number): Part {
      return {
        id,
        name,
        kind: "group",
        transform: { translate: [sign * spread, lift, 0] },
        children: list.map(([key, u, v, h, title]) =>
          plane(key, { name: title, at: [u - 836, h, v - 480], thickness, outline: outline > 0 }),
        ),
      }
    }
    parts.push(margin("west", "左页 · 热力循环", west, -1), margin("east", "右页 · 配气机构", east, 1))
    return parts
  },
  cameras: [
    top("main", "展开", 0, 1672, [0, 0, 0.62, 1]),
    top("west", "左页", -576, 520, [0.62, 0, 0.19, 1]),
    top("east", "右页", 576, 520, [0.81, 0, 0.19, 1]),
  ],
})
