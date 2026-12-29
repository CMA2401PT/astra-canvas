import assert from "node:assert/strict"
import { rasterize, type Source } from "astra-canvas"

// 以实际占据的格子检查接缝。共边、共角的方块不算连接。
export function connectedVolume(
  source: Source,
  check?: (name: string, x: number, y: number, z: number) => void,
) {
  const { cells, materials, warnings } = rasterize(source)
  assert.deepEqual(warnings, [])
  const blocks = new Map<string, string>()
  for (let i = 0; i < cells.length; i += 5) {
    const [x, y, z, id] = cells.subarray(i, i + 4)
    const name = materials[id].split("::").at(-1)!
    check?.(name, x, y, z)
    blocks.set([x, y, z].join(), name)
  }
  const unseen = new Set(blocks.keys())
  assert(unseen.size)
  const first = unseen.values().next().value!
  const queue = [first]
  unseen.delete(first)
  for (const pos of queue) {
    const p = pos.split(",").map(Number)
    for (let j = 0; j < 3; j++)
      for (const d of [-1, 1]) {
        p[j] += d
        const next = p.join()
        p[j] -= d
        if (unseen.delete(next)) queue.push(next)
      }
  }
  assert.equal(unseen.size, 0, "未接入主体的方块 " + unseen.values().next().value)
  return (x: number, y: number, z: number) => blocks.get([x, y, z].join())
}
