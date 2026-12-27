import type { Fills, Node, Point } from "astra-canvas"
import { Assembly, contour, horizontal } from "./kit.ts"
import { mod } from "./finishes.ts"

export const services: Fills = {
  duct: {
    name: "母线接头",
    preview: "lead",
    apply({ local: [x, , z], params: { axis = 0, heat = 0 } }) {
      const i = mod(Math.floor(axis ? z : x), 8)
      if (i === 0) return "ink"
      if (i === 1) return "column"
      if (heat) return i < 4 ? "hot" : "copper"
      return i === 5 ? "pulse" : "aegean"
    },
  },
  battery: {
    name: "不间断供电模组",
    preview: "lead",
    apply({ local: [x, y, z] }) {
      const u = mod(Math.floor(x + z), 5),
        h = mod(Math.floor(y), 6)
      if (h === 0 || u === 0) return "ink"
      if (h === 2) return u === 2 ? "teal" : u === 3 ? "gilt" : "ocean"
      return h === 4 ? "lead" : "column"
    },
  },
}

/** Condensed blocks of racks leave a warm service passage down the centre. */
function cluster(a: Assembly, id: string, x: number, y: number, z: number, w: number, tall = false) {
  const h = tall ? 9 : 7
  for (const side of [0, 6]) {
    const p = z + side
    a.box(id + "-tray-" + side, "ink", x, y, p, x + w, y + 1, p + 2)
    a.box(id + "-cabinet-" + side, "rack", x, y + 1, p, x + w, y + h, p + 2)
    a.box(id + "-lid-" + side, "lead", x, y + h, p, x + w, y + h + 1, p + 2)
    a.box(id + "-cooling-" + side, "duct", x, y + h + 1, p, x + w, y + h + 2, p + 1, { heat: side === 6 ? 1 : 0 })
  }
  a.box(id + "-track", "runner", x, y - 1, z + 2, x + w, y, z + 6)
  a.box(id + "-rail", "ink", x, y + h, z + 2, x + w, y + h + 1, z + 6)
  a.box(id + "-lights", "pulse", x, y + h, z + 3, x + w, y + h + 1, z + 4)
  for (let i = x; i < x + w; i += 8) a.box(id + "-safety-" + i, "gilt", i, y - 1, z + 5, i + 1, y, z + 6)
}

function pipeTree(a: Assembly, id: string, x: number, y: number, z: number) {
  a.disk(id + "-shoe", "ink", x, y, z, 5.1, 1)
  a.disk(id + "-foot", "silk", x, y + 1, z, 5, 2, 3)
  a.disk(id + "-vessel", "mist", x, y + 3, z, 3.4, 8)
  a.disk(id + "-core", "pulse", x, y + 3, z, 2.1, 8)
  a.disk(id + "-lid", "lead", x, y + 11, z, 3.7, 1)
  a.disk(id + "-out", "brass", x, y + 12, z, 3.2, 1)
  for (let i = 0; i < 8; i++) {
    const th = (Math.PI * i) / 4
    const p = (r: number, h: number): Point => [x + Math.cos(th) * r, y + h, z + Math.sin(th) * r]
    a.line(id + "-pipe-" + i, i % 2 === 0 ? "copper" : "teal", [p(4, 1), p(4, 9), p(3, 11)], 0.75)
  }
}

function network() {
  const a = new Assembly("grid")
  // A continuous walk along the thermal viaduct axis.
  a.box("path", "runner", -87, 19, -6, 87, 20, 3)
  a.box("supply", "duct", -86, 31, -6, 51, 33, -4, { heat: 1 })
  a.box("return", "duct", -86, 31, 0, 51, 33, 2)
  a.box("inlet", "copper", 50, 29, -44, 52, 32, -4)
  a.box("riser", "aegean", 49, 25, -70, 51, 31, 1)
  for (const z of [-6, 2]) a.box("stripe-" + z, "gilt", -87, 19, z, 81, 20, z + 1)
  for (let x = -84; x < 55; x += 14) {
    a.box("beam-" + x, "lead", x, 32, -7, x + 2, 34, 4)
    a.box("light-" + x, "lamp", x, 31, -4, x + 2, 32, 0)
    for (const z of [-8, 4]) {
      a.box("post-" + x + "-" + z, "ink", x, 20, z, x + 2, 33, z + 2)
      a.box("shoe-" + x + "-" + z, "column", x, 20, z - 1, x + 2, 22, z + 3)
      a.box("guide-" + x + "-" + z, "lamp", x, 23, z < 0 ? z + 2 : z - 1, x + 1, 26, z < 0 ? z + 3 : z)
    }
  }
  for (const x of [-84, -53]) {
    for (const z of [-76, -61, -42, -26]) cluster(a, "bay-" + x + "-" + z, x, 20, z, 24, z % 3 === 0)
    a.box("bus-" + x, "duct", x + 2, 31, -78, x + 4, 33, -5, { axis: 1 })
  }
  for (const z of [-71, -47, -21]) {
    const back = z === -71
    const x = back ? 4 : -2
    a.disk("pad-" + z, "ink", x, 19, z, 11.9, 1)
    a.disk("ring-" + z, "teal", x, 19, z, 11.1, 1)
    a.disk("inner-" + z, "lead", x, 19, z, 10, 1)
    a.disk("drum-" + z, "rack", x, 20, z, 7.8, 9)
    a.disk("core-" + z, "ocean", x, 20, z, 4.3, 9)
    a.disk("casing-" + z, "column", x, 29, z, 8.5, 1)
    a.disk("cap-" + z, "ink", x, 30, z, 6.1, 2)
    for (let i = 0; i < 8; i++) {
      const th = (i * Math.PI) / 4
      const px = x + Math.cos(th) * 8,
        pz = z + Math.sin(th) * 8
      a.line(
        "cooling-" + z + "-" + i,
        i % 2 === 0 ? "lead" : "brass",
        [
          [px, 20, pz],
          [px, 29, pz],
        ],
        0.93,
      )
    }
    a.box("branch-" + z, "duct", x, 31, z, 38, 33, z + 2, { heat: 1 })
    pipeTree(a, "tank-" + z, 36, 20, z)
    a.box("header-" + z, "duct", 36, 29, z, 57, 31, z + 2, { heat: 1 })
  }
  for (const x of [-58, -20, 20]) {
    a.box("lightbar-" + x, "lamp", x, 33, -76, x + 1, 34, -12)
    for (const z of [-68, -40, -18]) {
      a.box("stanchion-" + x + "-" + z, "silk", x, 20, z, x + 2, 34, z + 2)
      a.box("cap-" + x + "-" + z, "lead", x - 1, 31, z - 1, x + 3, 34, z + 3)
    }
  }
  return a.group("液冷主机厅与换热回路")
}

function upper() {
  const a = new Assembly("compute")
  // The gallery above dispatch has a second door onto the garden terrace.
  a.box("entrance", "air", -10, 35, 33, -3, 44, 46)
  a.box("lintel", "teal", -10, 43, 38, -3, 44, 41)
  for (const x of [-11, -3]) a.box("arch-" + x, "ink", x, 35, 37, x + 1, 44, 41)
  for (const x of [-84, -47]) {
    for (const z of [-76, -57, -34, -14, 9, 28]) cluster(a, "grid-" + x + "-" + z, x, 35, z, 30, true)
    a.box("bus-" + x, "duct", x + 1, 46, -76, x + 3, 48, 36, { axis: 1, heat: 1 })
    a.box("rail-" + x, "duct", x + 7, 46, -76, x + 9, 48, 36, { axis: 1 })
    for (const z of [-70, -46, -19, 5, 31]) {
      a.box("truss-" + x + "-" + z, "ink", x, 47, z, x + 33, 48, z + 1)
      a.box("ledge-" + x + "-" + z, "silk", x + 31, 35, z, x + 33, 48, z + 2)
      a.box("signal-" + x + "-" + z, "teal", x + 31, 36, z - 1, x + 32, 44, z)
    }
  }
  for (const [i, [z, w]] of [
    [-75, 65],
    [-56, 56],
    [-36, 44],
    [-16, 27],
    [3, 14],
  ].entries()) {
    cluster(a, "pod-" + i, -8, 35, z, w)
  }
  for (const x of [-52, -12]) {
    a.box("light-" + x, "lamp", x, 47, -76, x + 1, 48, 35)
    a.box("aisle-" + x, "runner", x - 2, 34, -77, x + 3, 35, 36)
  }
  return a.group("上层计算库与俯瞰窗")
}

function ground() {
  const a = new Assembly("supply")
  const foot = contour(
    [
      [-97, -90],
      [93, -90],
      [95, 22],
      [50, 72],
      [-71, 72],
      [-97, 47],
    ],
    [25, 19, 12, 15, 12, 12],
    4,
  )
  a.panel("floor", "lead", horizontal(foot, 9))
  a.box("road", "runner", -98, 9, -46, 88, 10, -34)
  a.box("door", "air", -99, 10, -46, -89, 16, -34)
  a.box("header", "gilt", -96, 15, -46, -92, 16, -34)
  a.box("switch", "duct", -86, 17, -68, 83, 18, -66)
  a.box("power", "duct", -86, 17, -15, 83, 18, -13, { heat: 1 })
  a.box("rail", "duct", -86, 17, 20, 80, 18, 22)
  a.box("feed", "duct", -63, 17, 51, 51, 18, 53, { heat: 1 })
  for (let x = -80; x < 84; x += 18) {
    const extent = x > 64 ? 24 : x > 46 ? 40 : x < -70 ? 41 : 61
    a.box("beam-" + x, "ink", x, 18, -77, x + 3, 19, extent)
    a.box("strip-" + x, "lamp", x + 1, 18, -77, x + 2, 19, extent)
    for (let z = -71; z < extent; z += 23) {
      a.box("seat-" + x + "-" + z, "column", x, 10, z, x + 3, 18, z + 3)
      a.box("capital-" + x + "-" + z, "ink", x - 1, 16, z - 1, x + 4, 18, z + 4)
      a.box("safety-" + x + "-" + z, "brass", x, 11, z, x + 3, 12, z + 3)
    }
  }
  for (let x = -73; x < 75; x += 18) {
    const end = x > 52 ? 20 : x > 33 ? 36 : 58
    for (let z = -78; z < end; z += 17) {
      if (z === -44 || (x === -73 && z > -9 && z < 15)) continue
      a.box("cabinet-" + x + "-" + z, "battery", x, 10, z, x + 9, 16, z + 5)
      a.box("lid-" + x + "-" + z, "ink", x, 16, z, x + 9, 17, z + 5)
    }
  }
  a.box("well", "air", -77, 13, 2, -70, 21, 13)
  for (let i = 0; i < 10; i++) {
    const y = i + 10,
      z = 12 - i
    a.box("step-" + i, "silk", -77, y - 1, z, -70, y + 1, z + 1)
    a.box("guide-" + i, "gilt", -77, y, z, -76, y + 1, z + 1)
  }
  a.box("edge", "rail", -78, 20, 3, -77, 21, 13)
  a.box("sign", "lamp", -70, 20, 3, -69, 21, 13)
  a.box("guard", "rail", -77, 20, 13, -70, 21, 14)
  return a.group("储能与备电层")
}

export function equipment(): Node[] {
  return [ground(), network(), upper()]
}
