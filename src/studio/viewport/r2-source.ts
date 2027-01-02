/// <reference types="@webgpu/types" />
import {
  encodeRegion,
  regionKey,
  type DataSource,
  type SectionBlocks,
  type TextureSet,
  type WantChange,
  type WorldSink,
} from "neomega-r2-core"
import type { Project } from "../../scene/types.ts"
import { SECTION_VOL, type SectionTile } from "../../voxel/section.ts"
import type * as T from "three"

/**
 * 面向 WebGPU 视口的窄场景源契约。
 * 抽象色板体素源（`createVoxelSceneSource`）与 Java 方块绑定源（`createJavaSceneSource`）
 * 各自实现本接口，视口层不再感知材质模式分支。
 */
export interface R2SceneSource {
  readonly id: number
  readonly environment?: Project["scene"]["environment"]
  readonly bounds: T.Box3
  readonly tiles: ReadonlyMap<string, SectionTile>
  readonly textureKey: string
  readonly textureSet: TextureSet
  /** 将单个 16³ 分块按 XZY 格序编码为 u32 方块状态哈希写入 `out`（长度 4096）；全空返回 `false`。 */
  encodeTile(tile: SectionTile, out: Uint32Array): boolean
  /** 查询分块内世界坐标 `(wx, wy, wz)` 处对应的材质名或已绑定 Java 方块 ID；留空返回 `undefined`。 */
  materialAt(tile: SectionTile, wx: number, wy: number, wz: number, rawMaterial: number): string | undefined
}

export function memoryResourceReader(set: TextureSet) {
  const json: Record<string, string> = {
    "textures-info.json": JSON.stringify(set.info),
    "catalog.json": JSON.stringify(set.catalog),
  }
  return async (name: string): Promise<Response> => {
    if (name === "states.bin") {
      const states = set.states ?? new Uint32Array(0)
      return new Response(states.slice().buffer)
    }
    const buf = set.files.get(name)
    if (buf) return new Response(buf.slice(0))
    if (Object.hasOwn(json, name)) {
      return new Response(json[name], { headers: { "content-type": "application/json" } })
    }
    return new Response(null, { status: 404 })
  }
}

/** 面向 r2-core WorldSession 的内存区域数据源：按 8×8 区块按需将 `R2SceneSource` 编码为区域字节流。 */
export class AstraDataSource implements DataSource {
  private sink: WorldSink | null = null
  private wanted = new Set<string>()
  private regions = new Map<string, SectionTile[]>()
  private state: R2SceneSource | null = null
  private scratch = new Uint32Array(SECTION_VOL)

  open(sink: WorldSink) {
    this.sink = sink
  }

  want(change: WantChange) {
    for (const { x, z } of change.regions.remove) this.wanted.delete(regionKey(x, z))
    for (const { x, z } of change.regions.add) {
      const key = regionKey(x, z)
      this.wanted.add(key)
      this.submitRegion(x, z)
    }
  }

  close() {
    this.sink = null
    this.wanted.clear()
  }

  /** 替换或增量更新场景数据并通知会话重载受影响的区域。 */
  setScene(state: R2SceneSource, dirtyRegions: Set<string> | "all") {
    const prevRegions = new Set(this.regions.keys())
    this.state = state
    this.regions.clear()
    for (const tile of state.tiles.values()) {
      const rk = regionKey(tile.sx >> 3, tile.sz >> 3)
      let list = this.regions.get(rk)
      if (!list) {
        list = []
        this.regions.set(rk, list)
      }
      list.push(tile)
    }
    if (!this.sink) return
    const toSubmit = new Set<string>()
    if (dirtyRegions === "all") {
      for (const rk of prevRegions) toSubmit.add(rk)
      for (const rk of this.regions.keys()) toSubmit.add(rk)
    } else {
      for (const rk of dirtyRegions) toSubmit.add(rk)
    }
    for (const rk of toSubmit) {
      if (!this.wanted.has(rk)) continue
      const [rx, rz] = rk.split("/").map(Number)
      this.submitRegion(rx, rz)
    }
  }

  private submitRegion(rx: number, rz: number) {
    if (!this.sink) return
    this.sink.region(rx, rz, this.encode(rx, rz))
  }

  private encode(rx: number, rz: number): ArrayBuffer | null {
    const state = this.state
    if (!state) return null
    const tiles = this.regions.get(regionKey(rx, rz))
    if (!tiles || tiles.length === 0) return null
    const sections: SectionBlocks[] = []
    for (const tile of tiles) {
      if (!state.encodeTile(tile, this.scratch)) continue
      sections.push({ position: [tile.sx, tile.sy, tile.sz], blocks: this.scratch.slice() })
    }
    if (sections.length === 0) return null
    const data = encodeRegion(sections)
    return new Uint32Array(data)[1] ? data : null
  }
}
