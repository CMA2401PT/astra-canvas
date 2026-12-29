import assert from "node:assert/strict"
import { test } from "node:test"
import { envelope, floorPlate, rectangle, type FloorPlate, type Point2 } from "astra-canvas"

function checkCover(plate: FloorPlate, expected: Set<string>) {
  const covered = new Set<string>()
  for (const { x, z, width, depth } of plate.rectangles) {
    assert([x, z, width, depth].every(Number.isSafeInteger))
    assert(width > 0 && depth > 0)
    for (let i = x; i < x + width; i++)
      for (let j = z; j < z + depth; j++) {
        const key = i + "," + j
        assert(!covered.has(key), "矩形重叠 " + key)
        covered.add(key)
      }
  }
  assert.equal(plate.area, expected.size)
  assert.deepEqual(covered, expected)
}

// 用字符图穷举最近空格，独立核对扫描线、边界距离和每格向外的方向。
function checkGrid(plate: FloorPlate, x0: number, z0: number, rows: string[]) {
  const cells = new Set<string>()
  const empty: Point2[] = []
  for (let j = -1; j <= rows.length; j++)
    for (let i = -1; i <= rows[0].length; i++) {
      const x = i + x0,
        z = j + z0
      if (rows[j]?.[i] === "#") cells.add(x + "," + z)
      else {
        empty.push([x, z])
        assert(!plate.inside(x, z))
        assert.equal(plate.inset(x, z), -1)
        assert.equal(plate.side(x, z), -1)
      }
    }
  checkCover(plate, cells)
  for (const key of cells) {
    const [x, z] = key.split(",").map(Number)
    const inset = Math.min(...empty.map(([a, b]) => Math.abs(a - x) + Math.abs(b - z))) - 1
    assert.equal(plate.inset(x, z), inset)
    assert(plate.inside(x, z, inset))
    assert(!plate.inside(x, z, inset + 1))
    const [dx, dz] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ][plate.side(x, z)]
    assert.equal(plate.inset(x + dx, z + dz), inset - 1)
  }
}

test("凹形楼板同一行分两段，反绕、重复首点和负坐标都保持相同覆盖", () => {
  const u: Point2[] = [
    [-5, -3],
    [4, -3],
    [4, 3],
    [1, 3],
    [1, 0],
    [-3, 0],
    [-3, 3],
    [-5, 3],
  ]
  for (const ring of [u, [...u, u[0]].reverse()]) {
    const plate = floorPlate(ring)
    assert.equal(plate.rectangles.length, 3)
    checkGrid(plate, -5, -3, ["#########", "#########", "#########", "##....###", "##....###", "##....###"])
  }
})

test("挖去天井后，矩形不跨洞，内缘与外缘都参与距离和朝向计算", () => {
  const plate = floorPlate(rectangle(10, 8), (x, z) => x < -1 || x >= 1 || z < -1 || z >= 1)
  checkGrid(plate, -5, -4, [
    "##########",
    "##########",
    "##########",
    "####..####",
    "####..####",
    "##########",
    "##########",
    "##########",
  ])
  assert.equal(plate.rectangles.length, 4)
  assert.equal(plate.side(-1, 1), 0)
  assert.equal(plate.side(-2, -1), 1)
  assert.equal(plate.side(-1, -2), 2)
  assert.equal(plate.side(1, -1), 3)
})

test("按格心采样左闭右开、上闭下开，非整数格号不应误读相邻行", () => {
  const plate = floorPlate([
    [0.5, -2.5],
    [4.5, -2.5],
    [4.5, 1.5],
    [0.5, 1.5],
  ])
  checkGrid(plate, 0, -3, ["####", "####", "####", "####"])
  assert.deepEqual(plate.rectangles, [{ x: 0, z: -3, width: 4, depth: 4 }])
  assert.equal(plate.inset(0.5, -2.5), -1)
  assert(!plate.inside(0.5, -2.5))
  assert.equal(plate.side(0.5, -2.5), -1)
})

test("随机凸体截面生成的楼板与逐格半平面判定一致", () => {
  for (const seed of [1, 7, 43, 86]) {
    const body = envelope({ width: 24, depth: 20, height: 36, seed })
    for (const y of [0, 5.25, 21, 36]) {
      const ring = body.section(y)
      const expected = new Set<string>()
      for (let x = -12; x < 12; x++)
        for (let z = -10; z < 10; z++)
          if (
            ring.every(([a, b], i) => {
              const [c, d] = ring[(i + 1) % ring.length]
              return (c - a) * (z + 0.5 - b) >= (d - b) * (x + 0.5 - a)
            })
          )
            expected.add(x + "," + z)
      checkCover(floorPlate(ring), expected)
    }
  }
})

test("拒绝空轮廓、无效顶点、过大跨度与没有格心的楼板", () => {
  assert.throws(() => floorPlate([]), /三个点/)
  assert.throws(
    () =>
      floorPlate([
        [0, 0],
        [NaN, 1],
        [1, 0],
      ]),
    /有限数/,
  )
  assert.throws(() => floorPlate(rectangle(9000001, 1)), /过大/)
  assert.throws(() => floorPlate(rectangle(0.5, 0.5)), /没有覆盖/)
  assert.throws(() => floorPlate(rectangle(8, 4), () => false), /没有覆盖/)
})
