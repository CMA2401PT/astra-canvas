import { ROOT } from "../scene/assembly.ts"
import { isBuilding, type Options } from "../scene/building.ts"
import { composeProject } from "../scene/document.ts"
import { rasterize } from "../voxel/raster.ts"
import { placementExample } from "../workspace/asset-info.ts"
import { loadDocument } from "../workspace/load.ts"

// Measure occupied cells, including overhangs and fill cutouts. A geometric bounding box is not a voxel count.
function occupied(cells: Int32Array) {
  if (!cells.length) return
  const min = [Infinity, Infinity, Infinity]
  const max = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < cells.length; i += 5) {
    for (let j = 0; j < 3; j++) {
      min[j] = Math.min(min[j], cells[i + j])
      max[j] = Math.max(max[j], cells[i + j])
    }
  }
  return { min, size: max.map((v, j) => v - min[j] + 1), blocks: cells.length / 5 }
}

export async function fitAsset(path: string, options: Pick<Options, "params" | "seed">, size?: string) {
  const limit = size?.split(",").map(Number)
  if (limit && (limit.length !== 3 || limit.some((n) => !Number.isSafeInteger(n) || n <= 0)))
    throw Error("--size 需要正整数 宽,高,深（X,Y,Z）")
  const { base, layout } = await loadDocument(path, { defaults: true })
  if (!isBuilding(base)) throw Error("试放需要 defineBuilding 建筑")
  const { params = {}, seed } = options
  const controls: Record<string, number> = {}
  const unmet: string[] = []
  const check: string[] = []
  for (const [key, value] of Object.entries(params)) {
    if (!Object.hasOwn(base.params ?? {}, key)) unmet.push("未声明参数 " + key)
    else controls[key] = value
  }
  const doc = composeProject(base, { changes: { [ROOT]: { controls, ...(seed !== undefined && { seed }) } } })
  const root = doc.instances.get(ROOT)!
  for (const [key, value] of Object.entries(controls)) {
    if (root.params[key] !== value) unmet.push(`${key} 要求 ${value}，实际 ${root.params[key]}`)
    else if (!Object.hasOwn(root.checked ?? {}, key)) check.push(key + " 未提供参数校验，请核对生成结果")
  }
  const { cells, warnings } = rasterize(doc.project)
  const box = occupied(cells)
  if (!box) unmet.push("没有生成可见方块")
  if (limit && box && box.size.some((n, i) => n > limit[i])) {
    const [x, y, z] = box.size
    const missing = box.size.flatMap((n, i) =>
      n > limit[i] ? [["宽度", "限高", "进深"][i] + "少 " + (n - limit[i]) + " 格"] : [],
    )
    unmet.push(
      "超出可用空间 " +
        limit.join("×") +
        "，" +
        missing.join("，") +
        (z <= limit[0] && y <= limit[1] && x <= limit[2] ? "，可试转向 90°" : ""),
    )
  }
  const example = placementExample(path.startsWith("@/") ? path : layout.entry, {
    ...(Object.keys(controls).length && {
      params: Object.fromEntries(Object.keys(controls).map((key) => [key, root.params[key]])),
    }),
    ...(seed !== undefined && { seed }),
  })
  check.push(...doc.warnings, ...warnings)
  return {
    title: base.name,
    path,
    decision: unmet.length ? "需调整" : check.length ? "待核验" : "可直接用",
    unmet,
    check,
    occupied: box,
    params: root.params,
    seed: root.seed,
    example,
  }
}
