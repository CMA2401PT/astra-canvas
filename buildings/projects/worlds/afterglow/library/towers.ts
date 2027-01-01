import { Joinery, seq, tau } from "@/shared/lib/joinery.ts"
import type { Fills, Point } from "astra-canvas"
import { column } from "./rotunda.ts"
import { silk } from "./gardens.ts"

const { abs, cos, floor, hypot, max, min, PI, sin } = Math

export const towerFills: Fills = {
  campanile: {
    name: "钟楼上的双联窗",
    preview: "blush",
    apply({ local: [x,y,z], params: { dark } }) {
      const a = max(abs(x),abs(z)), b = min(abs(x),abs(z))
      if (a < 9) return
      if (y < 3 || y > 49) return "cream"
      if (b > 7) return y % 4 < 1 ? "white" : "cream"
      if (y > 32) return dark ? "rose" : "blush"
      const v = (y - 1) % 16
      if (v < 2) return "cream"
      if (hypot(b-3.5,max(0,v-11)) < 2.5 && v>4) return a < 10 ? "honey" : undefined
      return dark ? "terra" : "sand"
    },
  },
  towerCap: {
    name: "铜绿尖帽与乳白脊线",
    preview: "jade",
    apply({ local: [x,y,z], params: { height, east } }) {
      const a = max(abs(x),abs(z))
      const radius = 12 - floor(11.6 * y / height)
      if (a !== radius) return
      if (abs(abs(x)-abs(z)) < 1.2) return "brass"
      if (y < 2 || y > height - 4) return "gold"
      if (min(abs(x),abs(z)) === 0) return east ? "gold" : "cream"
      return east ? "teal" : "rose"
    },
  },
  beacon: {
    name: "海事白塔的螺旋色带",
    preview: "cream",
    apply({ local: [x, y, z] }) {
      const radius = 11.8 - (y - 12) / 10
      const r = hypot(x,z)
      if (r < radius - 1.6) return
      const a = Math.atan2(x,z)
      if (r > radius) return
      if (y < 17) return "ash"
      if (y > 60) return "gold"
      const angle = a + y*PI/34
      if (abs(sin(a*2)) < 0.18 && y%14<5) return "honey"
      if (sin(angle) < -0.43) return "scarlet"
      return sin(angle) < -0.22 ? "terra" : "white"
    },
  },
}

function clockFace(g: Joinery, turn: number): void {
  const d = g.group("dial-"+turn, { rotate: turn })
  const face = d.group("hour", { translate: [0,41,11.5], rotate: [90,0,0] })
  face.cylinder("slate","indigo",[0,0,0],7.3,2.2)
  face.ring("case","brass",[0,0,0],7.3,1.41)
  face.ring("rim","gold",[0,1.1,0],6.6,0.97)
  for (let i=0; i<12; i++) {
    const a = i * tau/12
    face.oval("hour-"+i,"honey",[5.1*sin(a),1.4,5.1*cos(a)],[0.83,1,0.86])
  }
  face.line("hand","white",[[-2.93,1.8,-3.9],[0,1.8,0],[3.5,1.8,-2.3]],0.77)
  face.oval("hub","gold",[0,2.2,0],[1.3,1.1,1.3])
}

/** 两个报时亭在半山坡的尽头。海桥上看得到西亭，航道另一侧能看见更高的东尖塔。 */
function campanile(g: Joinery, side: number): void {
  const east = side === 1
  const b = g.group(east ? "noon" : "matins", { translate: [side * 152,53,-66] })
  b.add({
    id: "shaft", kind: "box", center: [0,26,0], size: [21,52,21],
    fill: "campanile", params: { dark: +east },
  })
  for (const h of [2,18,32,51]) b.box("rim-"+h,"white",[0,h,0],[24,1.68,24])
  b.box("shade","bronze",[0,52.5,0],[25,1,25])
  b.box("sole","cream",[0,53.5,0],[26,1,26])
  for (let i=0; i<4; i++) {
    clockFace(b,i*90)
    const wall = b.group("loggia-"+i, { rotate: i*90 })
    column(wall,"corner",[-9,54,9],19,1.84)
    column(wall,"center",[0,54,9],19,1.21)
    for (const s of [-1,1]) {
      wall.line("arch-"+s,"cream",seq(18,t => [s*4.5+4.5*cos(t*PI),66+5*sin(t*PI),9]),1.07)
    }
    wall.cylinder("pinnacle","brass",[-11,75,11],1.57,10,0.34)
    wall.oval("star","beam",[-11,80,11],[1.4,1.34,1.4])
  }
  b.cylinder("bell","honey",[0,63,0],5.8,8,3.5)
  b.cylinder("lip","brass",[0,59,0],6.4,1.3)
  b.cylinder("post","bronze",[0,69,0],1.15,7)
  b.oval("clapper","gold",[0,57,0],[1.7,2.4,1.72])
  b.box("capital","white",[0,72.5,0],[25,2.24,25])
  b.box("trim","brass",[0,74.5,0],[26,1,26])
  const height = east ? 48 : 26
  const cone = b.group("spire", { translate: [0,75,0] })
  cone.add({
    id: "roof", kind: "box", center: [0,height/2,0], size: [25,height,25],
    fill: "towerCap", params: { height,east:+east },
  })
  for (const x of [-1,1]) {
    for (const z of [-1,1]) cone.line("rib-" + x + "-" + z, "brass", [[x*12,0,z*12],[x,height,z]],1.05)
  }
  cone.cylinder("mast","gold",[0,height+1,0],1.25,9,0.72)
  cone.oval("point","beam",[0,height+5,0],[1.7,2.25,1.75])
  if (east) silk(cone,"vane",[0,height+4,0],10,13)
}

function lighthouse(g: Joinery): void {
  const t = g.group("pharos", { translate: [175,0,151] }, "引航灯")
  t.cylinder("toe","cream",[0,14,0],13.4,4,12.1)
  t.box("shell","beacon",[0,39,0],[25,51,25])
  for (const h of [18,44,61]) t.cylinder("band-" + h,"brass",[0,h,0],13-h/12,1.4)
  t.cylinder("support","jade",[0,64,0],7.2,6,12.2)
  t.cylinder("deck","gold",[0,67,0],13,1.8)
  t.ring("rail","bronze",[0,70,0],12,0.87)
  for (let i=0; i<16; i++) {
    const a = tau*i/16
    t.box("pin-" + i,"bronze",[12*sin(a),69,12*cos(a)],[1.3,3,1.31])
    if (i % 2) t.box("frame-"+i,"bronze",[7.4*sin(a),75,7.4*cos(a)],[1.66,16,1.62])
  }
  t.cylinder("lens","beam",[0,75.5,0],5.9,14.1)
  for (const y of [70,74,78,82]) t.cylinder("flame-"+y,"honey",[0,y,0],6.5,1.42)
  t.cylinder("eave","deep",[0,83,0],10,1.86)
  t.cylinder("hat","teal",[0,87,0],10.6,8,1.83)
  t.cylinder("staff","brass",[0,93,0],1.45,7,0.77)
  t.oval("light","beam",[0,97,0],[1.46,1.97,1.47])
  for (let k=0; k<8; k++) {
    const a = tau*k/8
    const bar: Point[] = [[9.7*sin(a),84,9.7*cos(a)],[0,92,0]]
    t.line("edge-"+k,"gold",bar)
  }
}

export function towers(g: Joinery): void {
  campanile(g,-1)
  campanile(g,1)
  lighthouse(g)
}
