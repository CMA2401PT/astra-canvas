import { loft, type Camera, type Leaf, type Point, type Point2 } from "astra-canvas"

// 机内轴系 X 为机首，Y 为背脊，Z 为右翼。绕体轴右倾，随后把机首向镜头转，再抬头。
// 画面上的斜率还受总图的俯角影响。投影之后仍能看清三角翼和垂尾。
export const attitude: Point = [21, -16.5, 16]
const [roll, yaw, pitch] = attitude.map(a => a * Math.PI / 180)
const [sr, sy, sp] = [roll, yaw, pitch].map(Math.sin)
const [cr, cy, cp] = [roll, yaw, pitch].map(Math.cos)

export function flight([x, y, z]: Point): Point {
  const u = y * cr - z * sr
  const v = y * sr + z * cr
  const a = x * cy + v * sy
  return [cp * a - sp * u, sp * a + cp * u, v * cy - x * sy]
}
export function cabin([x, y, z]: Point): Point {
  const a = x * cp + y * sp
  const b = y * cp - x * sp
  const c = a * sy + z * cy
  return [a * cy - z * sy, cr * b + sr * c, cr * c - sr * b]
}

export const swiftSun: Point = [126, 282, -177]
export const swiftStops = {
  window: [18.5, 4, 4.5],
  companion: [17.5, 3, 5.5],
  aisle: [-18.5, -7, -5.5],
} satisfies Record<string, Point>

export function swiftCameras(offset: Point = [0, 0, 0], relativeSun: Point = swiftSun): Camera[] {
  const move = ([x, y, z]: Point): Point => [x + offset[0], y + offset[1], z + offset[2]]
  const eye = ([x, y, z]: Point): Point => [x, y + 1.62, z]
  function lens(id: string, name: string, at: Point, target: Point, fov: number, ortho?: number): Camera {
    return { id, name, eye: move(at), target: move(target), fov, ...(ortho ? { ortho, fitAspect: 1.72 } : {}), rect: [0, 0, 1, 1] }
  }
  return [
    lens("swift", "快过日落 · 银燕", [103, 37, 159], [0, 0, 0], 26, 64),
    lens("swift-window", "银燕 · 朝阳舷窗", eye(swiftStops.window), relativeSun, 68),
    lens("swift-aisle", "银燕 · 机舱", eye(swiftStops.aisle), flight([23, 0.35, 0]), 72),
    lens("swift-side", "银燕 · 从云海望去", [0, 96, 427], [0, 0, 0], 36, 80),
    lens("swift-engines", "银燕 · 腹下的四道火", [-2, -224, 40], [0, -3, 0], 22, 89),
    lens("swift-companion", "银燕 · 你的邻座", eye(swiftStops.companion), relativeSun, 72),
    lens("swift-wake", "银燕 · 尾迹", [-81, 44, 383], [-81, -40, -10], 45, 183),
  ]
}

// 独立预览排成一张试飞样片，组合相机不带这套分镜。
export function flightSheet(): Camera[] {
  const frames: Record<string, Camera["rect"]> = {
    swift: [0, 0, 0.5, 0.375],
    "swift-side": [0.5, 0, 0.5, 0.375],
    "swift-engines": [0, 0.375, 0.5, 0.375],
    "swift-wake": [0.5, 0.375, 0.5, 0.375],
    "swift-aisle": [0, 0.75, 1/3, 0.25],
    "swift-window": [1/3, 0.75, 1/3, 0.25],
    "swift-companion": [2/3, 0.75, 1/3, 0.25],
  }
  return swiftCameras().map(c => ({ ...c, rect: frames[c.id] }))
}

// 把沿 Y 的放样转到机轴，留下面向轴线的局部坐标，供涂装和舷窗规则使用。
export function fusiform(id: string, fill: string, sections: { y: number, profile: Point2[] }[]): Leaf {
  const shape = loft(sections, { smooth: true, steps: 3 })
  shape.points = shape.points.map(([a, b, c]) => [b, -a, c])
  return { id, fill, ...shape }
}

export function section(x: number, y: number, z: number, ry: number, rz: number, power = 1) {
  const curved = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), power)
  const profile = Array.from({ length: 24 }, (_, i): Point2 => {
    const a = i * Math.PI / 12
    return [ry * curved(Math.cos(a)) - y, rz * curved(Math.sin(a)) + z]
  })
  return { y: x, profile }
}
