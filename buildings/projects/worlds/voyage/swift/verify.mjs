// node buildings/projects/worlds/voyage/swift/verify.mjs
// 所有测试使用落格后的机身。角度、尺寸或坐姿变化时需重新验证。
import { strict as assert } from "node:assert"
import { rasterize } from "astra-canvas"
import jet, { swiftCameras, swiftStops, swiftSun } from "./scene.ts"
import { cabin } from "./flight.ts"

const horizontal = [[1,0,0], [-1,0,0], [0,0,1], [0,0,-1]]
const sides = [...horizontal, [0,1,0], [0,-1,0]]
const key = point => point.join()
const foot = ([x, y, z]) => [Math.floor(x), y, Math.floor(z)]

function read({ cells, materials }, [ox, oy, oz], [sx, sy, sz]) {
  const hull = new Set(), at = new Map(), nozzles = new Set()
  const kinds = materials.map(m => {
    if (m === "voyage-light::white" || m === "voyage-light::edge") return "sun"
    return m.startsWith("voyage-swift::") ? m.split("::")[1] : "other"
  })
  const [cx, cy, cz] = swiftStops.window
  let sky = false
  for (let i = 0; i < cells.length; i += 5) {
    const x = cells[i] - ox, y = cells[i+1] - oy, z = cells[i+2] - oz
    const kind = kinds[cells[i+3]]
    // 总图只取机舱和通向日轮的一条带，避免复制整片云海和城市。
    if (kind === "other" && (Math.abs(x) > 58 || Math.abs(y) > 28 || Math.abs(z) > 28)) {
      if (y < cy || y > sy + 30) continue
      const t = (y - cy - 1.62) / (sy - cy - 1.62)
      if (Math.abs(x - cx - t*(sx-cx)) > 42 || Math.abs(z - cz - t*(sz-cz)) > 42) continue
    }
    if (kind === "sun") sky = true
    const address = key([x,y,z])
    at.set(address, kind)
    if (kind === "ember") {
      const [, , side] = cabin([x+0.5, y+0.5, z+0.5])
      nozzles.add(Math.sign(side) * (Math.abs(side) < 11 ? 1 : 2))
    }
    if (!["other", "sun", "steam", "mist", "haze"].includes(kind)) hull.add(address)
  }
  assert.equal(nozzles.size, 4, "喷口缺失")
  return { hull, sky, get: (...p) => at.get(key(p)) }
}

// 一次从机身向各部件搜索，再从舱内向外搜索。保守起见将地板下半砖整格按空气处理。
function closure({ hull, get }) {
  function flood(start, open, maxCount) {
    const queue = [start], seen = new Set([key(start)])
    for (let i = 0; i < queue.length; i++) {
      const [x,y,z] = queue[i]
      for (const [a,b,c] of sides) {
        const p = [x+a, y+b, z+c]
        if (seen.has(key(p)) || !open(p)) continue
        queue.push(p)
        seen.add(key(p))
        assert.ok(queue.length <= maxCount, "机壳开口与外部相连")
      }
    }
    return seen
  }
  const [x,y,z] = foot(swiftStops.window)
  const skin = flood([x,y-1,z], p => hull.has(key(p)), hull.size + 1)
  assert.equal(skin.size, hull.size, "有脱离机体的独立部件")
  const air = flood([x,y,z], p => !get(...p) || get(...p) === "tread", 2500)
  for (const p of Object.values(swiftStops)) assert.ok(air.has(key(foot(p))), "观景点不在同一机舱")
  return { connected: skin.size, sealedSpace: air.size }
}

// 每个位置依据实际下半砖确定脚高。跨过相邻两格的边界时，两格都要给 1.8 格身高留足净空。
function walk(get, from, to) {
  const valid = ([x,y,z]) => {
    const bottom = Math.ceil(y) - 1
    const surface = get(x, bottom, z)
    if (!surface || (surface === "tread" ? bottom + 0.5 : bottom + 1) !== y) return false
    for (let h = bottom + 1; h < y+1.8; h++) if (get(x,h,z)) return false
    return true
  }
  const start = foot(from), end = foot(to)
  assert.ok(valid(start) && valid(end), "站位没有落地或净高不足")
  const queue = [[start,0]], seen = new Set([key(start)])
  for (let i = 0; i < queue.length; i++) {
    const [[x,y,z], steps] = queue[i]
    if (key([x,y,z]) === key(end)) return steps
    for (const [a,,c] of horizontal) for (const b of [0, -0.5, 0.5]) {
      const p = [x+a,y+b,z+c]
      if (seen.has(key(p)) || !valid(p)) continue
      const top = Math.ceil(Math.max(y, y+b) + 1.8) - 1
      if (get(x,top,z) || get(x+a,top,z+c)) continue
      queue.push([p, steps+1])
      seen.add(key(p))
    }
  }
  assert.fail("过道有超过半格的台阶或挡住去路的方块")
}

const unit = v => v.map(x => x / Math.hypot(...v))
const cross = ([x,y,z], [a,b,c]) => [y*c-z*b, z*a-x*c, x*b-y*a]

// 检查另一位乘客是否挡住眼前的日轮。站立包围盒宽深各 0.6 格，高 1.8 格。
function occupied(eye, direction, [x,y,z]) {
  const lo = [x-0.3, y, z-0.3], hi = [x+0.3, y+1.8, z+0.3]
  let t0 = 0, t1 = Infinity
  for (let k = 0; k < 3; k++) {
    const a = (lo[k]-eye[k]) / direction[k], b = (hi[k]-eye[k]) / direction[k]
    t0 = Math.max(t0, Math.min(a,b))
    t1 = Math.min(t1, Math.max(a,b))
  }
  return t0 <= t1
}

// 先检查眼前 15 格。若总图提供了太阳，继续追踪光线到云隙后方，单独记录见光的样本。
function aperture({ get, sky }, eye, sun, companion) {
  const axis = sun.map((v,i) => v-eye[i])
  const forward = unit(axis), right = unit(cross(forward, [0,1,0])), up = cross(right, forward)
  const radius = 26, tangent = radius / Math.sqrt(Math.hypot(...axis)**2 - radius**2)
  let clear = 0, total = 0, visible = 0
  const reach = sky ? Math.hypot(...axis) + radius + 1 : 15
  const n = 36
  for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) {
    if (u*u + v*v > n*n) continue
    total++
    const d = forward.map((q,i) => q + tangent * (u*right[i] + v*up[i]) / n)
    if (occupied(eye,d,companion)) continue
    const p = eye.map(Math.floor)
    const next = d.map((dir,i) => (p[i] + (dir > 0 ? 1 : 0) - eye[i]) / dir)
    let glass = false, outside = false
    while (true) {
      const material = get(...p)
      if (material === "sun" && outside) visible++
      if (material && material !== "clear") break
      if (material === "clear") glass = true
      const t = Math.min(...next)
      if (t > 15 && !outside) {
        if (!glass) break
        clear++
        outside = true
      }
      if (t > reach) break
      for (let k = 0; k < 3; k++) if (next[k] <= t+1e-9) {
        p[k] += Math.sign(d[k])
        next[k] += 1 / Math.abs(d[k])
      }
    }
  }
  return sky ? { clear, total, visible } : { clear, total }
}

export function verifySwift(voxels, offset = [0,0,0], sun = swiftSun) {
  const grid = read(voxels, offset, sun)
  const shell = closure(grid)
  const { aisle, window, companion } = swiftStops
  const path = [walk(grid.get, aisle, companion), walk(grid.get, companion, window)]
  const cameras = swiftCameras([0,0,0], sun)
  const view = (name, other) => aperture(grid, cameras.find(c => c.id === name).eye, sun, other)
  const seats = { window: view("swift-window", companion), companion: view("swift-companion", window) }
  for (const shot of Object.values(seats)) assert.equal(shot.clear, shot.total, "有人或机件挡住太阳")
  return { shell, path, seats }
}

if (import.meta.main) {
  const voxels = rasterize(jet)
  assert.deepEqual(voxels.warnings, [])
  console.log(JSON.stringify(verifySwift(voxels), null, 2))
}
