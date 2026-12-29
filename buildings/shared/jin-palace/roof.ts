import type { Sample } from "astra-canvas"

// B20 下段四面起坡，收进约四成后留出直立山花。上半段两坡抬陡，
// 十字脊取纵横两片瓦面的较高一片，交线自然形成斜沟。
function slope(t: number) {
  return t * (0.22 + 0.78 * t)
}
export function roof({ local: [X, Y, Z], params: { A, B, mode, tone, rise, cx, cz } }: Sample) {
  const porch = mode === 4,
    skirt = mode === 0,
    spire = mode === 3
  const x = Math.abs(Math.floor(porch ? Z : X)),
    z = Math.abs(Math.floor(porch ? X : Z)),
    y = Math.floor(Y)
  const i = A - x,
    j = B - z,
    r = Math.min(A, B)
  const edge = Math.min(i, j),
    corner = Math.max(i, j)
  const rim = tone === 1 ? "birch" : tone === 2 ? "mist" : "mint"
  const ridge = tone === 1 ? "coin" : tone === 2 ? "mint" : "mist"
  const tile = tone === 2 ? "nightTile" : "darkTile"
  const half = tone === 2 ? "nightSlab" : "tileSlab"
  const lead = i <= j ? z : x
  if (!y && edge >= 3) return edge === 3 ? "ink" : "wood"

  // 下檐的屋心留给上层楼座。木鼓座收在栏下，穿廊不会被高脊截断。
  if (skirt && x <= cx && z <= cz) {
    if (y >= rise) return
    const inset = Math.min(cx - x, cz - z)
    if (inset === 0) return y === rise - 1 ? "ink" : y === rise - 2 ? "birch" : "cinnabar"
    return
  }

  let h: number
  let hip = i === j,
    main = false,
    verge = false,
    wall = false
  let end = 0,
    lateral = 0
  const shoulder = Math.min(A - 3, Math.max(3, Math.round(B * 0.45)))
  const belt = 2.5 + (rise - 2.5) * 0.23
  // 鸱尾向山花之外悬挑两格，十字脊的南北两端略高。
  if (mode === 1 || mode === 2) {
    const tip = !z ? shoulder - i : mode === 2 && !x ? shoulder - j : 0
    const lift = y - rise - (z ? 2 : 0)
    if (tip === 1 && (lift === 2 || lift === 3)) return lift === 3 ? ridge : rim
    if (tip === 2 && lift === 3) return "halfGold"
  }
  if (skirt) {
    const t = Math.min(i / (A - cx), j / (B - cz))
    h = 2.5 + (rise - 2.5) * slope(t)
    hip = i === j && edge <= Math.min(A - cx, B - cz)
  } else if (spire) {
    h = 2.5 + (rise - 2.5) * slope(edge / r)
  } else if (edge < shoulder) {
    h = 2.5 + (belt - 2.5) * slope(edge / shoulder)
  } else {
    const run = B - shoulder
    const transverse = belt + (rise - belt) * slope(1 - z / run)
    const axial = mode === 2 && x <= run ? belt + (rise + 2 - belt) * slope(1 - x / run) : -1
    const turn = axial > transverse
    h = Math.max(transverse, axial)
    end = (turn ? j : i) - shoulder
    lateral = turn ? x : z
    main = lateral === 0
    verge = end === 0
    wall = verge && y >= Math.floor(belt) - 1
    hip = false
    // 正脊尽头回挑，山花沿博风板镶边。
    if (!main) h += Math.max(0, 1 - end / 3) * 0.65
  }

  const kick = (porch ? 2.5 : skirt ? 3.8 : Math.min(6, r * 0.3)) * Math.max(0, 1 - corner / (r * 0.75)) ** 2
  const rib = !hip && !main && !verge && edge > 0 && lead % 4 === 0
  const halfSteps = Math.round(2 * (h + kick + (hip || verge || main ? 1 : rib ? 0.5 : 0)))
  const top = Math.ceil(halfSteps / 2) - 1
  const below = top - y
  if (below < 0) {
    const over = -below
    // 抱厦留低；正殿中央用莲托、宝珠与簪针，正脊两端为相向鸱吻。
    if (!porch && !skirt && x + z === 0 && over <= 6)
      return over >= 5 ? "pin" : over === 4 || over === 2 ? "coin" : over === 3 ? "azure" : ridge
    if (spire && x + z === 1 && y <= rise + 2) return y === rise + 2 ? "halfGold" : rim
    if (!porch && x + z === 1 && over <= 2 && main) return over === 2 ? "halfGold" : rim
    if (main && end <= 2) {
      if (end === 0 && over <= (porch ? 2 : 4)) return over === 1 ? ridge : over === 2 ? "coin" : "pin"
      if (end === 1 && over <= 2) return over === 1 ? rim : "halfGold"
      if (end === 2 && over === 1) return "fin"
    }
    if (main && end > 2 && end % 5 === 0 && over === 1) return "halfGold"
    if (!corner && over <= 3) return over === 1 ? "coin" : over === 2 ? "azure" : "pin"
    if (hip && edge === 3 && over === 1) return "halfGold"
    if (hip && !porch && edge === 5 && over <= 2) return over === 1 ? "birch" : "pin"
    return
  }
  if (!below) {
    if (main || verge) return ridge
    if (hip) return edge % 6 ? "mint" : ridge
    if (!edge) return halfSteps % 2 ? "fin" : rim
    return halfSteps % 2 ? half : tile
  }
  if (main || hip || verge) {
    if (below === 1) return rim
    if (below === 2) return "azure"
  }
  if (wall) {
    if (below === 3) return "birch"
    if (below === 4) return "vermilion"
    const bead = Math.abs(y - Math.floor(belt) - 2) + lateral
    if (!bead) return "coin"
    if (bead === 1) return "azure"
    if (bead === 2) return "birch"
    if (bead === 3 || y === Math.floor(belt)) return "ink"
    return lateral % 3 ? "porcelain" : "vermilion"
  }
  if (!edge) {
    if (below === 1) return "cinnabar"
    if (below === 2) return lead % 2 ? "ink" : "birch"
    if (below === 3 && kick > 1 && lead % 2 === 0) return "cinnabar"
    return
  }
  if (edge === 1 && below === 2) return "vermilion"
  if (below <= 2 || (below === 3 && h > belt)) return tile
}
