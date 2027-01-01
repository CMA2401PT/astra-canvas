import { locatePart } from "../workspace/sources.ts"
import { writeOutput } from "./output.ts"
import { changesAt } from "../scene/document.ts"
import { junctionPort, sides } from "../scene/roads.ts"
import { rasterizeVolume } from "../voxel/raster.ts"
import type { LoadedDocument } from "../workspace/load.ts"

interface Query {
  part?: string
  tree?: boolean
  structure?: boolean
  cell?: string
  out?: string
  force?: boolean
}

export async function evaluate(doc: LoadedDocument, v: Query) {
  const { project, warnings, index, marks, snapshot, instances, bounds, boxes, units } = doc
  const entry = v.part ? index.get(v.part) : undefined
  if (v.part && !entry) throw Error("未找到部件 " + v.part)
  const junction = entry?.part.kind === "junction" ? entry.part : undefined
  const part = entry && {
    ...locatePart(doc, units, entry.part.id),
    ...entry.part,
    fill: entry.fill,
    building: instances.get(entry.part.id)?.definition.name,
    defaults: instances.get(entry.part.id)?.definition.params,
    variant: entry.variant,
    bounds: boxes.get(entry.part.id),
    parent: entry.parent?.part.id,
    children: entry.part.kind === "group" ? entry.part.children.map((p) => p.id) : undefined,
    ports: junction && sides.map((side) => junctionPort(junction, side, entry.pose)),
    changes: changesAt(snapshot.layer, entry),
  }
  const structure = {
    title: project.scene.title,
    cameras: project.scene.cameras.map((c) => c.id),
    parts: index.size,
    bounds,
    instances: instances.size,
    tree: v.tree
      ? [...instances].map(([id, item]) => ({
          id,
          name: item.definition.name,
          file: units.get(item.definition),
          params: item.params,
          seed: item.seed,
          bounds: boxes.get(id),
        }))
      : undefined,
    part,
  }
  if (v.structure) return { ...structure, warnings }
  const { volume, materials, sources, warnings: notes } = rasterizeVolume(project)
  const query = v.cell?.split(",").map(Number)
  if (query && (query.length !== 3 || !query.every(Number.isSafeInteger)))
    throw Error("--cell x,y,z 需要三个整数")
  const summary = volume.summary(materials)
  let cell: unknown = query && { at: query, material: "air", mark: marks.get(query.join(",")) }
  if (query) {
    const hit = volume.get(query[0], query[1], query[2])
    if (hit) {
      const key = materials[hit.material]
      const mark = marks.get(query.join(","))
      const id = sources[hit.source] || (mark != null && snapshot.layer.marks?.[mark].owner) || null
      cell = {
        at: query,
        material: key,
        part: id,
        ...(id && locatePart(doc, units, id)),
        mark,
      }
    }
  }
  if (v.out) {
    const { cells } = volume.toVoxels(materials, sources, notes)
    await writeOutput(
      v.out,
      JSON.stringify({
        scene: project.scene,
        palette: project.palette,
        materials,
        sources,
        cells: [...cells],
      }),
      v.force,
    )
  }
  return {
    ...structure,
    voxels: volume.count(),
    summary,
    warnings: [...warnings, ...notes],
    cell,
    out: v.out,
  }
}
