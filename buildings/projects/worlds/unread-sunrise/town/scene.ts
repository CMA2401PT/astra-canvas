import { defineBuilding, type Node, type Sample } from "astra-canvas"
import telescope from "@/shared/props/decor/meridian-scope"
import { box, cyl, enamel, group, hoop, line, orb, paint, path, tau } from "../atelier.ts"
import { height } from "../islands/relief.ts"
import villa from "./house/scene.ts"

function tower({ local: [u, v, w], params: { h, r, style }, random }: Sample) {
  const x = Math.abs(u), y = Math.floor(v), z = Math.abs(w)
  const step = y < 8 ? -1 : y > h - 14 ? 3 : 0
  const wall = r - Math.max(x, z) - step
  if (wall < 0 || y > h) return
  if (y <= 0 || y === h || y === h - 14) return "slate"
  if (wall > 1.3) return
  if (y === h - 1 || y === h - 13) return "gilt"
  if (Math.min(x, z) > r - 2 - step || Math.floor(Math.min(x, z)) % 6 === 0) return style ? "silver" : "indigo"
  if (y % 6 < 2) return "midnight"
  if (random() < 0.16) return "lamp"
  return style ? "teal" : "glass"
}

function light() {
  const nodes: Node[] = [
    cyl("foot", [0, 1, 0], 21, 5, "midnight", 19), cyl("plinth", [0, 5, 0], 18, 5, "ivory", 16),
    cyl("threshold", [0, 9, 0], 16, 4, "teal", 14),
  ]
  for (let i = 0; i < 6; i++) {
    nodes.push(cyl("course" + i, [0, 15 + i * 9, 0], 13 - i, 9, i % 2 ? "paint" : "porcelain", 12 - i),
      box("window" + i, [0, 16 + i * 9, 12.2 - i], [2, 4, 2], "midnight"))
  }
  nodes.push(cyl("gallery", [0, 66, 0], 12, 4, "midnight"), hoop("gallery-ring", [0, 71, 0], 11, 0.94, "gilt"),
    cyl("bulb", [0, 74, 0], 6.8, 13, "pearl"), cyl("roof", [0, 84, 0], 11, 9, "paint", 1.5),
    cyl("rod", [0, 92, 0], 0.91, 9, "gilt"), orb("glint", [0, 96, 0], 2, "lamp"))
  for (let i = 0; i < 8; i++) {
    const a = tau * i / 8
    nodes.push(cyl("column" + i, [7.3 * Math.cos(a), 74, 7.3 * Math.sin(a)], 1, 13, "midnight"))
  }
  return group("lighthouse", nodes, [-206, 15, -77])
}

function bridge() {
  const span = 216, nodes: Node[] = [
    box("viaduct", [0, 21, 0], [19, 46, span], "arches"),
    box("coping", [0, 44, 0], [22, 3, span], "ivory"),
  ]
  for (const side of [-1, 1]) {
    nodes.push(box("track" + side, [side * 3, 46, 0], [1.7, 1.6, span], "midnight"),
      box("rail" + side, [side * 9, 48, 0], [1.5, 1.5, span], "gilt"))
    for (let i = 0; i <= 18; i++) {
      const z = i * 12 - span / 2
      nodes.push(box("picket" + i + "-" + side, [side * 9, 47, z], [2, i % 3 ? 4 : 9, 2], "cedar"))
      if (i % 3 === 0) nodes.push(orb("light" + i + "-" + side, [side * 9, 53, z], 2.1, "lamp"))
    }
  }
  for (let i = 0; i < 4; i++) {
    const z = 27 * i - 47
    nodes.push(box("train" + i, [0, 52, z], [11, 10, 26], "paint"),
      box("train-roof" + i, [0, 57, z], [12, 2, 25], "ivory"),
      box("bogie" + i, [0, 47, z], [10, 3, 26], "midnight"))
    for (let j = 0; j < 4; j++) nodes.push(box("view" + i + "-" + j, [0, 53, z - 9 + j * 6], [12, 4, 4], "lamp"))
  }
  nodes.push(box("cab", [0, 53, 47], [9, 4, 2], "indigo"), orb("headlamp", [0, 49, 48], 1.8, "pearl"))
  return group("railway", nodes, [-365, 0, 191], 36)
}

function clock() {
  const nodes: Node[] = [box("tower", [0, 33, 0], [25, 74, 25], "clocktower")]
  for (const [i, y] of [6, 30, 48, 71].entries()) {
    nodes.push(box("cornice" + i, [0, y, 0], [28, 3, 28], i % 2 ? "cedar" : "sand"))
  }
  nodes.push(orb("dial", [0, 60, 13], [9, 9, 1.5], "porcelain"), hoop("dial-rim", [0, 60, 14], 9, 1.24, "gilt", [90, 0, 0]),
    line("hands", [[-2, 66, 15], [0, 60, 15], [1, 67, 15]], 0.98, "midnight"),
    cyl("steeple", [0, 87, 0], 19, 32, "teal", 1), cyl("mast", [0, 104, 0], 1.1, 13, "gilt"),
    orb("finial", [0, 110, 0], 2.9, "lamp"))
  return group("midnight", nodes, [-358, 35, 17])
}

export default defineBuilding({
  name: "昨日港 · 桥、灯塔和慢了两分钟的钟", namespace: "unread-sunrise-city", environment: "ink", seed: 1976,
  palette: { ...enamel, glass: paint("晚蓝玻璃", "245283"), brick: paint("陶砖", "b75b40") },
  fills: {
    office: { name: "城中楼群", preview: "indigo", apply: tower },
    arches: {
      name: "六孔高架", preview: "sand", apply({ local: [x, y, z] }) {
        const d = Math.abs((z + 108) % 36 - 18), r = Math.hypot(d, Math.max(0, y - 22))
        if (r < 14.8 || (r > 17.2 && Math.abs(x) < 7 && d < 16.2)) return
        if (r < 17.2) return "ivory"
        return d > 16 ? "sand" : Math.floor(y / 3) % 2 ? "cedar" : "brick"
      },
    },
    clocktower: {
      name: "报时塔", preview: "ivory", apply({ local: [u, y, v] }) {
        const x = Math.abs(u), z = Math.abs(v)
        if (Math.max(x, z) < 11) return
        if (Math.min(x, z) > 9) return "brick"
        if (y < 48 && Math.min(x, z) % 7 < 3 && y % 12 > 3) return "lamp"
        return "ivory"
      },
    },
  },
  build({ place, random }) {
    const nodes: Node[] = [light(), bridge(), clock()]
    for (let row = 0; row < 5; row++) for (let col = 0; col < 7; col++) {
      const id = "villa-" + row + "-" + col
      const x = -460 + 33 * col + 4 * (row % 2), z = -60 + 35 * row
      const y = height(x, z)
      if (y < 10 || (col === 3 && row === 2) || (row === 4 && col === 2)) continue
      nodes.push(place(id, villa, { transform: { translate: [x, y + 3, z], rotate: -12 + 24 * random(id + "r") },
        params: { width: 17 + 2 * Math.floor(random(id) * 3), depth: 19 + 2 * Math.floor(random("d" + id) * 3),
          floors: 1 + Math.floor(2.29 * random("h" + id)), color: Math.floor(4 * random("wall" + id)),
          roof: Math.floor(4 * random("roof" + id)) } }))
    }
    for (let i = 0; i < 14; i++) {
      const x = -471 + (i % 7) * 31 + (i > 6 ? 9 : 0), z = i < 7 ? -145 : -108
      const y = height(x, z) - 4
      if (y < 9) continue
      const r = 10 + Math.floor(random("w" + i) * 4)
      const h = Math.round(30 + random("tower-" + i) * (i < 7 ? 92 : 57))
      const slab = box("glass-" + i, [0, h / 2 - 3, 0], [2 * r + 3, h + 8, 2 * r + 3], "office", { r, h, style: i % 2 })
      nodes.push(group("city" + i, [slab, cyl("aerial" + i, [0, h + 6, 0], 1, 12, "brass"), orb("amber" + i, [0, h + 12, 0], 1.72, "lamp")], [x, y, z]))
    }
    nodes.push(cyl("pier", [-398, 37, 85], 21, 10, "midnight"),
      cyl("terrace", [-398, 43, 85], 22, 3, "ivory"), hoop("ring", [-398, 45, 85], 19, 1.1, "gilt"),
      place("scope", telescope, { transform: { translate: [-398, 45, 85], rotate: 117 }, params: { length: 39, angle: 22, radius: 6 } }))
    const route = path(90, t => [-481 + 217 * t, 33 + 14 * (1 - t) + 4 * Math.sin(6 * t), 63 + 4 * Math.cos(9 * t)])
    nodes.push(line("promenade", route, 3.5, "sand"), line("procession", route.map(([x, y, z]) => [x, y + 4, z]), 0.97, "lamp"))
    for (let i = 0; i <= 15; i++) {
      const [x, y, z] = route[i * 6]
      nodes.push(cyl("support" + i, [x, y / 2, z], 1.8, y, "cedar"))
    }
    return nodes
  },
})
