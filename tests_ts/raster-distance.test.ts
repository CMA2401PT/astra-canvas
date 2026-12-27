import { test } from "node:test"
import assert from "node:assert/strict"
import { Line3, Triangle, Vector3 } from "three"
import { compose, IDENTITY, toLocal } from "../src/geometry/math.ts"
import type { Leaf, Point, Project, Sample, Transform } from "../src/scene/types.ts"
import { visitRaster, type Report } from "../src/voxel/raster.ts"

function sample(leaf: Leaf, transform?: Transform, procedural = true) {
  const samples: Sample[] = []
  const cells: Point[] = []
  const reports: Report[] = []
  const project: Project = {
    palette: { red: { name: "红", color: "#ee3344" } },
    fills: {
      record: {
        name: "采样",
        preview: "red",
        apply(s) {
          samples.push(s)
          return "red"
        },
      },
    },
    scene: {
      seed: 1,
      title: "",
      cameras: [],
      parts: [{ id: "group", kind: "group", transform, fill: procedural ? "record" : "red", children: [leaf] }],
    },
  }
  const { warnings } = visitRaster(
    project,
    (_, render) => {
      const report = render((cell) => cells.push(cell))
      reports.push(report)
      return report
    },
    () => {},
  )
  return { samples, output: { cells, reports, warnings } }
}

test("嵌套镜像和旋转下的采样坐标、形体距离及线段沿程与几何投影一致", () => {
  const parent: Transform = { rotate: [12, 29, 7], scale: [-1.5, 0.9, 1.25], translate: [320, -31, 0.1] }
  const transform: Transform = { rotate: [23, -5, 82], translate: [3.25, 0, -1.25] }
  const pose = compose(compose(IDENTITY, parent), transform)
  const a: Point = [1.3, 2, 0.5],
    b: Point = [8.75, -1.25, 6.15],
    c: Point = [-2.4, 7, 3]
  const line = new Line3(new Vector3(...a), new Vector3(...b))
  const face = new Triangle(line.start, line.end, new Vector3(...c))
  const parts: Leaf[] = [
    { kind: "box", id: "box", center: c, size: [4, 7, 5], transform },
    { kind: "line", id: "line", points: [a, b], transform, radius: 0.91 },
    { kind: "face", id: "skin", points: [a, b, c], transform },
    { kind: "face", id: "plate", points: [a, b, c], transform, thickness: 1, sampling: 0.1 },
  ]
  for (const part of parts) {
    const { samples } = sample(part, parent)
    assert(samples.length > 5)
    for (const s of samples) {
      assert.deepEqual(s.world, s.cell.map((n) => n + 0.5))
      assert.deepEqual(s.local, toLocal(pose, s.world))
      const p = new Vector3(...s.local)
      const closest = new Vector3(...c)
      if (part.kind === "line") line.closestPointToPoint(p, true, closest)
      if (part.kind === "face") face.closestPointToPoint(p, closest)
      assert(Math.abs(s.distance - p.distanceTo(closest)) < 1e-11)
      const along = part.kind === "line" ? line.start.distanceTo(closest) : 0
      assert(Math.abs(s.along - along) < 1e-11)
    }
  }
})

test("跨格薄片、折线与退化段的纯色写入保持顺序和预算", () => {
  const points: Point[] = [[-2, 1, 3], [0, 2, 0], [4, -1, 3]]
  const leaves: Leaf[] = [
    { kind: "point", id: "dot", center: points[0] },
    { kind: "line", id: "path", points, sampling: 1 },
    { kind: "line", id: "pin", points: [points[0], points[0]] },
    { kind: "face", id: "face", points, sampling: "touch" },
  ]
  for (const part of leaves) {
    const { output, samples } = sample(part)
    assert.deepEqual(sample(part, undefined, false).output, output)
    assert(samples.length && samples.every((s) => s.coverage === 1))
    if (part.id === "pin") {
      assert.equal(samples[0].along, 0)
      assert.equal(samples[0].distance, Math.hypot(0.5, 0.5, 0.5))
    }
  }
})
