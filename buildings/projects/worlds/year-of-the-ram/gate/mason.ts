import { place, type Building, type Fill, type Node, type Point } from "astra-canvas"

export const signs = [-1, 1] as const
export type Data = Record<string, number>
export type Paint = (x: number, y: number, z: number, parameters: Data, random: (salt?: number) => number) => string | undefined

export function paint(name: string, preview: string, get: Paint): Fill {
  return {
    name,
    preview,
    apply({ local: [x, y, z], params, random }) {
      return get(Math.floor(x), Math.floor(y), Math.floor(z), params, random)
    },
  }
}

// 按格号写两端闭合的局部范围。谱线、坡度均在子件本地求值，移动后纹样不变。
export function box(id: string, fill: string, a: Point, b: Point = a, params?: Data, translate?: Point): Node {
  const mid = (i: number) => (a[i] + b[i] + 1) / 2
  const span = (i: number) => Math.abs(a[i] - b[i]) + 1
  const center: Point = [mid(0), mid(1), mid(2)]
  const size: Point = [span(0), span(1), span(2)]
  return { id, kind: "box", fill, center, size, params, transform: translate && { translate } }
}

export function at(id: string, design: Building, p: Point, params?: Data, seed?: number, rotate?: number): Node {
  return place(id, design, { params, seed, transform: { translate: p, rotate } })
}

export function limit(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(value)))
}

export function terraceEdge(n: number, h: number) {
  if (n % 5 === 0) {
    if (h === 1) return "carved"
    if (h === 2) return "pearl"
    if (h === 3 && n % 10 === 0) return "sun"
    if (h === 3 || (h === 4 && n % 10 === 0)) return "pearlStep"
  } else {
    if (h === 1) return "rail"
    if (h === 2) return "marbleStep"
  }
}
