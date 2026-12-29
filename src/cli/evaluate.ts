import { locatePart } from "../workspace/sources.ts"
import { writeOutput } from "./output.ts"
import { changesAt } from "../scene/document.ts"
import { junctionPort, sides } from "../scene/roads.ts"
import { rasterize } from "../voxel/raster.ts"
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
  const { cells, materials, sources, warnings: notes } = rasterize(project)
  const query = v.cell?.split(",").map(Number)
  if (query && (query.length !== 3 || !query.every(Number.isSafeInteger)))
    throw Error("--cell x,y,z 需要三个整数")
  const summary: Record<string, number> = Object.create(null)
  let cell: unknown = query && { at: query, material: "air", mark: marks.get(query.join(",")) }
  for (let i = 0; i < cells.length; i += 5) {
    const key = materials[cells[i + 3]]
    summary[key] = (summary[key] ?? 0) + 1
    if (query && query.every((n, j) => cells[i + j] === n)) {
      const mark = marks.get(query.join(","))
      const id = sources[cells[i + 4]] || (mark != null && snapshot.layer.marks?.[mark].owner) || null
      cell = {
        at: query,
        material: key,
        part: id,
        ...(id && locatePart(doc, units, id)),
        mark,
      }
    }
  }
  if (v.out)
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
  return {
    ...structure,
    voxels: cells.length / 5,
    summary,
    warnings: [...warnings, ...notes],
    cell,
    out: v.out,
  }
}
