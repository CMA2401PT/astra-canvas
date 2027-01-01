import { sweep, type MeshForm, type Point, type Profile, type SweepOptions } from "astra-canvas"

export { sweep, type SweepOptions }

/** 生成圆截面轮廓。 */
export function circleProfile(radius: number, sides = 16): Profile {
  return Array.from({ length: sides }, (_, i) => {
    const a = (-i * Math.PI * 2) / sides
    return [Math.cos(a) * radius, Math.sin(a) * radius] as const
  })
}

/** 生成圆角矩形截面轮廓（适合船肋、拱梁、机械臂与飞檐翼板）。 */
export function roundedRectProfile(width: number, depth: number, cornerRadius = 1, cornerSteps = 3): Profile {
  const hw = Math.max(0.2, width / 2)
  const hd = Math.max(0.2, depth / 2)
  const r = Math.min(Math.max(0, cornerRadius), hw * 0.9, hd * 0.9)
  if (r <= 1e-4) {
    return [
      [hw, hd],
      [-hw, hd],
      [-hw, -hd],
      [hw, -hd],
    ]
  }
  const corners: [number, number, number][] = [
    [hw - r, hd - r, 0],
    [-(hw - r), hd - r, Math.PI * 0.5],
    [-(hw - r), -(hd - r), Math.PI],
    [hw - r, -(hd - r), Math.PI * 1.5],
  ]
  const pts: [number, number][] = []
  for (const [cx, cz, start] of corners) {
    for (let i = 0; i <= cornerSteps; i++) {
      const a = start + (i / cornerSteps) * (Math.PI * 0.5)
      pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r])
    }
  }
  return pts
}

/** 沿任意三维脊线扫掠变径圆管/触须/拱肋（t ∈ [0, 1] 控制半径包络）。 */
export function taperedTube(
  spine: readonly Point[],
  radiusAt: (t: number) => number,
  { sides = 14, ...options }: SweepOptions & { sides?: number } = {},
): MeshForm {
  return sweep(spine, (t) => circleProfile(Math.max(0.25, radiusAt(t)), sides), options)
}
