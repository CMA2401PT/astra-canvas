import type { Fills, Point } from "astra-canvas"
import { Joinery, seq } from "@/shared/lib/joinery.ts"
import { cherry, festoon, lamp, pine, rail, silk } from "./gardens.ts"
import { column, cupola } from "./rotunda.ts"

const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math

export const galleryFills: Fills = {
  roseWindow: {
    name: "南北两翼的彩窗 · 日出、午后与星夜",
    preview: "gold",
    apply({ local: [x, y], uvw: [, , w], params: { time } }) {
      const u = abs(x)
      const r = hypot(u, max(0, y - 39))
      if (y < 2 || y > 58) return y > 61 ? "white" : "sand"
      if (r > 18.5) return "cream"
      if (r > 17.4) return "bronze"
      if (r > 15.7) return "white"
      if (r > 14.4 || y < 6) return "brass"
      if (w > 0.67) return
      const wave = sin(x * 0.38 + y * 0.37) + sin(x * 0.21 - time)
      const day = time % 3
      const v = y - (day === 1 ? 35 : 23)
      const d = hypot(x,v)
      if ((u % 7 <= 0.55 && v < 0) || abs(y-16.5) < 0.6 || abs(y-39.5) < 0.6) return "walnut"
      if (y < 23 + wave) {
        if ((y+wave) % 6 < 1.04) return "brass"
        if (u < 4 + wave && day !== 2) return y > 14 ? "honey" : "gold"
        return y < 10 ? "deep" : sin(y*0.4 + x*0.3) < 0 ? "jade" : "blue"
      }
      if (d < 6.1) return day === 2 ? "silver" : "beam"
      if (d < 7.8) return "gold"
      if (abs(sin(8 * atan2(x,v))) * d < 4.9) return "bronze"
      if (day === 2) return cos(1.7 * x + 0.8 * y) > 0.93 ? "star" : "indigo"
      return v < 7 ? "honey" : v < 13 ? "sunset" : "rose"
    },
  },
  arches: {
    name: "有玻璃顶的植物长廊",
    preview: "cream",
    apply({ local: [,y], uvw: [u,,w], params: { bays } }) {
      const x = (u * bays % 1 - 0.5) * 13
      if (y < 1.2 || y > 18.5) return "sand"
      const r = hypot(x, max(0,y-12))
      if (r > 5.2) return "white"
      if (r > 4.15) return "brass"
      if (w > 0.5) return
      if (abs(x) < 0.51 || abs(y-11.5) < 0.52) return "bronze"
      if (y < 4) return "leaf"
      return sin(7 * floor(u * bays)) < 0 ? "honey" : "pane"
    },
  },
  verdigris: {
    name: "植物长廊的铜绿琉璃瓦",
    preview: "jade",
    apply({ local: [x,,z] }) {
      const k = floor(z + 130) % 13
      if (k === 0) return "brass"
      return abs(x) > 10 ? "deep" : k % 3 === 0 ? "jade" : "teal"
    },
  },
}

function window(g: Joinery, id: string, origin: Point, turn: number, time: number): void {
  const panel = g.group(id, { translate: origin, rotate: turn })
  panel.add({
    id: "stained", kind: "box", center: [0,31,0], size: [41,62,2.28],
    fill: "roseWindow", params: { time },
  })
  const arc = (r: number, z: number): Point[] => seq(32,t => [r * cos(t*PI), 39+r * sin(t*PI), z])
  panel.line("arch", "sand", arc(18, 1.8), 1.25)
  panel.line("moulding", "white", arc(17, 2.5), 0.95)
  panel.line("key", "gold", arc(15, 1.25), 0.98)
  panel.box("sill", "cream", [0,4,1.4], [35,2,2.9])
  for (const side of [-1,1]) {
    column(panel, "shaft-" + side, [side * 18,0,2], 39, 2.12)
    panel.box("fillet-" + side, "brass", [side * 18,20,4], [1.2,27,1.3])
  }
  const spool = panel.group("seal", { translate: [0,57,2] })
  spool.box("post", "cream", [0,0,0], [4,6,3])
  spool.oval("ruby", time % 3 === 2 ? "star" : "honey", [0,0,2.2], [1.6,1.85,1.55])
  festoon(panel,"vines",[0,3,2],20,time)
}

function conservatory(g: Joinery, side: number): void {
  const house = g.group("gallery", { translate: [114,96,17] }, "悬园里的铜绿长廊")
  for (const s of [-1,1]) {
    const flank = house.group("flank-" + s, { translate: [s * 13,0,0], rotate: s*90 })
    flank.add({
      id: "interior", kind: "box", center: [0,10,0], size: [78,20,2.21],
      fill: "arches", params: { bays: 6 },
    })
    flank.box("mould", "cream", [0,19.5,1], [80,1,3.42])
    flank.box("base", "gold", [0,1.5,1], [80,1,2.35])
    for (let k=0; k<=6; k++) {
      const x = k*13 - 39
      column(flank, "col-" + k, [x,0,2], 16, 1.25)
    }
    const end = house.group("end-" + s, { translate: [0,0,s*39], rotate: s === 1 ? 0 : 180 })
    end.add({
      id: "front", kind: "box", center: [0,10,0], size: [26,20,2.1],
      fill: "arches", params: { bays: 2 },
    })
    end.box("lip", "cream", [0,20,0], [30,2,3])
    end.face("fan", "pane", seq(24,t => [13*cos(t*PI),20.3+10*sin(t*PI),0]))
    for (const x of [-12,0,12]) column(end, "post-" + x, [x,0,1], 19, 1.41)
  }
  const rib = (z: number): Point[] => seq(30,t => [14*cos(PI*t),20.4 + 10*sin(PI*t),z])
  house.strip("roof","verdigris",rib(-40),rib(40),1.7)
  for (let k=-39; k<=39; k+=13) house.line("gold-" + k, "brass", rib(k), 1.1)
  house.box("ridge", "brass", [0,31,0], [2,2,82])
  const base = g.group("tower", { translate: [115,96,-34] })
  base.box("socle", "sand", [0,2,0], [26,4,26])
  for (let k=0; k<4; k++) {
    const wall = base.group("wall-" + k, { rotate: k * 90 })
    wall.add({
      id: "tower", kind: "box", center: [0,13,11], size: [24,22,2.15],
      fill: "arches", params: { bays: 2 },
    })
    column(wall, "corner", [-11,0,11], 25, 1.73)
  }
  base.box("crown", "white", [0,24,0], [27,2,27])
  cupola(base, "chime", [0,26,0], 0.79, side > 0 ? "copper" : "jade")
}

function sideGallery(g: Joinery, side: number): void {
  const wing = g.group("wing-" + side, { scale: [side,1,1] }, side < 0 ? "西翼 · 晨钟" : "东翼 · 夕照")
  window(wing,"south",[119,32,70],0,side < 0 ? 0 : 1)
  window(wing,"north",[119,32,-50],180,side < 0 ? 1 : 0)
  for (const i of [-1,0,1]) window(wing,"side-" + i,[139,32,10+40*i],90,i+1)
  wing.box("deck","sand",[120,94.5,10],[45,1,124])
  wing.box("roof","cream",[120,95.5,10],[48,1,127])
  wing.box("cornice","white",[143,92,10],[4,2,124])
  wing.box("lip","brass",[144,93.5,10],[3,1,124])
  rail(wing, "front", [120,96,72], 43)
  rail(wing, "side", [143,96,10], 123, 90)
  rail(wing, "rear", [120,96,-51], 43)
  for (const x of [104,135]) {
    pine(wing, "tree-" + x, [x,96,62], (x+side*4)%13+20)
    lamp(wing, "light-" + x, [x,96,68])
    festoon(wing, "flowers-" + x, [x+4,97,73], 12, x * side)
  }
  for (let i=0; i<6; i++) {
    const z = i*17-41
    pine(wing, "cypress-" + i,[136,96,z], 13+(i*7+17+side)%12)
    if (i%2 === 0) cherry(wing,"apple-" + i,[136,96,z+7],11+i,175+i*side)
  }
  conservatory(wing, side)
  const v = wing.group("miniature", { translate: [113,96,62] })
  v.box("plinth","white",[0,0.5,0],[14,1,8])
  v.box("pool","pool",[0,0.5,0],[12,1,6])
  v.cylinder("stone","cream",[0,2,0],0.92,3.7,0.97)
  v.cylinder("bowl","gold",[0,3,0],1.5,1.9,3.2)
  v.oval("star","star",[0,4.5,0],[1.15,1.48,1.15])
}

export function wings(g: Joinery): void {
  for (const s of [-1,1]) {
    sideGallery(g,s)
    // 拱肩在圆顶下面挑出一圈能栽树的窄平台。
    const shoulder = g.group("parapet-" + s, { scale: [s,1,1] })
    shoulder.box("garden", "sand", [85,140,59], [25,4,42])
    shoulder.box("edge", "cream", [85,142.5,59], [27,1,43])
    rail(shoulder,"front",[84,143,78],25)
    rail(shoulder,"side",[97,143,59],40,90)
    for (const x of [79,88,92]) pine(shoulder,"pine-" + x,[x,143,x===88?53:71],13+x%11)
    festoon(shoulder,"flowers",[84,143,83],14,s*5)
    lamp(shoulder,"beacon",[96,147,78])
    silk(shoulder,"flag",[95,143,43],18,14)
  }
}
