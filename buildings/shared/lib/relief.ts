import { fbm2, noise2 } from "astra-canvas"

export interface DeepBottomOptions {
  /** 整个地质切块的底部基准标高（如 -22、-24） */
  baseY: number
  /** 内陆连续实心岩土厚度（默认 12 格，彻底消除 1~2 格薄壳） */
  crustDepth?: number
  /** 外沿沙盘地质剖面垂直切壁宽度（默认 2 格） */
  borderWidth?: number
  /**
   * 沙盘分块隔墙步长（如 64 或 32）。设置后每个分块四壁均完整直落 baseY，
   * 确保在 Studio 中点选或「只显示」(Solo) 任意地形块时均为六面封闭的实心地质岩芯而非悬浮薄片。
   */
  bulkheadStride?: number
  /** 底部全图封底底座厚度（默认 3 格）；当实心下沿与封底间距不超过 4 格时自动合并为全实心列 */
  plinthHeight?: number
  /** 低于该地表标高的低洼平原/河谷强制 100% 全实心直贯 baseY（绝无任何内部空腔） */
  fullSolidBelowY?: number
  /**
   * 返回某列真实的“不透明实心顶面”标高（例如透明水体列返回水下河床标高 bed[i]，陆地列返回 level[i] - 1）。
   * 紧邻透明水体的河岸会自动向下砌筑完整的水下岸壁直至河床以下。
   */
  solidSurfaceAt?: (index: number, x: number, z: number) => number
}

/** 判断当前高度是否处于全图封底沙盘基座层（确保从世界正下方仰视时底面 100% 封闭厚实，绝无空腔透底）。 */
export function isDioramaFloor(y: number, baseY: number, plinthHeight = 3): boolean {
  return y >= baseY && y < baseY + plinthHeight
}

/** 为 Fill.columnSpans 生成该列有效高度区间，跳过地表上方天空与高山内部盲腔。 */
export function dioramaColumnSpans(
  bottomY: number,
  topY: number,
  baseY: number,
  plinthHeight = 3,
): readonly [number, number][] {
  if (bottomY <= baseY + plinthHeight) return [[baseY, topY]]
  return [
    [baseY, baseY + plinthHeight - 1],
    [bottomY, topY],
  ]
}

/**
 * 为大型网格高度场计算厚实沙盘地质包络（Solid Diorama Geological Envelope）：
 * 1. 外框 borderWidth 圈及可选分块隔墙 bulkheadStride 完整垂直落到 baseY，展现深邃饱满的沙盘地质剖面与独立六面封闭岩芯；
 * 2. 低洼河谷、平原与水体（<= fullSolidBelowY）100% 全实心直通 baseY，零内部空隙；
 * 3. 高山内部基于 8 邻域“真实不透明顶面”向下延伸厚实连续的 crustDepth 岩土层，配合全图封底基座彻底消除悬空薄壳。
 */
export function computeDeepBottom(
  level: Int16Array | Int32Array | Float32Array,
  width: number,
  depth: number,
  options: DeepBottomOptions,
): { bottom: Int16Array; slope: Uint8Array } {
  const {
    baseY,
    crustDepth = 12,
    borderWidth = 2,
    bulkheadStride = 0,
    plinthHeight = 0,
    fullSolidBelowY = -Infinity,
    solidSurfaceAt,
  } = options
  const area = width * depth
  const bottom = new Int16Array(area)
  const slope = new Uint8Array(area)
  const solidTop = new Int16Array(area)

  for (let k = 0; k < depth; k++) {
    for (let j = 0; j < width; j++) {
      const i = k * width + j
      solidTop[i] = solidSurfaceAt ? Math.round(solidSurfaceAt(i, j, k)) : Math.round(level[i]) - 1
    }
  }

  for (let k = 0; k < depth; k++) {
    for (let j = 0; j < width; j++) {
      const i = k * width + j
      const y = Math.round(level[i])
      const a = j > 0 ? Math.round(level[i - 1]) : y
      const b = j < width - 1 ? Math.round(level[i + 1]) : y
      const c = k > 0 ? Math.round(level[i - width]) : y
      const d = k < depth - 1 ? Math.round(level[i + width]) : y
      const low4 = Math.min(a, b, c, d)
      const high4 = Math.max(a, b, c, d)
      slope[i] = Math.min(255, Math.max(y - low4, high4 - y))

      const isBorder = j < borderWidth || k < borderWidth || j >= width - borderWidth || k >= depth - borderWidth
      const isBulkhead =
        bulkheadStride > 0 &&
        (j % bulkheadStride === 0 ||
          j % bulkheadStride === bulkheadStride - 1 ||
          k % bulkheadStride === 0 ||
          k % bulkheadStride === bulkheadStride - 1)

      if (isBorder || isBulkhead || y <= fullSolidBelowY) {
        bottom[i] = baseY
      } else {
        let lowSolid = solidTop[i]
        for (let dz = -1; dz <= 1; dz++) {
          for (let dx = -1; dx <= 1; dx++) {
            const ni = (k + dz) * width + (j + dx)
            if (solidTop[ni] < lowSolid) lowSolid = solidTop[ni]
          }
        }
        const candidate = Math.max(baseY, lowSolid - crustDepth)
        bottom[i] = plinthHeight > 0 && candidate <= baseY + plinthHeight + 3 ? baseY : candidate
      }
    }
  }
  return { bottom, slope }
}

/**
 * 双遍 3/4 权重 Chamfer 欧氏近似距离变换。
 * 输入 mask 中非零格为种子（距离 0），返回每格到最近种子的近似像素距离（除以 3 即格数）。
 */
export function chamferDistance(mask: Uint8Array, width: number, depth: number, maxDist = 255): Uint16Array {
  const INF = maxDist * 3
  const out = new Uint16Array(width * depth)
  for (let i = 0; i < out.length; i++) out[i] = mask[i] ? 0 : INF

  for (let z = 0; z < depth; z++) {
    const row = z * width
    for (let x = 0; x < width; x++) {
      const i = row + x
      let best = out[i]
      if (!best) continue
      if (x > 0) best = Math.min(best, out[i - 1] + 3)
      if (z > 0) {
        best = Math.min(best, out[i - width] + 3)
        if (x > 0) best = Math.min(best, out[i - width - 1] + 4)
        if (x + 1 < width) best = Math.min(best, out[i - width + 1] + 4)
      }
      out[i] = best
    }
  }

  for (let z = depth - 1; z >= 0; z--) {
    const row = z * width
    for (let x = width - 1; x >= 0; x--) {
      const i = row + x
      let best = out[i]
      if (!best) continue
      if (x + 1 < width) best = Math.min(best, out[i + 1] + 3)
      if (z + 1 < depth) {
        best = Math.min(best, out[i + width] + 3)
        if (x + 1 < width) best = Math.min(best, out[i + width + 1] + 4)
        if (x > 0) best = Math.min(best, out[i + width - 1] + 4)
      }
      out[i] = best
    }
  }
  return out
}

/**
 * 基于 D8 汇流累积量的快速水力侵蚀刻蚀器（提炼自 afterglow 山脊侵蚀算法）。
 */
export function erodeD8(
  heights: Float32Array,
  width: number,
  depth: number,
  { strength = 1.85, minElevation = 4, smoothMix = 0.25 }: { strength?: number; minElevation?: number; smoothMix?: number } = {},
): Float32Array {
  const area = width * depth
  const order = Array.from({ length: area }, (_, i) => i).sort((a, b) => heights[b] - heights[a])
  const flow = new Float32Array(area).fill(1)
  const dirs = [-1, 1, -width, width, -width - 1, -width + 1, width - 1, width + 1]
  const weights = [1, 1, 1, 1, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2]

  for (const idx of order) {
    const h = heights[idx]
    if (h <= minElevation) continue
    const x = idx % width,
      z = (idx / width) | 0
    if (x <= 0 || x >= width - 1 || z <= 0 || z >= depth - 1) continue
    let best = -1,
      bestSlope = 0
    for (let k = 0; k < 8; k++) {
      const n = idx + dirs[k]
      const drop = (h - heights[n]) * weights[k]
      if (drop > bestSlope) {
        bestSlope = drop
        best = n
      }
    }
    if (best >= 0) flow[best] += flow[idx]
  }

  const carved = new Float32Array(area)
  for (let i = 0; i < area; i++) {
    const h = heights[i]
    if (h <= minElevation) {
      carved[i] = h
      continue
    }
    const gully = Math.log(flow[i]) * strength * Math.min(1, (h - minElevation) / 18)
    carved[i] = Math.max(minElevation * 0.5, h - gully)
  }

  if (smoothMix <= 0) return carved
  const out = new Float32Array(area)
  for (let z = 0; z < depth; z++) {
    for (let x = 0; x < width; x++) {
      const i = z * width + x
      if (x === 0 || z === 0 || x === width - 1 || z === depth - 1) {
        out[i] = carved[i]
        continue
      }
      const avg = (carved[i - 1] + carved[i + 1] + carved[i - width] + carved[i + width]) * 0.25
      out[i] = carved[i] * (1 - smoothMix) + avg * smoothMix
    }
  }
  return out
}

export interface GeologicalCutPalette {
  /** 最底部沙盘底座收边材质（2 格高） */
  plinth: string
  /** 底座上方装饰金属或矿脉细线（1 格高，可选） */
  trim?: string
  /** 由深到浅的褶皱岩层材质序列（建议 3~7 阶） */
  bedrock: readonly string[]
  /** 表层以下底土或砾石层材质序列 */
  subsoil: readonly string[]
}

/**
 * 为大世界地层剖面与深谷陡壁采样具有自然倾斜褶皱、沉积条带与沙盘底座嵌线的材质。
 */
export function sampleGeologicalStrata(
  x: number,
  y: number,
  z: number,
  surfaceY: number,
  baseY: number,
  materials: GeologicalCutPalette,
  seed = 101,
): string {
  if (y <= baseY + 1) return materials.plinth
  if (materials.trim && y === baseY + 2 && surfaceY > baseY + 4) return materials.trim

  const depth = surfaceY - y
  const warp = fbm2(x, z, { scale: 38, octaves: 3, seed }) * 5 - 2.5
  if (depth <= 3 + Math.round(noise2(x, z, 14, seed + 7) * 2)) {
    const idx = Math.min(
      materials.subsoil.length - 1,
      Math.max(0, Math.floor(noise2(x + y, z - y, 9, seed + 23) * materials.subsoil.length)),
    )
    return materials.subsoil[idx]
  }
  const wave = Math.sin(y * 0.42 + x * 0.045 - z * 0.038 + warp * 0.9) * 0.5 + 0.5
  const heightBias = Math.min(1, Math.max(0, (y - baseY) / Math.max(12, surfaceY - baseY)))
  const t = Math.min(0.999, Math.max(0, wave * 0.62 + heightBias * 0.38))
  return materials.bedrock[Math.floor(t * materials.bedrock.length)]
}
