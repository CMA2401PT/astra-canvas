import { clamp, defineBuilding, hash2, type Fill, type Point } from "astra-canvas"
import {
  alpineCloudDyes,
  dawnCloudDyes,
  formBank,
  makeCloudPalette,
  twilightCloudDyes,
  type Thermal,
} from "@/shared/lib/clouds.ts"

const alpine = makeCloudPalette(alpineCloudDyes, { prefix: "alp" })
const twilight = makeCloudPalette(twilightCloudDyes, { prefix: "twi" })
const dawn = makeCloudPalette(dawnCloudDyes, { prefix: "dwn" })

export function cloudBankPlan(raw: Record<string, number>, seed = 108) {
  const span = clamp(Math.round(raw.span ?? 140), 48, 360)
  const rise = clamp(Math.round(raw.rise ?? 56), 20, 180)
  const depth = clamp(Math.round(raw.depth ?? 84), 32, 240)
  const shear = clamp(raw.shear ?? 0.22, -0.85, 0.85)
  const puffs = clamp(Math.round(raw.puffs ?? 7), 3, 16)
  const tone = clamp(Math.round(raw.tone ?? 0), 0, 2)

  const heads: Thermal[] = []
  for (let i = 0; i < puffs; i++) {
    const u = puffs === 1 ? 0 : i / (puffs - 1) - 0.5
    const arch = 1 - 1.35 * u * u
    const jx = (hash2(i, 1, seed) - 0.5) * span * 0.16
    const jy = (hash2(i, 2, seed) - 0.35) * rise * 0.28
    const jz = (hash2(i, 3, seed) - 0.5) * depth * 0.36
    const cx = u * span * 0.68 + jx
    const cy = arch * rise * 0.28 + jy
    const cz = jz
    const rx = span * (0.18 + 0.11 * arch + 0.06 * hash2(i, 4, seed))
    const ry = rise * (0.28 + 0.22 * arch + 0.08 * hash2(i, 5, seed))
    const rz = depth * (0.24 + 0.12 * arch + 0.06 * hash2(i, 6, seed))
    heads.push([cx, cy, cz, rx, ry, rz])
  }
  const scale = clamp(Math.min(span, depth) / 145, 0.38, 1.25)
  const sun: Point = tone === 2 ? [span * 2.4, rise * 1.4, -depth * 2.2] : [-span * 2.1, rise * 2.6, depth * 1.8]
  return { span, rise, depth, shear, puffs, tone, heads, scale, sun }
}

type CachedBank = { grid: NonNullable<Fill["schematic"]>; keys: string[] }
const bankCache = new Map<string, CachedBank>()

function cacheKey(p: { span: number; rise: number; depth: number; shear: number; puffs: number; tone: number }, seed: number) {
  return `${Math.round(p.span)}:${Math.round(p.rise)}:${Math.round(p.depth)}:${p.shear.toFixed(3)}:${Math.round(p.puffs)}:${Math.round(p.tone)}:${seed}`
}

function resolveBank(raw: Record<string, number>, seed: number): CachedBank {
  const plan = cloudBankPlan(raw, seed)
  const key = cacheKey(plan, seed)
  let entry = bankCache.get(key)
  if (!entry) {
    const keys = plan.tone === 1 ? twilight.keys : plan.tone === 2 ? dawn.keys : alpine.keys
    const bank = formBank(
      { id: "cloud", name: "积云气团", heads: plan.heads, shear: plan.shear, scale: plan.scale },
      { sun: plan.sun, altitude: 0, heightRange: Math.max(40, plan.rise * 1.4), keys },
    )
    entry = { grid: bank.fill.schematic!, keys }
    bankCache.set(key, entry)
  }
  return entry
}

const defaults = { span: 140, rise: 56, depth: 84, shear: 0.22, puffs: 7, tone: 0 }

export default defineBuilding({
  name: "流云 · 热对流体积积云",
  namespace: "shared-cloud-bank",
  seed: 108,
  environment: "ink",
  params: defaults,
  normalize(p, seed) {
    const { span, rise, depth, shear, puffs, tone } = cloudBankPlan(p, seed)
    return { span, rise, depth, shear, puffs, tone }
  },
  palette: {
    ...alpine.palette,
    ...twilight.palette,
    ...dawn.palette,
  },
  build({ params, seed }) {
    const plan = cloudBankPlan(params, seed)
    const keys = plan.tone === 1 ? twilight.keys : plan.tone === 2 ? dawn.keys : alpine.keys
    const bank = formBank(
      { id: "cloud", name: "积云气团", heads: plan.heads, shear: plan.shear, scale: plan.scale },
      { sun: plan.sun, altitude: 0, heightRange: Math.max(40, plan.rise * 1.4), keys },
    )
    bankCache.set(cacheKey(plan, seed), { grid: bank.fill.schematic!, keys })
    return [
      {
        ...bank.part,
        fill: "vapor",
        params: {
          span: plan.span,
          rise: plan.rise,
          depth: plan.depth,
          shear: plan.shear,
          puffs: plan.puffs,
          tone: plan.tone,
          _seed: seed,
        },
      },
    ]
  },
  fills: {
    vapor: {
      name: "体积云水表皮",
      preview: "alp12",
      apply({ uvw: [u, v, t], params }) {
        const seed = Math.round(params._seed ?? 108)
        const { grid, keys } = resolveBank(params, seed)
        const [w, h, d] = grid.size
        const ix = Math.min(w - 1, Math.max(0, Math.floor(u * w)))
        const iy = Math.min(h - 1, Math.max(0, Math.floor(v * h)))
        const iz = Math.min(d - 1, Math.max(0, Math.floor(t * d)))
        const pos = ix + w * (iz + d * iy)
        let a = 0,
          b = grid.positions.length
        while (a < b) {
          const mid = (a + b) >> 1
          if (grid.positions[mid] < pos) a = mid + 1
          else b = mid
        }
        if (grid.positions[a] === pos) return keys[grid.ids[a]]
      },
    },
  },
  cameras: [
    {
      id: "main",
      name: "云团",
      eye: [145, 72, 225],
      target: [0, 8, 0],
      fov: 42,
      ortho: 150,
      rect: [0, 0, 1, 1],
    },
  ],
})
