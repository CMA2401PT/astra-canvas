import type { Point } from "astra-canvas"
import { Joinery, seq } from "@/shared/lib/joinery.ts"
import { cherry, festoon, lamp, pine, silk } from "./gardens.ts"
import { column } from "./rotunda.ts"

const { cos, sin, PI } = Math

/** 市场的折棚低于住宅的窗槛。货架朝街，檐下始终有一小片能躲雨的地方。 */
function stall(g: Joinery, id: string, at: Point, turn: number, fabric: string): void {
  const f = g.group(id,{ translate: at, rotate: turn })
  f.box("counter","oak",[0,1,0],[10,2,3])
  f.box("trim","pear",[0,1.5,0],[11,1,4])
  f.box("part","walnut",[0,2.5,0],[1,1,3])
  f.box("books","rose",[-2,2.5,0],[3,1,2])
  f.box("pages","vellum",[-2,3.5,0],[3,1,2])
  f.box("vase","jade",[3,3.1,0],[2,2.2,2])
  f.box("blossom","foliage",[3,4.5,0],[3,1,2])
  for (const s of [-1,1]) {
    f.box("post-"+s,"walnut",[s*5,3.5,-1],[1,7,1])
    f.line("spar-"+s,"gold",[[s*5,6,-1],[s*5,6.2,4]],0.89)
    f.box("light-"+s,"honey",[s*5,4.5,3.5],[1,2,1.46])
  }
  for (let x=-6; x<=6; x++) {
    f.line("fold-"+x,x%3===0?"vellum":fabric,[[x,5.5,-4],[x,7.5,0],[x,6.5,3],[x,5.5,4]])
  }
}

function dock(g: Joinery, id: string, x: number, z: number, width: number, length: number): void {
  const d = g.group(id,{ translate:[x,0,z] })
  d.box("planks","pear",[0,4.5,0],[width,1,length])
  for (const s of [-1,1]) {
    const w = s*(width-1)/2
    d.box("rope-"+s,"cream",[w,4.5,0],[1,1,length])
    d.box("brace-"+s,"walnut",[w,3.5,0],[1,1,length])
    for (let k=-length/2+1; k<length/2; k+=7) {
      const post = d.group("post-"+s+"-"+k, { translate: [w,0,k] })
      post.box("timber","oak",[0,2.6,0],[1.5,7.2,1.5])
      post.box("marker","brass",[0,5.5,0],[1.6,1,1.72])
    }
  }
}

/** 三角帆朝船首收尖，受风一侧由同一条帆缘向外鼓起。 */
function lateen(g: Joinery, id: string, at: Point, yaw: number, scale: number, trim: string): void {
  const b = g.group(id, { translate: at, rotate: yaw, scale }, "候潮的书船")
  const hull = (s:number,u:number): Point[] => seq(38,t=> [
    (t-0.5)*(35+4*u), -1.3 + 4.1*u + 2.53*(2*t-1)**4, s*(0.67 + (3.4+1.74*u)*sin(t*PI)**0.72),
  ])
  b.strip("deck","pear",hull(1,1),hull(-1,1),1.12)
  for (const s of [-1,1]) {
    b.strip("planks-"+s,"walnut",hull(s,0),hull(s,1.29),1.29)
    b.line("gild-"+s,"gold",hull(s,0.61))
    b.line("rail-"+s,trim,hull(s,1.3))
    b.line("stay-"+s,"oak",[[6,3,4.7*s],[2,35,0],[-7,3,4.7*s]])
    b.box("window-"+s,"honey",[-9,5,2.5*s],[5,1.73,1.35])
    b.line("wave-"+s,"sea",seq(16,t=> [
      -25 + 44*t, -0.2, s*(4.3+4.65*(1-t)+1.13*sin(t*PI)),
    ]))
  }
  b.box("house","oak",[-9,4.5,0],[8,4.2,4.5])
  b.box("shade",trim,[-9,7,0],[9,1.54,7])
  b.line("mast","bronze",[[2,2,0],[2,39,0]],0.91)
  b.line("boom","walnut",[[-15,31,-1],[15,13,1]],1.02)
  b.line("sprit","brass",[[11,2,0],[24,9,0]],0.89)
  b.line("stay","walnut",[[-19,6,0],[2,38,0],[24,9,0]])
  b.face("jib","vellum",[[6,31,0],[21,10,0],[10,12,2.8],[7,19,2]])
  const p = (u:number,t:number):Point => [
    -14+(27-4*t)*u, 30-u*17.5-t*(19-15*u)+1.61*sin(u*PI), 3.5*sin(t*PI)*(1-u)+1.5*u,
  ]
  for (let k=0; k<9; k++) {
    const line = (u:number): Point[] => seq(14,t=>p(u,t))
    b.strip("fold-"+k,k===0 || k===8 ? trim : k%2?"white":"vellum",line(k/9),line((k+1)/9))
  }
  b.line("hem","brass",seq(18,t=>p(t,1)))
  b.line("sheet","walnut",[p(0,1),[-14,4,3]])
  silk(b,"silk",[2,31,0],7,9)
}

function entrance(g: Joinery): void {
  const gate = g.group("gateway", { translate: [-188,12,124], rotate: -90 }, "晚风过门")
  for (const s of [-1,1]) {
    column(gate,"post-"+s,[s*8,0,0],14,1.49)
    gate.oval("lamp-"+s,"honey",[s*8,16,0],[1.65,2.63,1.67])
    gate.box("cap-"+s,"teal",[s*8,18.5,0],[3,1,3])
    gate.box("finial-"+s,"gold",[s*8,19.5,0],[1,1,1])
  }
  const garland = (t:number):Point => [16*t-8,14.8-4*sin(t*PI),0]
  gate.line("rope","brass",seq(18,garland))
  for (let k=1; k<8; k++) {
    const [x,y] = garland(k/8)
    gate.line("flag-"+k,k%2?"scarlet":"honey",[[x,y,0],[x,y-2,1]],0.83)
  }
  for (const z of [115,133]) {
    stall(g,"stalls-"+z,[-174,12,z],z<120?0:180,z<120?"jade":"rose")
    cherry(g,"tree-"+z,[-196,12,z],12,z)
  }
}

/** 两岸走到尽头是低矮的木码头，南面保留一条看得见总馆的航道。 */
export function marina(g: Joinery): void {
  const m = g.group("market", undefined, "潮汐市集")
  entrance(m)
  for (const s of [-1,1]) {
    const row = m.group("row-"+s,{scale:[s,1,1]})
    dock(row,"finger",98,267,9,39)
    dock(row,"quay",120,252,54,8)
    dock(row,"east",161,242,15,17)
    for (const x of [111,126,141]) {
      stall(row,"stand-"+x,[x,5,252],0,x===126?"jade":"scarlet")
      row.box("support-"+x,"walnut",[x,2,252],[2,6,2])
    }
    for (const x of [92,146]) lamp(row,"pier-"+x,[x,5,254],6)
    for (const z of [260,282]) lamp(row,"light-"+z,[101,5,z])
    const end = row.group("basket",{translate:[98,5,267]})
    for (let k=0; k<3; k++) {
      end.box("box-"+k,"oak",[3,1.5,4*k],[3,3,3])
      end.box("strap-"+k,"brass",[3,1.5,4*k],[1,3.2,3.14])
    }
    pine(row,"pier-tree",[94,5,234],14)
    cherry(row,"white-tree",[150,5,230],12,s*331)
    festoon(row,"petals",[125,5,256],18,s+77)
    for (const x of [36,53]) {
      row.box("mooring-"+x,"walnut",[x,1.3,164],[2,4.6,2])
      row.box("top-"+x,"brass",[x,3.5,164],[2,1,2])
    }
    row.line("slack","brass",[[28,3,178],[36,3,164],[46,2,164],[53,3,164]])
    for (const [x,z,w] of [[171,111,9],[130,139,16],[99,162,14],[144,217,13]]) {
      const height = z>200 ? 5 : 12
      stall(row,"booth-"+x,[x+4,height,z],0,w>13?"rose":"teal")
    }
    for (const z of [85,20,-3]) {
      const h = z===85 ? 22 : z===20 ? 32 : 43
      const wire = row.group("wire-"+z,{translate:[161,h,z]})
      const line = (t:number):Point => [21*t-11,10.8-3.1*sin(t*PI),0]
      wire.line("cable","brass",seq(20,line))
      for (const x of [-11,10]) wire.line("pole-"+x,"bronze",[[x,-1,0],[x,11,0]],0.78)
      for (let i=1; i<7; i++) {
        const [x,y] = line(i/7)
        wire.line("light-"+i,i%2===0?"beam":"scarlet",[[x,y,0],[x,y-1.4,0.3]],0.95)
      }
    }
  }
  lateen(m,"south",[-68,0,269],-24,1.27,"scarlet")
  lateen(m,"east",[56,0,228],35,1.04,"teal")
  lateen(m,"moor",[-50,0,188],8,0.71,"jade")
  lateen(m,"harvest",[174,0,269],16,0.96,"rose")
}
