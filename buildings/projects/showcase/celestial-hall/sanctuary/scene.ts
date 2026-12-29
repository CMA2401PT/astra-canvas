import { defineBuilding, type Node, type Point, type Profile, type Sample } from "astra-canvas"
import halo, { haloPlan } from "@/shared/parts/special/metro-halo"
import censer, { censerPlan } from "@/shared/props/lighting/metro-censer"
import prism, { prismPlan } from "@/shared/props/lighting/metro-prism"
import crystal from "@/shared/props/lighting/arc-crystal"
import { finish, mount, revolve, stone } from "../stone.ts"

export const roof = 59
const skylight = { radius: 29, rays: 16, hub: 12 }
const haloRadius = haloPlan(skylight).r
const spring = 40
const octant = Math.PI / 4
const domeBase = roof + 6
const oculus = 88

// 八面殿的四个正面用贯通券，四个斜面退进一层做花窗。北券嵌一面星图。
function sanctuary({ local, params: { night } }: Sample) {
  const [u, y, v] = local.map(Math.floor)
  const x = Math.abs(u), z = Math.abs(v), a = Math.max(x, z), b = Math.min(x, z)
  const d = Math.max(a, Math.round((a + b) / Math.SQRT2))
  const { ashlar, bevel, tile, shade, lamp } = finish(night)
  if (d < 30 || d > 51) return
  const seam = Math.abs(b - 0.4142 * a)
  if (y >= 46) {
    if (d > (y === 52 || y === 53 ? 51 : y < 48 ? 48 : 49)) return
    if (d === 30) return y === 46 ? lamp : y === 47 ? "gold" : tile
    if (y === 46 || y === 52) return seam < 1.5 ? lamp : "gold"
    if (y === 49 || y === 50) return b % 6 < 2 ? (y === 50 ? "gold" : lamp) : shade
    return y === 48 ? tile : ashlar
  }
  const lip = Math.hypot(b, Math.max(0, y - 23)) - 14.6
  if (a >= 30 && lip < 0) {
    if (v !== -40) return
    const r = Math.hypot(x, y - 22)
    const rose = Math.abs(Math.sin(6 * Math.atan2(y - 22, u))) * r
    if (r < 2 || Math.abs(r - 11) < 0.7 || lip > -1) return lamp
    if (r < 4 || Math.abs(r - 13) < 1 || (r < 11 && rose < 2.4)) return "gold"
    if (r < 11) return rose < 5 ? "glass" : night ? "garnet" : "azure"
    if (b === 0 || (y < 12 && (b % 5 === 0 || y === 4))) return "brass"
    return (b + y) % 8 === 0 ? tile : "lapis"
  }
  if (d < 32 || d > 49) return
  if (a >= 32 && a <= 48 && lip < 6 && (lip < 2 || y > 23)) {
    if (lip < 1 || lip > 5) return "gold"
    if (lip < 2) return lamp
    if (b <= 1 && y > 37) return "gold"
    if (lip > 3 && lip < 4) return bevel
    return shade
  }
  const pier = Math.hypot(a - 40, b - 20)
  if (pier < 5.2) {
    if (y < 5 || y > 40) return y === 2 || y === 42 ? "gold" : y === 41 ? tile : ashlar
    if (y === 6 || y === 39) return "brass"
    if (pier > 4.3 && a !== 40 && b !== 20) return
    if (a === 40 || b === 20) return y % 9 === 0 ? lamp : tile
    return ashlar
  }
  if (y >= 44 || y < 3) return y === 44 || y === 1 ? "gold" : ashlar
  if (d > 46 || d < 34) return
  const window = Math.hypot((a - b) / Math.SQRT2, Math.max(0, y - 28))
  if (window < 8.2 && y >= 7) {
    if (d !== 41) return
    if (a === b || y === 28 || y === 9 || Math.abs(window - 6) < 0.6) return "gold"
    if (a - b === 6 && y > 9 && y < 28) return "brass"
    return Math.abs(a - b) + Math.abs(y - 21) < 5 ? lamp : night ? "garnet" : "glass"
  }
  if (window < 11.5 && y >= 5)
    return window < 9.1 || window > 10.5 || y === 5 ? "gold" : tile
  if (d === 34 || d === 46) {
    const gem = b + Math.abs(y - 42)
    if (gem < 4) return gem < 2 ? lamp : "gold"
    if (seam > 1.4 && y > 5 && y < 42) return
    return y === 4 ? "gold" : tile
  }
  if (seam < 2 || y === 5 || y === 42) return bevel
  return ashlar
}

// 鼓座绕轴转过半个开间，局部 +Z 指向转角。每一面排五樘金框狭窗。
function clerestory({ local: [x, y, z], params: { night } }: Sample) {
  const { ashlar, tile, shade, lamp } = finish(night)
  const angle = Math.atan2(Math.min(Math.abs(x), Math.abs(z)), Math.max(Math.abs(x), Math.abs(z)))
  const r = Math.hypot(x, z)
  const face = r * Math.cos(angle - octant / 2)
  const across = r * Math.abs(Math.sin(angle - octant / 2))
  const h = Math.floor(y) - roof
  if (h === 0 || h === 5) return face > 42 || face < 38 || across > 15 ? "gold" : tile
  if (across > 14.5) return across > 16 ? "gold" : ashlar
  const bay = Math.abs(across - 6 * Math.round(across / 6))
  const arch = Math.hypot(bay, Math.max(0, h - 3))
  if (arch < 1.55) {
    if (Math.abs(face - 40) > 0.62) return
    return bay < 0.8 || h === 4 ? lamp : night ? "garnet" : "glass"
  }
  return arch < 2.45 ? "gold" : shade
}

// 两条经线之间镶一颗八芒星，外圈用深色铜瓦压出星尖和肋脚的阴影。
function starTiles({ local: [x, y, z], params: { night } }: Sample) {
  const { tile, shade, lamp } = finish(night)
  const r = Math.hypot(x, z), angle = Math.atan2(x, z)
  const arc = Math.abs(angle - octant * Math.round(angle / octant)) * r
  const seam = r * octant / 2 - arc
  if (seam < 1) return "gold"
  if (seam < 2.6 || y < domeBase + 2) return shade
  if (r < 11 || Math.abs(r - 17) < 0.65) return "gold"
  const radial = Math.abs(r - 29)
  const ray = Math.min(arc, radial, Math.abs(arc - radial) / Math.SQRT2)
  const star = Math.hypot(arc, radial) + ray * 3
  if (star < 3) return lamp
  if (star < 7) return "gold"
  if (star < 9) return shade
  return tile
}

function cupola(night: number): Node[] {
  const { lamp } = finish(night)
  const axis: Point = [0.5, 0, 0.5]
  // 径高剖面的外弧也用作金肋的中心线。内弧沿同一轴心缩进，顶口不封。
  const rim: Profile = [
    [42.5, domeBase], [42, 69], [40.4, 73], [37.4, 76.5], [33.6, 79.5],
    [28, 82.5], [21, 85], [13, 87], [6, oculus],
  ]
  const inside = rim.map(([r, y]): [number, number] => [r * 0.94, domeBase + (y - domeBase) * 0.91])
  const nodes: Node[] = [
    {
      id: "drum", fill: "clerestory", params: { night }, transform: { rotate: 22.5, translate: axis },
      ...revolve([
        [40, roof], [47.5, roof], [47.5, 60], [45.5, 60], [45.5, 64], [48, 64], [48, domeBase],
        [40, domeBase], [40, 64], [41, 64], [41, 60], [40, 60],
      ], 8),
    },
    {
      id: "dome", fill: "starTiles", params: { night }, transform: { translate: axis },
      ...revolve([...rim, ...inside.reverse()], 64),
    },
    {
      id: "oculus", fill: "gold", transform: { translate: axis },
      ...revolve([[5, 86], [7, 86], [8.5, 88], [8.5, 89], [5, 89]]),
    },
  ]
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * octant
    const ray = (r: number, y: number): Point => [0.5 + r * Math.sin(angle), y, 0.5 + r * Math.cos(angle)]
    nodes.push(
      { id: "meridian-" + i, kind: "line", points: rim.map(([r, y]) => ray(r, y)), radius: 1.55, fill: "gold" },
      { id: "socket-" + i, kind: "point", center: ray(44, 66), radius: 1.65, fill: lamp },
      {
        id: "lantern-" + i, kind: "line", radius: 0.95, fill: "gold",
        points: [ray(6.5, oculus), ray(6.5, 93), ray(3, 95), ray(0, 96)],
      },
    )
  }
  nodes.push(
    { id: "lantern-eave", kind: "ring", center: [0.5, 93, 0.5], radius: 6.7, tube: 0.95, fill: "gold" },
    { id: "needle", kind: "cylinder", center: [0.5, 97, 0.5], height: 4, radius: 1.9, topRadius: 0.4, fill: "gold" },
    { id: "north-star", kind: "ellipsoid", center: [0.5, 97.5, 0.5], radii: [2.2, 0.9, 2.2], fill: lamp },
  )
  return nodes
}

export default defineBuilding({
  name: "暮星 · 八角观象殿",
  environment: "ink",
  params: { night: 0 },
  palette: stone,
  fills: {
    sanctuary: { name: "叠券、束柱与星图", preview: "pearl", apply: sanctuary },
    clerestory: { name: "八角高窗鼓座", preview: "pearl", apply: clerestory },
    starTiles: { name: "星芒铜瓦", preview: "jade", apply: starTiles },
    ceiling: {
      name: "二十四刻藻井", preview: "jade",
      apply({ local, params: { night } }) {
        const [x, y, z] = local.map(Math.floor)
        const edge = Math.max(Math.abs(x), Math.abs(z), Math.round((Math.abs(x) + Math.abs(z)) / Math.SQRT2))
        const r = Math.round(Math.hypot(x, z))
        // 悬环吊杆在半径 27 处落到环梁。井壁向上逐层退开，贯通鼓座。
        if (edge > 51 || r < haloRadius - 4 + 3 * (y - 54)) return
        const { ashlar, tile, shade, lamp } = finish(night)
        if (y === 54 && edge < 32) {
          const rib = Math.abs(Math.sin(12 * Math.atan2(x, z))) * r
          if (r === haloRadius - 4 || r % 8 === 0 || rib < 5) return "gold"
          return r % 8 === 4 && rib > 0.95 * r ? lamp : "lapis"
        }
        if (edge < 47 && y > 54 && y < roof - 1) {
          if (r > 30 + 3 * (y - 54)) return
          return y === 56 ? "gold" : tile
        }
        if (edge === 51 || edge === 47) return y === 56 ? "gold" : ashlar
        return y === 55 ? tile : y === 56 ? shade : ashlar
      },
    },
  },
  build(ctx) {
    const night = ctx.params.night
    const { tile, lamp } = finish(night)
    const lantern = { links: 2, radius: 6, tone: night ? 0 : 1 }
    const table = { diameter: 21, stem: 2, tone: night ? 2 : 1 }
    const hook = spring + 2
    if (hook - censerPlan(lantern).height <= prismPlan(table).height) throw Error("灯盘上方净空不足")
    const nodes: Node[] = [
      { id: "arcade", kind: "box", size: [103, 54, 103], center: [0.5, 27, 0.5], fill: "sanctuary", params: { night } },
      { id: "cornice", kind: "box", size: [103, 5, 103], center: [0.5, 56.5, 0.5], fill: "ceiling", params: { night } },
      ...cupola(night),
      mount(ctx, "skylight", halo, [0, spring, 0], { ...skylight, tone: night ? 2 : 0 }),
      mount(ctx, "censer", censer, [0, hook, 0], lantern, { hanging: true }),
      mount(ctx, "dais", prism, [0, 0, 0], table),
      {
        id: "rose", fill: "gold", transform: { translate: [0.5, hook, 0.5] },
        ...revolve([[0.8, 0], [4.5, 0], [4.5, 1], [2.5, 3], [4, 5], [4, 6], [0.8, 6]]),
      },
      { id: "axle", kind: "cylinder", center: [0.5, hook + 3, 0.5], radius: 0.9, height: 6, fill: "brass" },
      { id: "pin", kind: "cylinder", center: [0.5, hook + 6.5, 0.5], radius: 2.1, height: 1, fill: lamp },
    ]
    // 吊杆从悬环外沿的白石带向上接到藻井。
    for (let i = 0; i < 8; i++) {
      const x = Math.round((haloRadius - 2) * Math.cos(i * octant))
      const z = Math.round((haloRadius - 2) * Math.sin(i * octant))
      nodes.push({
        id: "suspend-" + i, kind: "cylinder", center: [x + 0.5, 49, z + 0.5], height: 10,
        radius: 0.9, topRadius: 2.1, fill: i % 2 ? tile : "gold",
      })
    }
    for (const x of [-18, 18]) for (const z of [-17, 17]) {
      nodes.push(mount(ctx, "altar-" + x + "-" + z, crystal, [x, 0, z], {
        radius: 5, height: 21, tone: 1 - night,
      }))
    }
    return nodes
  },
})
