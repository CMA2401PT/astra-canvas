import { createGzip } from "node:zlib"
import { pipeline } from "node:stream/promises"
import type { Point } from "../scene/types.ts"

// Sponge v3 wraps a named Schematic in an unnamed root. All tag and block
// names below are ASCII. The optional source position survives cropping without
// moving a pasted building away from the user.
export const DATA_VERSION = 5023 // Java 26.3, the block registry in the default resource pack.
const MAX_DATA = 0x7fffffff

export interface Schematic {
  min: Point
  size: Point
  palette: Map<string, number>
  // Sparse XZY order. Indices identify only non-air cells. Gaps are air (0).
  positions: Uint32Array
  ids: Uint32Array
}

export function volumeOf([width, height, length]: Point) {
  for (const side of [width, height, length])
    if (!Number.isInteger(side) || side < 1 || side > 65535)
      throw Error("建筑的单边尺寸需在 1 到 65,535 格之间，请只显示较小的区域后导出")
  const volume = width * height * length
  if (volume > MAX_DATA) throw Error("建筑包围盒超过 .schem 数据长度上限，请只显示较小的区域后导出")
  return volume
}

function header({ min, size, palette }: Schematic, length: number) {
  const parts: Buffer[] = []
  function int(value: number) {
    const b = Buffer.allocUnsafe(4)
    b.writeInt32BE(value)
    parts.push(b)
  }
  function short(value: number) {
    const b = Buffer.allocUnsafe(2)
    b.writeUInt16BE(value)
    parts.push(b)
  }
  function tag(type: number, name: string) {
    parts.push(Buffer.from([type]))
    const bytes = Buffer.from(name, "ascii")
    short(bytes.length)
    parts.push(bytes)
  }
  function vector(name: string, value: Point) {
    tag(11, name)
    int(3)
    for (const n of value) int(n)
  }
  function end() {
    parts.push(Buffer.from([0]))
  }
  tag(10, "")
  tag(10, "Schematic")
  tag(3, "Version")
  int(3)
  tag(3, "DataVersion")
  int(DATA_VERSION)
  for (const [i, name] of ["Width", "Height", "Length"].entries()) {
    tag(2, name)
    short(size[i])
  }
  vector("Offset", [0, 0, 0])
  tag(10, "Metadata")
  tag(10, "AstraCanvas")
  vector("Min", min)
  end()
  end()
  tag(10, "Blocks")
  tag(10, "Palette")
  for (const [state, index] of palette) {
    tag(3, state)
    int(index)
  }
  end()
  tag(7, "Data")
  int(length)
  return Buffer.concat(parts)
}

// NBT needs the byte length first. Count continuation bytes over occupied cells
// only. Stream the gaps into gzip without allocating the bounding box in RAM.
function* nbt(input: Schematic) {
  const { positions, ids, size, palette } = input
  const volume = volumeOf(size)
  if (palette.get("minecraft:air") !== 0 || ids.length !== positions.length) throw Error("无效的方块表")
  let length = volume
  for (let i = 0; i < ids.length; i++) {
    if (!ids[i] || ids[i] >= palette.size || positions[i] >= volume || (i > 0 && positions[i] <= positions[i - 1]))
      throw Error("无效的方块位置或状态")
    for (let v = ids[i] >>> 7; v; v >>>= 7) length++
  }
  if (length > MAX_DATA) throw Error("方块状态数据超过 .schem 长度上限，请分区导出")
  yield header(input, length)
  const capacity = 256 * 1024
  let buffer = Buffer.alloc(capacity)
  let used = 0,
    next = 0
  for (let i = 0; i <= ids.length; i++) {
    const index = i === ids.length ? volume : positions[i]
    let air = index - next
    while (air >= capacity - used) {
      air -= capacity - used
      yield buffer
      buffer = Buffer.alloc(capacity)
      used = 0
    }
    used += air
    if (i === ids.length) break
    let value = ids[i]
    do {
      buffer[used++] = (value & 127) | (value >= 128 ? 128 : 0)
      value >>>= 7
      if (used === capacity) {
        yield buffer
        buffer = Buffer.alloc(capacity)
        used = 0
      }
    } while (value)
    next = index + 1
  }
  if (used) yield buffer.subarray(0, used)
  yield Buffer.alloc(3) // end Blocks, Schematic, root
}

export async function encodeSchematic(input: Schematic) {
  const chunks: Buffer[] = []
  await pipeline(nbt(input), createGzip({ level: 6 }), async (stream) => {
    for await (const bytes of stream) chunks.push(bytes)
  })
  return Buffer.concat(chunks)
}
