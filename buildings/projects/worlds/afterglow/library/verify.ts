import assert from "node:assert/strict"
import { rasterize, type Point } from "astra-canvas"
import { offset } from "@/shared/lib/joinery.ts"
import library from "./scene.ts"
import { companion, libraryOrigin, reader, sunlight } from "./skylight.ts"
import { sun } from "./sun.ts"

const stepY = 1024 * 512
const key = ([x,y,z]: Point): number => x + z * 1024 + y * stepY
const eyes = [reader, companion].map(p => offset(p, libraryOrigin))

/** 每遇到一张格面就切一刀。两刀之间的线段只穿过一格，取其中点就能查出遮挡。 */
function firstHit(from: Point, to: Point, cells: Set<number>): number | undefined {
  const cuts = [0, 1]
  const v = to.map((n,i) => n - from[i])
  for (let i = 0; i < 3; i++) {
    const lo = Math.min(from[i], to[i])
    const hi = Math.max(from[i], to[i])
    for (let k = Math.floor(lo)+1; k < hi; k++) cuts.push((k - from[i]) / v[i])
  }
  cuts.sort((a,b) => a-b)
  for (let i = 1; i < cuts.length; i++) {
    if (cuts[i] - cuts[i-1] < 1e-12) continue
    const t = (cuts[i] + cuts[i-1]) / 2
    const coord = (j: number): number => Math.floor(from[j] + v[j] * t)
    const hit = key([coord(0), coord(1), coord(2)])
    if (cells.has(hit)) return hit
  }
}

// 从海桥起逐格检查走廊。二格净空和一格步差沿用整图徒步相机的判定。
export const visits: Record<string, Point> = {
  来桥: [255,12,85],
  横堤: [455,12,85],
  入口: [455,32,46],
  金钉: [Math.floor(eyes[0][0]),32,Math.floor(eyes[0][2])],
  蓝钉: [Math.floor(eyes[1][0]),32,Math.floor(eyes[1][2])],
  书桌: [455,32,-5],
  书墙: [455,32,-124],
  西廊: [367,116,-31],
  东廊: [543,116,-31],
  码头: [455,3,140],
  西市: [357,5,241],
  东市: [553,5,241],
  西坡: [318,62,-130],
  东坡: [592,62,-130],
}

export function inspect() {
  const raw = rasterize(library)
  assert.deepEqual(raw.warnings, [])
  const books = new Set<number>()
  const cells = new Set<number>()
  const globe = new Set<number>()
  for (let i = 0; i < raw.cells.length; i+=5) {
    const x = raw.cells[i], y = raw.cells[i+1], z = raw.cells[i+2]
    assert(x >= 250 && x <= 660 && y >= -9 && y <= 290 && z >= -216 && z <= 273, [x,y,z].join(","))
    cells.add(key([x,y,z]))
    const source = raw.sources[raw.cells[i+4]]
    if (source === "city.orrery.sun") globe.add(key([x,y,z]))
    if (!source.startsWith("city.stacks.column-")) continue
    // 只数每本书最低的一格，任何一间书架被别的构件盖住，实数都会变少。
    const v = y - 32
    if (v % 21 % 4 === 1) {
      const slot = Number(source.slice(source.lastIndexOf("-") + 1))
      const row = Math.floor(v / 21) * 5 + Math.floor(v % 21 / 4)
      books.add(slot + row * 400)
    }
  }
  assert.equal(books.size, 10_000)
  // 馆内验证到天窗以上。云缝与真正的日面由整图校验。
  for (const eye of eyes) {
    assert.equal(firstHit(eye, offset(sunlight, libraryOrigin), cells), undefined, "日光被挡住了")
    const near = firstHit(eye, offset(sun, libraryOrigin), cells)
    assert(near !== undefined && globe.has(near), "金色日轮被挡住了")
  }
  const standing = (at: number): boolean => cells.has(at-stepY) && !cells.has(at) && !cells.has(at + stepY)
  const queue = [key(visits.来桥)]
  const distance = new Map<number,number>([[queue[0],0]])
  for (let i = 0; i < queue.length; i++) {
    const q = queue[i]
    for (const step of [1, -1, 1024, -1024]) {
      for (const rise of [0, stepY, -stepY]) {
        const p = q + step + rise
        if (distance.has(p) || !standing(p)) continue
        distance.set(p, distance.get(q)! + 1)
        queue.push(p)
      }
    }
  }
  const routes: Record<string,number> = {}
  for (const [id, feet] of Object.entries(visits)) {
    const goal = key(feet)
    assert(standing(goal), id + " 没有落脚点")
    assert(distance.has(goal), id + " 走不到")
    routes[id] = distance.get(goal)!
  }
  return { blocks: cells.size, spines: books.size, routes }
}

if (import.meta.main) console.log(inspect())
