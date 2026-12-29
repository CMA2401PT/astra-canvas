import { seedFor } from "astra-canvas"

export const defaults = { width: 0, depth: 0, floors: 0, kind: -1, tone: -1, form: -1 }
const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, Math.round(x)))

// 坐标均为相对于中轴的整格编号，a、b 是从中轴到墙或檐的距离。
// form：单座、偏厦、抱厦、中高双翼。front 是三格入口所在的墙线，接路时可直接取用。
export function housePlan(seed: number, p: Partial<typeof defaults> = {}) {
  const pick = (key: string, n: number) => Math.floor((seedFor(seed, key) / 2 ** 32) * n)
  const size = (n: number | undefined, min: number, max: number, key: string) =>
    n
      ? 1 + 2 * Math.floor((Math.max(min, Math.min(max, n)) - 1) / 2)
      : min + 2 * pick(key, (max - min) / 2 + 1)
  const width = size(p.width, 21, 43, "span")
  const depth = size(p.depth, 17, 35, "length")
  const w = (width - 1) / 2,
    d = (depth - 1) / 2
  const kind = p.kind === undefined || p.kind < 0 ? pick("use", 3) : clamp(p.kind, 0, 2)
  const tone = p.tone === undefined || p.tone < 0 ? Number(pick("tile", 3) === 0) : clamp(p.tone, 0, 1)
  const floors = p.floors ? clamp(p.floors, 1, 3) : [1, 2, 2, 3][pick("levels", 4)]
  const choices = [0]
  if (w >= 16 && d >= 11) choices.push(1)
  if (w >= 12 && d >= 11) choices.push(2)
  if (w >= 15 && floors > 1) choices.push(3)
  const request = clamp(p.form ?? -1, -1, 3)
  const form =
    request < 0 ? choices[pick("outline", choices.length)] : choices.includes(request) ? request : 0
  const side = pick("side", 2) ? 1 : -1
  const extension = form === 1 || form === 2 ? 2 * Math.min(d - 7, 4 + pick("porch", 4)) : 0
  const z = -extension / 2
  const b = d + z - 3
  const wingA = form === 1 ? Math.min(7, Math.floor((w - 6) / 2)) : 8 + pick("bay", 3)
  const wingX = form === 1 ? (w - wingA) * side : 0
  const front = form === 2 ? d - 3 : z + b
  const pitch = (kind ? 12 : 9) + pick("lintel", 2)
  const first = form === 2 ? pitch + 1 : pitch
  const upper = 8 + pick("upper", 3)
  const wings = []
  const levels = []
  const roofs: Array<ReturnType<typeof roof>> = []
  const house = { kind, tone, timber: pick("timber", 3), bay: 4 + pick("column", 3) }
  let height = 0
  function roof(id: string, x: number, z: number, y: number, a: number, b: number) {
    const run = Math.min(a, b)
    const peak = Math.max(4, Math.round(run * (0.7 + 0.07 * pick(id, 4))))
    const hip = Math.max(2, Math.floor(run * (0.5 + 0.12 * pick(id + "-hip", 4))))
    const rise = peak + 5
    height = Math.max(height, y + rise)
    return { id, x, y, z, a, b, peak, hip, rise, tone, curl: 1 + pick(id + "-tail", 3) }
  }
  const topA = form === 3 ? w - 9 : w - 3
  for (let i = 0; i < floors; i++) {
    const a = i ? topA : w - 3
    const h = i ? upper : first
    const y = i ? first + (i - 1) * upper : 0
    levels.push({
      ...house,
      x: 0,
      z,
      y,
      a,
      b,
      h,
      level: i,
      last: +(i === floors - 1),
      opening: !i && extension ? wingX : 0,
      wing: 0,
    })
    if (i === floors - 1) roofs.push(roof("main", 0, z, y + h, topA + 3, b + 3))
    if (!i && form === 3)
      for (const sign of [-1, 1]) {
        roofs.push(roof("side-" + sign, sign * (w - 4), z, h, 4, d))
      }
  }
  // 偏厦与抱厦的后墙恰好落在正房前墙上。两处门洞共用同一条中线。
  if (extension) {
    const h = form === 2 ? pitch : 7 + pick("annex", 2)
    const z = d - 3 - extension / 2
    wings.push({
      ...house,
      x: wingX,
      z,
      y: 0,
      a: wingA - 2,
      b: extension / 2,
      h,
      level: 0,
      last: 1,
      opening: 0,
      wing: 1,
    })
    roofs.push(roof("annex", wingX, z, h, wingA, extension / 2 + 3))
  }
  return {
    width,
    depth,
    height,
    front,
    floors,
    form,
    kind,
    tone,
    levels,
    wings,
    roofs,
    sign: pick("name", 6),
    pennant: side,
    gilded: pick("bronze", 2),
  }
}
