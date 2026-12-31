import type { Group, Leaf, Point, Sample } from "astra-canvas"
import { flight, fusiform, section } from "./flight.ts"

function nacelle(id: string, z: number): Group {
  const outer = Math.abs(z) > 11
  const y = outer ? -4.01 : -4.22
  const exhaust = outer ? -46.6 : -47.5
  const stations = [
    [exhaust, 1.56, 1.63, 1], [exhaust + 2.8, 1.87, 1.93, 0.79],
    [-40.7, 2.1, 2.11, 0.64], [-34, 2.24, 2.26, 0.46],
    [-25, 2.37, 2.21, 0.37], [-17.4, 2, 2.08, 0.31], [-13.6, 1.71, 2.04, 0.22],
  ]
  const shell = fusiform("shell-" + id, "nacelle", stations.map(([x, ry, rz, power]) =>
    section(x, y + 0.16 * Math.max(0, (-x - 38) / 9), z, ry, rz, power)))
  shell.params = { exhaust, z, y }
  const children: Leaf[] = [
    shell,
    { id: "hanger-" + id, fill: "brace", kind: "box", center: [-28, -2.29, z], size: [26, 1.45, 2.8] },
    { id: "throat-" + id, fill: "carbon", kind: "box", center: [-13.65, y, z], size: [1.15, 2.3, 2.97] },
    { id: "hot-" + id, fill: "ember", kind: "ellipsoid", center: [exhaust, y + 0.13, z], radii: [1.02, 1, 0.98] },
  ]
  return { id, name: "双联短舱 · " + (outer ? "外" : "内"), kind: "group", children }
}

export function nacelleColor({ local: [x, y, z], params: p }: Sample) {
  if (x < p.exhaust + 1.2) return "carbon"
  if (x < p.exhaust + 2.5) return "joint"
  if (x < -41.2) return "brace"
  if (x > -14.8) return "steel"
  if (Math.abs(z - p.z) > 1.8 && (x < -37.4 || x > -20)) return "brace"
  if (Math.abs(x + 27.3) < 0.58 || Math.abs(x + 34) < 0.57) return "joint"
  return y < p.y - 1.75 ? "carbon" : y < p.y ? "shadow" : "steel"
}

export function engines(): Group {
  const children: Group[] = []
  for (const side of [-1, 1]) {
    const key = side < 0 ? "port" : "starboard"
    children.push(nacelle(key + "-in", side * 8.56), nacelle(key + "-out", side * 13.28))
  }
  return { id: "engines", kind: "group", name: "四组发动机", children }
}

export function streamColor({ along, distance, params, random }: Sample) {
  const t = along / 210
  const edge = distance / (0.72 + 0.78 * t)
  if (edge > 1.27 || t > 1) return
  const loss = 1.6 * Math.max(0, t - 0.32) ** 1.4 + 0.28 * Math.max(0, edge - 0.64)
  if (random() < loss + (params.fine ? 0.18 : 0)) return
  if (edge < 0.72 && t < 0.46) return "steam"
  return t < 0.61 && random(2) > 0.37 ? "mist" : "haze"
}

// 先从四个喷口沿机身切向后退，再让尾流向左下方逐渐弯去。
export function wakes(fraction: number): Group {
  const children: Leaf[] = []
  for (const side of [-1, 1]) for (const outer of [false, true]) {
    const [x, y, z] = flight([outer ? -47.8 : -48.8, outer ? -3.88 : -4.06, side * (outer ? 13.28 : 8.56)])
    const points = Array.from({ length: 36 }, (_, i): Point => {
      const t = i / 35 * fraction
      const drift = Math.min(1, t * 1.35)
      return [
        x - 184 * t,
        y - 52.8 * t - 37 * t ** 2 + (outer ? 1.2 : -1.2) * Math.sin(t * 7.4) * drift,
        z - 56 * t + 76 * t ** 2 - 28 * t ** 3 + (outer ? -1 : 1) * side * 1.6 * Math.sin(t * 5),
      ]
    })
    children.push({
      id: (side < 0 ? "left-" : "right-") + (outer ? "out" : "in"),
      kind: "line", fill: "stream", radius: outer ? 1.46 : 1.1, params: { fine: +outer }, points,
    })
  }
  return { id: "wake", name: "转向晨线的四道凝结尾迹", kind: "group", children }
}
