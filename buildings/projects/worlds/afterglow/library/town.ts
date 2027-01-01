import type { Fills } from "astra-canvas"
import { grain, Joinery } from "@/shared/lib/joinery.ts"
import { cherry, festoon, lamp, pine, silk } from "./gardens.ts"

const { abs, cos, floor, hypot, max, min, round } = Math

// 地形共用一张踏面表。住宅、台阶和港墙只问一个地方的标高，不会在两块台地之间漏出海水。
const index = (x: number, z: number): number => (z + 125) * 420 + x + 210
const ground = new Int16Array(420*430)
const paths = new Uint8Array(ground.length)

function terrace(side: number, x0: number, x1: number, z0: number, z1: number, height: number): void {
  for (let x=x0; x<=x1; x++) {
    for (let z=z0; z<=z1; z++) ground[index(side*x,z)] = height
  }
}

function stairs(side: number, x: number, z: number, h: number, length: number, width = 3): void {
  for (let t=0; t<=length; t++) {
    for (let w=-width; w<=width; w++) {
      const p = index(side*(x+w),z-t)
      ground[p] = h+t
      paths[p] = abs(w) === width ? 2 : 1
    }
  }
}

for (const s of [-1,1]) {
  // 后街依山上行。向南每一级都留出门前街道和下一段的转身平台。
  terrace(s,149,199,86,143,12)
  terrace(s,148,198,47,85,22)
  terrace(s,147,196,6,46,32)
  terrace(s,148,194,-51,5,43)
  terrace(s,95,194,-78,-52,53)
  terrace(s,95,169,-103,-79,62)
  terrace(s,80,94,-97,-70,53)
  terrace(s,170,185,-92,-79,53)
  terrace(s,125,166,-109,-104,62)
  stairs(s,161,96,12,10)
  stairs(s,161,57,22,10)
  stairs(s,161,17,32,11)
  stairs(s,161,-41,43,10)
  stairs(s,137,-69,53,9)

  // 前街向码头跌落，南端交错伸入水面。中轴留给载书的帆船。
  terrace(s,118,183,138,169,12)
  terrace(s,91,117,144,168,12)
  terrace(s,84,177,169,199,8)
  terrace(s,66,83,162,189,8)
  terrace(s,106,157,200,216,5)
  terrace(s,124,149,217,224,5)
  stairs(s,104,172,8,4)
  stairs(s,165,172,8,4)
  terrace(s,94,165,203,224,5)
  terrace(s,150,183,212,237,5)
  terrace(s,87,134,212,242,5)
  terrace(s,75,104,213,228,5)
  terrace(s,90,110,243,251,5)
  stairs(s,142,203,5,3)
}
terrace(-1,178,193,164,182,8)
terrace(-1,179,200,117,143,12)
terrace(-1,73,91,190,204,5)
terrace(-1,150,166,203,212,5)
terrace(1,107,130,214,229,5)
terrace(1,91,105,199,208,5)
terrace(1,183,193,142,159,12)
terrace(1,183,197,6,27,32)
terrace(-1,107,145,218,247,5)
terrace(1,79,94,223,231,5)
terrace(1,134,147,222,226,5)

const wallColors = ["cream","blush","sand","white","sunset","silver","rose","sand","terra"]
const roofColors = ["terra","jade","rose","copper","teal","terra","indigo"]
export const townFills: Fills = {
  district: {
    name: "台阶街与拱墙",
    preview: "sand",
    apply({ local: [x,h,z] }) {
      const i = index(x,z), y = floor(h)
      const top = ground[i]
      if (top <= 0 || y >= top) return
      const neighbor = min(ground[i+1], ground[i-1], ground[i+420], ground[i-420])
      if (y + 1 === top) {
        if (paths[i]) return paths[i] === 2 ? "brass" : "white"
        if (neighbor < top-1) return "cream"
        if (abs(x) === 158 || abs(x) === 164 || z === 119 || z === 129) return "gold"
        return (floor(x/4)+floor(z/4))%2 ? "sand" : "cream"
      }
      if (y < neighbor-1) return
      if (y <= 1) return "shade"
      if (y <= 3) return "ash"
      if (y === top-2) return "sand"
      const d = abs((x+z+518)%14-7)
      const opening = hypot(d,max(0,y-top+10))
      if (d > 5 || y === top-3) return "blush"
      if (opening < 4.1 && y > top-17) return d === 0 || y === top - 10 ? "bronze" : "indigo"
      if (opening < 5.2 && y > top-18) return "cream"
      return floor(y/6)%2 ? "ash" : "shade"
    },
  },
  villa: {
    name: "海岸排屋的门窗、山墙和两坡瓦顶",
    preview: "blush",
    apply({ local: [x,h,z], params: { width,depth,height,style,hip,shingle,shade } }) {
      const w = abs(x), d = abs(z), y = floor(h)
      const front = d === depth, side = w === width
      const stucco = wallColors[style]
      const tile = roofColors[shingle]
      if (y >= height) {
        const a = hip ? max(d,w + depth - width) : d
        const rise = floor((depth + 2 - a) * 0.66)
        if (y === height + rise) {
          if (d >= depth+1 || w >= width+1) return "walnut"
          if (a === 0) return "brass"
          if (x % 5 === 0 && w % 2 === 0) return shingle % 3 === 1 ? "deep" : "bronze"
          return tile
        }
        if (y > height + rise) return
        if (y === height + rise - 1 && (x % 5 === 0 || d === depth)) return "walnut"
        if (side && d <= depth) return d <= 1 && y < height + 3 ? "honey" : stucco
        if (d === depth && w <= width) return "walnut"
        return
      }
      if (w > width || d > depth || !side && !front) return
      if (front && z > 0 && w < 2 && y < 5) return
      if (w === width && d === depth) return y%3 ? "cream" : "white"
      if (y === 0 || y === height - 1) return y === 0 ? "ash" : "walnut"
      const v = y % 9
      if (v === 0) return "cream"
      const across = front ? x + width : z + depth
      const u = abs((across - 1) % 6 - 3)
      if (u >= 2 || v === 1 || v === 8 || (v === 7 && u > 0)) return stucco
      if (v === 5 || v === 2) return shade ? "teal" : "bronze"
      const on = cos(17 * floor(across / 6) + floor(y/9) + style * 2)
      return on > -0.5 ? (on > 0.68 ? "beam" : "honey") : "indigo"
    },
  },
}

// 每户沿一面主街开门。只给楼层较高的房子伸出阳台，窄弄里可抵达一楼的灯下。
type Address = readonly [x: number,z: number,bays: number,rows: number,levels: number,turn?: number]

function villa(g: Joinery, address: Address, id: string): void {
  const [x,z,bays,rows,levels,turn=0] = address
  const salt = (x*z)^1209
  const width = bays*3+1, depth = rows*3+1, height = levels*9
  const style = floor(grain(x,z,718)*wallColors.length)
  const shingle = floor(grain(x,z,97)*roofColors.length)
  const hip = +(bays>=rows && grain(x,z,357)>0.38)
  const shade = +(grain(x,z,357)>0.54)
  const t = g.group(id,{ translate: [x,ground[index(x,z)],z], rotate: turn })
  const full = height + depth + 2
  t.add({
    id: "house", kind: "box", center: [0,full/2,0], size: [width*2+5,full,depth*2+5],
    fill: "villa", params: {width,depth,height,style,hip,shingle,shade},
  })
  t.box("ceiling","oak",[0,8.5,0],[width*2-1,1,depth*2-1])
  t.box("rug",shade?"deep":"wine",[0,0.5,1],[width,1,depth])
  t.box("counter","walnut",[0,1,-depth+3],[width*2-3,2,2])
  t.box("stock","pear",[0,2.5,-depth+3],[width*2-3,1,3])
  t.box("sheet","vellum",[2,3.5,-depth+3],[3,1,2])
  t.box("cup","jade",[-3,3.5,-depth+3],[1,1,1])
  t.box("wick","honey",[0,6.5,0],[1,3,1])
  t.box("hood","teal",[0,7.5,0],[3,1,3])
  for (const s of [-1,1]) {
    t.box("frame-" + s, "oak", [s*2,2.5,depth+1], [1,5,1])
    t.box("gutter-" + s, "brass", [0,height,s*(depth+2)], [width*2+5,1,1.3])
    t.box("cornice-" + s, "cream", [0,height-1.5,s*(depth+1)], [width*2+3,1,1])
  }
  if (levels > 1) {
    t.box("balcony","cream",[0,9.5,depth+1.7],[width+4,1,3.4])
    t.box("rail","bronze",[0,11.5,depth+3],[width+4,1,1])
    for (let k=-floor(width/2)-1; k <= width/2+1; k+=3) t.box("post-"+k,"bronze",[k,10.5,depth+3],[1,1,1])
    t.box("windowbox","foliage",[0,10.5,depth+2],[width+1,1,1.34])
  }
  // 檐沟之外的小窗台承接二楼雨篷，海边的迎风面多一排木百叶。
  const flank = x>0 ? 1 : -1
  for (let j = 0; j<levels; j++) {
    for (let k = 0; k<rows; k++) {
      const z = k*6 - depth + 4
      const frame = t.group("shutters-" + j + "-" + k, {
        translate: [flank * (width+1), j*9, z],
        rotate: flank*90,
      })
      const wood = style % 2 ? "oak" : "teal"
      const r = grain(j,k,salt)
      if (r < 0.42) {
        for (const s of [-1,1]) frame.box("shutter-" + s,wood,[s*2,5,0],[1,4,1])
      }
      frame.box("sill","white",[0,2.5,0],[5,1,1])
      if (r > 0.65) {
        frame.box("pot","bronze",[0,3.5,0],[4,1,1.1])
        frame.box("flowers","foliage",[0,4.5,0],[3,1,1.5])
      }
      if (r > 0.36 && r < 0.71) frame.box("lintel","cream",[0,7.5,0],[5,1,1.35])
    }
  }
  if ((style+levels)%3 === 0) {
    const dormer = t.group("dormer",{ translate: [0,height+1,depth-1] })
    dormer.box("cheek","cream",[0,1.5,0],[5,4,4])
    dormer.box("pane","honey",[0,2,2],[3,3,1])
    dormer.box("sash","bronze",[0,2,2],[1,3,1])
    dormer.line("lintel",roofColors[shingle],[[-3,3,2],[0,5,2],[3,3,2]],0.9)
    dormer.box("tile","copper",[0,4,-0.4],[5,1,4])
  }
  if (salt % 3 !== 0) {
    const stripe = shade ? "jade" : "scarlet"
    for (let k=-5; k<=5; k++) {
      t.line("awning-" + k, k%3 ? stripe : "vellum",
        [[k,7.4,depth],[k,6.4,depth+2],[k,5.5,depth+4],[k,4.8,depth+4]])
    }
  } else {
    t.box("lintel","bronze",[0,5.5,depth+1],[5,1,1])
    t.box("lamp","beam",[0,6.5,depth+1],[1,1,1])
  }
  const p = salt%2 ? -width+4 : width-4
  t.box("hearth","terra",[p,height+depth*0.6,-2],[2.6,8,2.6])
  t.box("stack","cream",[p,height+depth*0.6+4,-2],[3.26,1.3,3.3])
}

const lanes: Address[] = [
  [-187,101,3,2,3], [-181,72,4,2,4], [-180,36,4,2,3], [-184,18,3,2,2],
  [-181,-5,3,2,3], [-181,-26,4,2,4], [-181,-63,3,2,3],
  [-115,-63,4,2,4], [-122,-89,4,2,3], [-155,-91,3,2,4],
  [-175,154,3,2,3], [-146,151,4,2,3], [-121,154,2,2,2],
  [-156,184,4,3,3], [-124,182,3,2,2], [-91,180,2,2,2],
  [181,99,3,2,2], [183,71,3,2,2], [179,31,3,2,4],
  [181,14,3,2,3], [181,-8,3,2,4], [177,-35,3,2,5], [179,-64,3,2,4],
  [111,-63,4,2,4], [119,-92,3,2,4], [153,-93,4,2,3],
  [130,153,4,2,2], [113,180,3,2,3], [80,177,3,2,1], [149,183,3,2,2],
  [-108,212,3,2,2], [-127,210,2,2,1], [-167,222,3,2,2], [-124,235,3,2,1],
  [109,214,2,2,1], [127,211,2,2,2], [168,222,3,2,2], [120,234,3,1,1],
]

export function town(g: Joinery): void {
  const t = g.group("town", undefined, "坡街与两岸码头")
  for (const s of [-1,1]) {
    const h = t.group("district-" + s)
    // 把三段不同高度的台地分开采样，空中的体积不占整图预算。
    h.box("hills","district",[s*137,30.5,-76],[126,65,72])
    h.box("street","district",[s*174,21,48],[60,44,176])
    h.box("harbor","district",[s*134,6,194],[140,14,116])
  }
  for (const [x,z,bays,rows,levels,turn] of lanes) {
    villa(t,[x,z,bays,rows,levels,turn],"villa-"+x+"-"+z)
  }
  for (const side of [-1,1]) {
    const garden = t.group("slope-" + side,{scale:[side,1,1]})
    for (const [x,z] of [[153,31],[154,-8],[169,52],[166,12],[145,-61],[102,-94],[152,-65],[172,96]]) {
      const h = ground[index(x*side,z)]
      pine(garden,"tree-" + x, [x,h,z],16+(x+z+2)%11)
    }
    for (const [x,z] of [[181,87],[121,193],[154,83],[145,-88],[98,-69],[154,108]]) {
      cherry(garden,"cherry-"+x+"-"+z,[x,ground[index(x*side,z)],z],12+abs(z)%5,x*z)
    }
    for (const z of [-68,-21,28,72,113,136,200]) {
      const x=z < -51 ? 142 : z > 168 ? 133 : 166
      lamp(garden,"lamp-"+z,[x,ground[index(x*side,z)],z])
    }
    for (const [x,z] of [[153,85],[153,46],[182,5],[116,-52],[127,168],[127,199]]) {
      festoon(garden, "ivy-"+x+"-"+z,[x,ground[index(x*side,z)],z],11,x*z)
    }
    silk(garden,"breeze",[153,5,235],14,10)
    for (const z of [-35,-13,29,50,70,102,118,130,153,190,228]) {
      const x = z < 0 ? 194 : z < 46 ? 196 : z < 86 ? 198 : z < 139 ? 199 : z<170 ? 183 : z<202 ? 177 : 183
      const h = ground[index(side*x,z)]
      const planter = garden.group("seawall-" + z, { translate: [x,h,z],rotate: 90 })
      festoon(planter,"drape",[0,0,0],z===118||z===130 ? 1 : 8, side*z)
      planter.box("corner","sand",[0,-h/2,1.1],[2,h,2])
      planter.box("cap","white",[0,-1,1.1],[3,1.98,3])
    }
  }
}
