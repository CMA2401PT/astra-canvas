import type { Point } from "astra-canvas"
import { ascentSamples } from "../ascent/path.ts"
import { sun, inJet, reader } from "../stations.ts"
import { swiftStops } from "@/projects/worlds/voyage/swift/flight.ts"

const paths: Point[][] = Array.from({length:960},(_,h)=>ascentSamples.filter(([,y])=>Math.abs(y+2-h)<27))
const [wx, wy, wz] = inJet(swiftStops.window)

// 沿云中的步道和银燕的舷窗留出通道。边缘的变宽让裂口向着日光敞开。
export function openings(x: number, y: number, z: number): number {
  if (x <= -335 || x >= 320) return Infinity
  const t = (y-wy)/(sun[1]-wy)
  const dx = x-wx-(sun[0]-wx)*t, dz = z-wz-(sun[2]-wz)*t
  let space = Math.sqrt(dx*dx+.68*dz*dz)-8-t*19
  // 穹顶上只有一线天光。半径随云层深度略变，避免在云底打出圆孔。
  if (x>178 && z<7) {
    const w=(y-reader[1])/(sun[1]-reader[1])
    const u=x+.5-reader[0]-(sun[0]-reader[0])*w, v=z+.5-reader[2]-(sun[2]-reader[2])*w
    space=Math.min(space,Math.sqrt(u*u+v*v)-4.4-.58*Math.cos(y*.29))
  }
  if (y>880 || z < -162 || z > 140 || x > 75) return space
  let road = 1100
  for (const [a,b,c] of paths[y]) {
    if (Math.abs(x-a)>34) continue
    road = Math.min(road, (x-a)**2 + ((y-b-2)*.8)**2 + (z-c)**2)
  }
  return Math.min(space, Math.sqrt(road)-15)
}
