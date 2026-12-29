import assert from "node:assert/strict"
import { test } from "node:test"
import { defineBuilding, envelope, rasterize, type MeshForm, type Point2 } from "astra-canvas"
import { cross, dot, sub } from "../src/geometry/math.ts"

const size = { width: 24, depth: 20, height: 36 }

function turn([x, z]: Point2, [a, b]: Point2, [c, d]: Point2) {
  return (a - x) * (d - z) - (b - z) * (c - x)
}

function area(points: Point2[]) {
  return points.reduce((sum, p, i) => sum + turn([0, 0], p, points[(i + 1) % points.length]), 0) / 2
}

function closedConvex({ points, triangles }: MeshForm) {
  const edges = new Set<string>()
  for (const [i, j, k] of triangles) {
    const a = points[i]
    const normal = cross(sub(points[j], a), sub(points[k], a))
    assert(Math.hypot(...normal) > 0)
    for (const p of points) assert(dot(normal, sub(p, a)) < 1e-8)
    for (const [s, t] of [
      [i, j],
      [j, k],
      [k, i],
    ]) {
      assert(!edges.has(s + "/" + t))
      if (!edges.delete(t + "/" + s)) edges.add(s + "/" + t)
    }
  }
  assert.equal(edges.size, 0)
}

test("不同种子保留底层沿街长边、贯通核心和非尖顶，截面严格凸且有中段转折", () => {
  const shapes = new Set<string>()
  for (let seed = 0; seed < 64; seed++) {
    const body = envelope({ ...size, seed })
    const base = body.section(0),
      top = body.section(body.height)
    const street = body.section(body.height / 10).filter(([, z]) => z === body.depth / 2)
    assert.equal(street.length, 2)
    assert(Math.abs(street[0][0] - street[1][0]) >= body.width * 0.6)
    assert(area(base) >= body.width * body.depth * 0.85)
    assert(area(top) >= body.width * body.depth * 0.25)
    assert(area(top) < area(base))
    assert(body.mesh.points.some(([, y]) => y > 0 && y < body.height))
    closedConvex(body.mesh)
    shapes.add(JSON.stringify(top))
    // 同时检查恰好穿过棱、顶点的截面。
    for (const y of new Set([0, 7.5, 18, 36, ...body.mesh.points.map((p) => p[1])])) {
      const ring = body.section(y)
      assert(ring.length >= 3)
      for (const [i, a] of ring.entries()) {
        const b = ring[(i + 1) % ring.length]
        assert(turn(a, b, ring[(i + 2) % ring.length]) > 0)
        for (const x of [-0.2, 0.2])
          for (const z of [-0.2, 0.2]) assert(turn(a, b, [x * body.width, z * body.depth]) >= -1e-8)
      }
    }
  }
  assert.equal(shapes.size, 64)
  assert.deepEqual(envelope({ ...size, seed: 9 }).mesh, envelope({ ...size, seed: 9 }).mesh)
})

test("自定义斜切面按真实高度改变截面边数，重合切面不重复封口", () => {
  const body = envelope({
    width: 10,
    depth: 10,
    height: 12,
    planes: [
      [1, 1, 1, 12],
      [2, 2, 2, 24],
      [0, 1, 0, 12],
    ],
  })
  closedConvex(body.mesh)
  assert.equal(body.section(2).length, 4)
  const middle = body.section(6.5)
  assert.equal(middle.length, 5)
  assert(Math.abs(area(middle) - (100 - 4.5 ** 2 / 2)) < 1e-8)
  assert.equal(body.section(12).length, 3)
  assert.equal(area(body.section(12)), 50)
  assert.deepEqual(body.section(12.1), [])
  assert.deepEqual(body.section(-1), [])
})

test("自定义体允许尖顶，点状截面返回空数组，外壳可直接用于体素采样", () => {
  const body = envelope({
    width: 8,
    depth: 8,
    height: 5,
    planes: [
      [5, 4, 0, 20],
      [-5, 4, 0, 20],
      [0, 4, 5, 20],
      [0, 4, -5, 20],
    ],
  })
  closedConvex(body.mesh)
  assert.deepEqual(body.section(5), [])
  assert(Math.abs(area(body.section(3.75)) - 4) < 1e-8)
  assert.equal(area(envelope({ ...size, planes: [] }).section(18)), size.width * size.depth)
  const result = rasterize(
    defineBuilding({
      name: "体量",
      build: () => [{ id: "mass", fill: "gold", sampling: "center", ...body.mesh }],
    }),
  )
  assert.deepEqual(result.warnings, [])
  const counts = Array(body.height).fill(0)
  for (let i = 0; i < result.cells.length; i += 5) counts[result.cells[i + 1]]++
  assert.deepEqual(counts, [64, 36, 16, 4, 0])
})

test("尺寸、法向量与剩余体积需要有效", () => {
  assert.throws(() => envelope({ ...size, width: 0 }), /宽度/)
  assert.throws(() => envelope({ ...size, planes: [[0, 0, 0, 1]] }), /法向量/)
  assert.throws(() => envelope({ ...size, planes: [[0, 1, 0, 0]] }), /体积/)
  assert.throws(() => envelope(size).section(NaN), /截面高度/)
})
