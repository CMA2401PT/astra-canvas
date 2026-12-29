import { envelope, floorPlate, seedFor, type EnvelopePlane, type FloorPlate } from "astra-canvas"

export const pitch = 6
export const uses = ["旅店", "餐饮", "商店", "办公", "住宅"]
export const forms = ["削角", "叠台", "双翼", "转角", "偏塔"]
export const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, Math.round(n)))
export const defaults = {
  width: 0,
  depth: 0,
  floors: 0,
  kind: -1,
  form: -1,
  style: -1,
  tone: -1,
  crown: -1,
  signs: 1,
  signSeed: -1,
  interiors: 1,
  interiorSeed: -1,
  links: 0,
  west: 0,
  east: 0,
  stage: 3,
  cut: 0,
}

// 形体只由这几个量决定。装修、招牌和室内不会反过来改变它。
export function mass(
  seed: number,
  width: number,
  depth: number,
  floors: number,
  form: number,
  planes?: readonly EnvelopePlane[],
) {
  const body = envelope({ seed, width, depth, height: floors * pitch, planes })
  const turn = seedFor(seed, "wing") % 2 ? 1 : -1
  const podium = Math.min(floors - 1, 2 + (seedFor(seed, "podium") % 3))
  const group = form === 0 ? 1 : form === 4 ? 3 : 2
  const plates: FloorPlate[] = []
  for (let i = 0; i < floors; i++) {
    const section = body.section(pitch * group * Math.floor(i / group))
    const step = Math.floor(i / 2)
    const plate = floorPlate(section, (x, z) => {
      const u = (x + 0.5) * turn,
        v = z + 0.5
      // 楼梯与连廊有保留空间。最底层连续，分叉从裙楼顶开始。
      if (i < podium) return true
      switch (form) {
        case 1:
          return u < Math.max(7, width / 2 - step * 3) && v < Math.max(7, depth / 2 - step * 2)
        case 2:
          return Math.abs(u) > width * 0.14 || v <= 7
        case 3:
          return u < -2 || v <= 7
        case 4:
          return u <= 7 && (i < floors * 0.72 || v >= -7)
        default:
          return true
      }
    })
    for (let x = -4; x < 0; x++)
      for (let z = -4; z <= 0; z++) if (!plate.inside(x, z, 2)) throw Error("楼板没有为折返梯保留净空")
    plates.push(plate)
  }
  return { body, plates }
}

export function cityPlan(
  seed: number,
  p: Readonly<Record<string, number>> = {},
  planes?: readonly EnvelopePlane[],
) {
  const pick = (key: string, n: number) => Math.floor((seedFor(seed, key) / 4294967296) * n)
  const choice = (key: string, n: number) => (p[key] >= 0 ? limit(p[key], 0, n - 1) : pick(key, n))
  const size = (key: string) => (p[key] ? 2 * limit(p[key] / 2, 14, 32) : 28 + 2 * pick(key, 8))
  const width = size("width"),
    depth = size("depth")
  const floors = p.floors ? limit(p.floors, 2, 24) : 3 + pick("floors", 10)
  const form = choice("form", forms.length),
    kind = choice("kind", uses.length)
  const signSeed = p.signSeed >= 0 ? Math.floor(p.signSeed) : seedFor(seed, "shop")
  return {
    seed,
    width,
    depth,
    floors,
    form,
    kind,
    signSeed,
    style: choice("style", 4),
    tone: choice("tone", 6),
    bay: 4 + pick("bay", 3),
    crown: p.crown >= 0 ? limit(p.crown, 0, 4) : pick("crown", 4),
    ...mass(seed, width, depth, floors, form, planes),
  }
}
export type CityPlan = ReturnType<typeof cityPlan>
