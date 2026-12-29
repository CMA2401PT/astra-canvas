import { test } from "node:test"
import assert from "node:assert/strict"
import { composeProject, rasterize, ROOT, terrainField } from "astra-canvas"
import maze, { mazePlan } from "../buildings/projects/worlds/atlas/islands/maze/scene.ts"
import { loadDocument } from "../src/workspace/load.ts"

test("两座摩天轮的座舱数量、控件值和成品体素一致", async () => {
  for (const name of ["@/projects/worlds/atlas/islands/wheel", "@/shared/landmarks/monument/star-wheel"]) {
    const doc = await loadDocument(name, { defaults: true })
    for (const [radius, cabins, expected] of [
      [12, 6, 6],
      [20, 20, 20],
      [20, 24, 20],
      [36, 36, 36],
    ]) {
      const result = composeProject(doc.base, { changes: { [ROOT]: { controls: { radius, cabins } } } })
      assert.equal(result.instances.get(ROOT)?.params.cabins, expected)
      assert.equal(result.warnings.length, Number(expected !== cabins))
      const { cells, sources } = rasterize(result.project)
      const ids = new Set<string>()
      for (let i = 4; i < cells.length; i += 5) {
        const id = sources[cells[i]]
        if (/^cab-?\d+$/.test(id)) ids.add(id)
      }
      assert.equal(ids.size, expected)
    }
  }
})

test("迷宫真实门位、每一道可行走的格子与指定的内墙回路一致", () => {
  for (const [cols, rows] of [
    [1, 1],
    [8, 12],
    [13, 8],
    [9, 5],
  ]) {
    for (const entrance of [0, 1, 2])
      for (const third of [0, 1]) {
        const { params, width: w, depth: d, doors } = mazePlan({ cols, rows, entrance, third, loops: 5 })
        assert.equal(doors.length, 2 + third)
        const { cells, warnings } = rasterize(maze, { changes: { [ROOT]: { controls: params, seed: 81 } } })
        assert.deepEqual(warnings, [])
        const walls = new Set<number>()
        for (let i = 0; i < cells.length; i += 5)
          if (cells[i + 1] === 1) walls.add(cells[i] + cells[i + 2] * w)
        const exits = new Set(
          doors.flatMap(([x, z]) =>
            [-1, 0, 1].map((offset) => x + z * w + offset * (x === 0 || x === w - 1 ? w : 1)),
          ),
        )
        for (let i = 0; i < w * d; i++)
          if (i < w || i >= w * (d - 1) || i % w === 0 || i % w === w - 1)
            assert.equal(!walls.has(i), exits.has(i))
        const reached = new Set([doors[0][0] + doors[0][1] * w])
        for (const i of reached)
          for (const n of [i - 1, i + 1, i - w, i + w])
            if (n >= 0 && n < w * d && Math.abs((n % w) - (i % w)) < 2 && !walls.has(n)) reached.add(n)
        assert.equal(reached.size, w * d - walls.size)
        let edges = 0
        for (let z = 2; z < d - 1; z += 2)
          for (let x = 2; x < w - 1; x += 2) if (x % 4 !== z % 4 && !walls.has(x + z * w)) edges++
        assert.equal(edges, cols * rows - 1 + params.loops)
      }
  }
  assert.throws(() => mazePlan({ cols: 65, rows: 64 }), /4096/)
})

test("幻彩乐园的湖床有厚度，四条栈道接上真实路口，水上亭子有承台", async () => {
  const doc = await loadDocument("@/projects/worlds/atlas/islands/garden", { defaults: true })
  const shore = doc.index.get("shore")!.part
  assert(shore.kind === "terrain")
  const field = terrainField(shore)
  const center = field.column(-7, 27)!
  assert.equal(center.water, -1)
  assert(center.ground <= -4 && center.ground > shore.base)
  assert.equal(field.column(0, 0)?.water, undefined)
  const deck = ["path9", "lake-east", "lake-north", "lake-south"]
  const moved = composeProject(doc.base, { changes: { landing: { center: [-28, 2, 38] } } })
  for (const key of deck) {
    const p = moved.index.get(key)!.part
    assert(p.kind === "road")
    const point = p.start?.junction === "landing" ? p.points[0] : p.points.at(-1)!
    assert.equal(point[1], 2)
    assert.equal(Math.hypot(point[0] + 28, point[2] - 38), 2.5)
  }
  const { cells, sources } = rasterize(doc.project)
  const low = new Set<string>(),
    tops = new Set<string>()
  for (let i = 0; i < cells.length; i += 5) {
    const id = sources[cells[i + 4]]
    const key = cells[i] + "," + cells[i + 2]
    if (id === "tent8/stage" || id === "tent9/stage") tops.add(key)
    if (cells[i + 1] === -1 && id.startsWith("float-")) low.add(key)
  }
  assert(tops.size > 100)
  for (const key of tops) assert(low.has(key))
})

test("初春号支汊通过晴棚水台下方，桥面标高与底板对齐", async () => {
  const doc = await loadDocument("@/projects/worlds/first-spring/artery", { defaults: true })
  assert.deepEqual(doc.warnings, [])
  const field = doc.index.get("hide-shoal")!.part
  assert(field.kind === "terrain")
  const channel = terrainField(field).column(219.5, 166.5)!
  assert.equal(channel.water, 1)
  assert(channel.ground < 0 && channel.ground > field.base)
  const branch = doc.index.get("hide-east")!.part
  assert(branch.kind === "road" && branch.start?.junction === "hide-cross")
  assert.equal(doc.boxes.get("hide-pergola/deck")!.max[1], branch.points.at(-1)![1])
})
