import { defineBuilding, type Fills } from "astra-canvas"
import { Assembly, contour, vertical, type Plan } from "../kit.ts"
import { shell, mod, sharedFills } from "../finishes.ts"

const fills: Fills = {
  ...sharedFills,
  skin: {
    name: "深海蓝双层幕墙",
    preview: "mist",
    apply({ local: [x, y] }) {
      const u = Math.floor(x),
        v = Math.floor(y)
      if (mod(u, 12) === 0) return "ink"
      if (mod(v, 8) === 0) return mod(u, 12) === 11 ? "aegean" : "ocean"
      if (mod(u, 12) === 1 && mod(v, 8) === 6) return "teal"
      return "mist"
    },
  },
  vent: {
    name: "折板冷却阵列",
    preview: "lead",
    apply({ local: [x, y, z], params: { d, w } }) {
      if (y < 1 && x > 8 && x < w - 4) return
      const edge = Math.floor(d + 3 - Math.abs(z)),
        v = Math.floor(y)
      if (edge === 0) return "brass"
      if (edge === 1) return "gilt"
      if (edge <= 3) return "milk"
      if (edge === 4) return "column"
      if (edge === 5) return "ink"
      const step = Math.floor(x > w * 0.67 || x < 6 ? y : x)
      const lr = mod(step, 14)
      if (lr === 0) return "column"
      if (lr === 1) return "ink"
      if (Math.abs(z) < 1) return lr < 9 ? "aegean" : "pulse"
      if (edge === 6) return v < 8 ? "russet" : "copper"
      return lr % 2 === 0 ? "lead" : "coal"
    },
  },
  pipe: {
    name: "冷媒拾取带",
    preview: "brass",
    apply({ along }) {
      const k = Math.floor(along) % 9
      return k === 0 ? "ink" : k === 1 ? "brass" : "copper"
    },
  },
}

/** Intersect the true profile with a mezzanine. This keeps the roof wedge
 * sealed without rasterizing all the empty corridors between the racks. */
function span(outline: Plan[], y: number): Plan {
  const xs: number[] = []
  for (let i = 0; i < outline.length; i++) {
    const [x0, y0] = outline[i],
      [x1, y1] = outline[(i + 1) % outline.length]
    if (y0 <= y !== y1 <= y) xs.push(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0))
  }
  return [Math.ceil(Math.min(...xs)), Math.floor(Math.max(...xs))]
}

function storeys(outline: Plan[], w: number, h: number, d: number, bay: number) {
  const node = new Assembly("shelves")
  const floors: number[] = []
  for (let y = 0; y < h - 5; y += 8) {
    const [a, b] = span(outline, y + 0.25)
    if (b < 24 && y > 8) break
    floors.push(y)
    // Except at the base, the row of cells below the landing is the deck.
    const y0 = y - 1
    node.box("floor-" + y, "runner", a, y0, -d, b, y, d)
    const [low, high] = span(outline, y + 6.75)
    const start = Math.max(a, low, 1),
      end = Math.min(b, high, w - 1)
    if (end - start < 3) continue
    for (const dir of [-1, 1]) {
      const z = dir < 0 ? -d + 2 : d - 3
      node.box("rack-" + dir + "-" + y, "rack", start, y, z, end, y + 7, z + 1)
      node.box(
        "fiber-" + dir + "-" + y,
        dir > 0 ? "aegean" : "copper",
        start,
        y + 6,
        dir < 0 ? z + 1 : z - 1,
        end,
        y + 7,
        dir < 0 ? z + 2 : z,
      )
    }
    if (end > 33) {
      node.box("drive-" + y, "rack", 30, y, -1, end - 2, y + 6, 1)
      node.box("feed-" + y, "lead", 30, y + 6, -1, end - 2, y + 7, 1)
    }
    if (end > 27) node.box("riser-" + y, "lamp", 26, y, 1, 27, y + 7, 2)
    for (let x = 5; x < end - 1; x += 12) {
      if (x > start + 1) node.box("cross-" + y + "-" + x, "pulse", x, y + 6, -d + 3, x + 1, y + 7, d - 3)
    }
  }

  for (const y of floors.slice(1)) {
    const flip = y % 16 === 0
    const z = flip ? 1 : -4
    node.box("well-" + y, "air", 13, y - 4, z, 21, y, z + 3)
    for (let i = 0; i < 8; i++) {
      const x = flip ? 20 - i : 13 + i,
        foot = y - 8 + i
      node.box("step-" + y + "-" + i, "silk", x, foot - 1, z, x + 1, foot + 1, z + 3)
      node.box("rise-" + y + "-" + i, i % 4 === 0 ? "lamp" : "brass", x, foot, z - 1, x + 1, foot + 1, z)
    }
  }
  node.box("pass", "air", bay - 2, 8, -d - 1, bay + 3, 13, d + 1)
  node.box("bridge", "runner", bay - 2, 7, -d - 1, bay + 3, 8, d + 1)
  return node.group("服务器、冷通道与检修梯")
}

function frame(outline: (inset: number) => Plan[], w: number, h: number, d: number, bay: number, closed: number) {
  const node = new Assembly("shell")
  const outer = outline(0)
  node.sleeve("spine", "vent", vertical(outer, -d - 3), vertical(outer, d + 3), { d, w })
  for (const side of [-1, 1]) {
    const edge = (k: number) => side * (d + k + 0.2)
    node.panel("pane-" + side, "skin", vertical(outline(0.2), edge(0)))
    node.sleeve("rib-" + side, "silk", vertical(outline(3), edge(0)), vertical(outline(3), edge(2)))
    node.sleeve("brow-" + side, "milk", vertical(outer, edge(2)), vertical(outline(3), edge(2)))
    node.sleeve("brass-" + side, "brass", vertical(outline(0.25), edge(2)), vertical(outline(1.35), edge(2)))
    node.line("light-" + side, "seam", vertical(outline(0.46).slice(4, -4), edge(3)))
    node.line("trim-" + side, "ink", vertical(outline(3.65).slice(4, -4), edge(0)))
    const z0 = side === 1 ? d : -d - 2
    for (let x = 12; x < w - 6; x += 12) {
      const Y = Math.min(h - 0.285 * x - 4, ((w - x) * (h - w * 0.28)) / (w * 0.3) - 5)
      if (Y < 5) continue
      if (closed !== 1 && x % 24 === 12 && Y > 13) {
        node.box("trace-" + side + "-" + x, "teal", x - 3, Y - 7, z0, x - 2, Y - 2, z0 + 2)
        node.box("join-" + side + "-" + x, "pulse", x - 5, Y - 8, z0, x - 2, Y - 7, z0 + 2)
      }
      node.box("mullion-" + side + "-" + x, "ink", x, 3, z0, x + 1, Y, z0 + 2)
      if (x % 24 === 0 && Y > 12)
        node.box(
          "fins-" + side + "-" + x,
          "column",
          x,
          7,
          z0 + (side > 0 ? 1 : 0),
          x + 1,
          Y - 3,
          z0 + (side > 0 ? 2 : 1),
        )
    }
    // The maintenance bridge passes through both skins.
    if (side === closed) continue
    node.box("portal-" + side, "air", bay - 2, 8, z0 - 2, bay + 3, 13, z0 + 4)
    node.box("trim-door-" + side, "pulse", bay - 2, 13, z0, bay + 3, 14, z0 + 2)
  }
  for (const z of [-d + 3.5, d - 3.5]) {
    node.line("outflow-" + z, "pipe", vertical(outline(-0.95).slice(4, -4), z), 0.82)
  }
  if (closed === 1) {
    // A seed drawn by branching data traces on the public face.
    const paths: Plan[][] = [
      [
        [21, 4],
        [21, 11],
        [12, 20],
        [12, 24],
      ],
      [
        [25, 4],
        [25, 15],
        [19, 21],
        [19, 30],
      ],
      [
        [29, 4],
        [29, 25],
        [26, 28],
        [26, 33],
      ],
      [
        [33, 4],
        [33, 18],
        [38, 23],
        [38, 26],
      ],
      [
        [37, 4],
        [37, 12],
        [48, 23],
      ],
    ]
    for (const [i, p] of paths.entries()) {
      const [u, v] = p[p.length - 1]
      node.line("trace-" + i, i === 2 ? "gilt" : "teal", vertical(p, d + 1.54))
      node.box("node-" + i, "ink", u - 1, v - 1, d + 1, u + 2, v + 2, d + 2)
      node.box("led-" + i, i === 2 ? "lamp" : "pulse", u, v, d + 1, u + 1, v + 1, d + 3)
    }
  }
  node.box("mouth", "air", w - 12, 0, -2, w + 2, 5, 2)
  node.box("lintel", "gilt", w - 6, 5, -3, w + 1, 6, 3)
  return node.group("流线陶瓷封边与金色散热翅脊")
}

function antennas(h: number, height: number) {
  const node = new Assembly("comms")
  for (const [x, z, k] of [
    [8, 0, height],
    [13, -2, Math.ceil(height * 0.6)],
  ]) {
    const foot = Math.floor(h - 0.29 * x) - 2,
      top = foot + k
    node.box("base-" + x, "ink", x - 2, foot - 1, z - 2, x + 3, foot + 2, z + 3)
    node.box("root-" + x, "silk", x - 1, foot + 1, z - 1, x + 2, foot + 3, z + 2)
    node.box("mast-" + x, "brass", x, foot + 2, z, x + 1, top, z + 1)
    node.box("tip-" + x, "hot", x, top, z, x + 1, top + 1, z + 1)
    if (k > 8) {
      node.disk("drum-" + x, "milk", x + 0.5, top - 4, z + 0.5, 1.6, 2)
      node.disk("band-" + x, "ocean", x + 0.5, top - 3, z + 0.5, 1.6, 1)
    }
  }
  return node.group("相位时钟天线")
}

export default defineBuilding({
  name: "潮翼 · 液冷阵列",
  namespace: "spring-cortex-fin",
  params: { width: 96, rise: 61, halfDepth: 9, bridge: 39, mast: 10, closed: 0 },
  palette: shell,
  fills,
  seed: 1947,
  build({ params }) {
    const w = Math.round(Math.max(72, Math.min(120, params.width)))
    const h = Math.round(Math.max(0.52 * w, Math.min(96, params.rise)))
    const d = Math.round(Math.max(8, Math.min(13, params.halfDepth)))
    const bay = Math.round(Math.max(11, Math.min(0.73 * w, params.bridge)))
    const mast = Math.round(Math.max(6, Math.min(18, params.mast)))
    const outline = (offset: number) =>
      contour(
        [
          [7, 0],
          [0, h],
          [0.7 * w, h - 0.28 * w],
          [w, 0],
        ],
        [4, 6, 7, 4],
        offset,
      )
    return [storeys(outline(0), w, h, d, bay), frame(outline, w, h, d, bay, params.closed), antennas(h, mast)]
  },
  cameras: [
    { id: "blade", name: "刀片服务器", eye: [140, 68, 132], target: [46, 25, 0], fov: 39, rect: [0, 0, 1, 0.7] },
    {
      id: "aisle",
      name: "检修层",
      eye: [27, 10.2, 3.5],
      target: [54, 10.3, 2.1],
      fov: 68,
      rect: [0, 0.7, 0.55, 0.3],
    },
    {
      id: "spine",
      name: "散热板",
      eye: [78, 69, -35],
      target: [49, 43, 0],
      fov: 43,
      rect: [0.55, 0.7, 0.45, 0.3],
    },
  ],
})
