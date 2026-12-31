import type { Fill, Leaf, Point, SchematicGrid } from "astra-canvas"

// 山脊和云壁只有表皮需要落方块。按 X、Z、Y 从快到慢写入，
// 使用和 AstraCanvas 的结构素材相同的稀疏表，避免重复扫描里面的空气。
export class Shell {
  origin: Point
  size: Point
  positions: number[] = []
  ids: number[] = []
  constructor(origin: Point, size: Point) {
    this.origin = origin
    this.size = size
  }

  finish(id: string, name: string, keys: string[]): { fill: Fill, part: Leaf } {
    const { origin: [x, y, z], size } = this
    const [w, h, d] = size
    const grid: SchematicGrid = {
      size, keys, positions: Uint32Array.from(this.positions), ids: Uint16Array.from(this.ids),
    }
    return {
      part: { id, kind: "box", name, size, center: [x+w/2, y+h/2, z+d/2], fill: id },
      fill: {
        name, preview: keys[Math.floor(keys.length*.6)], schematic: grid,
        // 原点被手动旋转、缩放时，按局部格心查询同一张表。
        apply({ uvw: [u,v,t] }) {
          const pos = Math.floor(u*w) + w*(Math.floor(t*d) + d*Math.floor(v*h))
          let a = 0, b = grid.positions.length
          while (a < b) {
            const mid = (a+b) >> 1
            if (grid.positions[mid] < pos) a = mid+1
            else b = mid
          }
          if (grid.positions[a] === pos) return keys[grid.ids[a]]
        },
      },
    }
  }
}

// 共用一张可平铺的噪声格。三轴错相后再叠加小尺度纹理，山石和云层不会显出同一组条带。
const lattice = new Float32Array(128**3)
let state = 240108
for (let i = 0; i < lattice.length; i++) {
  state ^= state << 13
  state ^= state >>> 17
  state ^= state << 5
  lattice[i] = state / 2147483648
}

export function mist(x: number, y: number, z: number): number {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z)
  x -= a
  y -= b
  z -= c
  x *= x*(3-2*x)
  y *= y*(3-2*y)
  z *= z*(3-2*z)
  const i = a&127, j = (a+1)&127
  const p = ((b&127)<<7) | ((c&127)<<14), q = (((b+1)&127)<<7) | ((c&127)<<14)
  const r = ((b&127)<<7) | (((c+1)&127)<<14), s = (((b+1)&127)<<7) | (((c+1)&127)<<14)
  return ((lattice[p+i]*(1-x)+lattice[p+j]*x)*(1-y) + (lattice[q+i]*(1-x)+lattice[q+j]*x)*y)*(1-z)
       + ((lattice[r+i]*(1-x)+lattice[r+j]*x)*(1-y) + (lattice[s+i]*(1-x)+lattice[s+j]*x)*y)*z
}
