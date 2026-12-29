import type { Sample } from "astra-canvas"

// B143 的长脊、B245 的白边短脊，以及 B162 的两翼，均由一对长短轴控制。
// 山面收进 hip 格，坡面收进整条短轴。两个坡度的交线就是垂脊。
export function roof({ local, params: p }: Sample) {
  const { a, b, peak, hip, tone, curl, gilded } = p
  const x = Math.abs(Math.floor(local[0])),
    y = Math.floor(local[1]),
    z = Math.abs(Math.floor(local[2]))
  const [u, v, span, run] = a >= b ? [x, z, a, b] : [z, x, b, a]
  const i = span - u,
    j = run - v
  const along = Math.min(i / hip, j / run)
  const crest = !v && i >= hip
  const edge = Math.min(i, j),
    corner = Math.max(i, j)
  const curve = curl * Math.max(0, 1 - corner / Math.min(6, run)) ** 2
  const rib = Math.abs(i - (j * hip) / run) <= 0.5 && i <= hip
  const course = !rib && (i / hip < j / run ? v : u) % 4 === 0
  const slope = 2 + (peak - 2) * (0.32 * along + 0.68 * along ** 1.9)
  const steps = Math.round(2 * (slope + curve + (rib ? 0.65 : course && edge ? 0.42 : 0)))
  const top = Math.ceil(steps / 2)
  const tile = tone ? "slate" : "jade"
  const spine = gilded ? "bronze" : "stone"
  const tail = hip - i
  if (!v && tail <= 2 && y > peak) {
    if (tail <= 0 && y === peak + 1) return spine
    if (tail <= 0 && y === peak + 2) return tail === 0 ? "gold" : "bronzeHalf"
    if (tail === 1 && y <= peak + 3) return spine
    if (tail === 1 && y === peak + 4) return "tip"
    if (tail === 2 && y === peak + 3) return "goldHalf"
  }
  if (y > top || (crest && y > peak)) return
  if (y === top) {
    if (!corner) return "gold"
    if (!edge) return corner < 4 ? spine : "stoneHalf"
    if (rib) return tone ? "stone" : "ridge"
    return steps % 2 ? tile + "Half" : tile
  }
  if (!edge) {
    if (y === top - 1) return corner < 4 ? spine : "stone"
    if (y === top - 2 && corner % 2 === 0) return "cedar"
    return
  }
  if (!y && edge >= 2) return x % 5 && z % 5 ? "plank" : "ebony"
  if (y === top - 1 && edge === 1) return corner % 3 ? "beam" : "gold"
  if (top - y <= Math.ceil((1.6 * (peak - 2)) / hip) && (y > 0 || edge === 1)) return tile
}
