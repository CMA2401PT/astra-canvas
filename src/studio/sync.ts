import type { Layer } from "../scene/document.ts"
import { errorMessage } from "./dom.ts"

export interface Snapshot {
  revision: string
  code: string
  layer: Layer
  solo?: string
  cameraIds?: string[]
}

export interface SyncHooks {
  onStatus(): void
  onError(message: string, backupLayer?: Layer): void
}

/** 管理快照读取、串行保存队列与乐观锁冲突暂停。 */
export class SyncClient {
  revision = ""
  code = ""
  dirty = false
  writing = false
  paused = false
  latestSave = Promise.resolve()

  private base?: Snapshot
  private readonly hooks: SyncHooks

  constructor(hooks: SyncHooks) {
    this.hooks = hooks
  }

  accept(snapshot: Snapshot): void {
    this.revision = snapshot.revision
    this.code = snapshot.code
    this.base = snapshot
  }

  async fetchSnapshot(): Promise<Snapshot> {
    const base = this.base
    const response = await fetch(
      "snapshot",
      base ? { headers: { "If-None-Match": '"' + base.revision + '"' } } : {},
    )
    if (response.status === 304 && base) return base
    const value = await response.json()
    if (!response.ok) throw Error(value.error ?? "读取作品失败")
    return value
  }

  markDirty(getLayer: () => Layer): void {
    this.dirty = true
    if (!this.writing) this.latestSave = this.flush(getLayer)
  }

  private cameraOnly(layer: Layer) {
    return (
      !!this.base &&
      JSON.stringify({ ...this.base.layer, cameras: undefined }) ===
        JSON.stringify({ ...layer, cameras: undefined })
    )
  }

  private async save(layer: Layer, revision: string) {
    return fetch("save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision, layer }),
    })
  }

  async flush(getLayer: () => Layer): Promise<void> {
    if (this.writing || this.paused || !this.dirty) return
    this.writing = true
    this.hooks.onStatus()
    try {
      while (this.dirty) {
        this.dirty = false
        const layer = getLayer()
        if (this.base && this.base.code !== this.code && !this.cameraOnly(layer))
          throw Error("修改时建筑源码已变化")
        let response = await this.save(layer, this.revision)
        if (response.status === 409 && this.base && layer.cameras && this.cameraOnly(layer)) {
          // A source edit may land during a camera gesture. Retry once, and
          // only against an untouched layer with the same camera layout.
          const fresh = await this.fetchSnapshot()
          if (
            fresh.code !== this.base.code &&
            JSON.stringify(fresh.layer) === JSON.stringify(this.base.layer) &&
            JSON.stringify(fresh.cameraIds) === JSON.stringify(layer.cameras.map((c) => c.id))
          )
            response = await this.save(layer, fresh.revision)
        }
        const value = await response.json()
        if (!response.ok) throw Error(value.error ?? "读取作品失败")
        // Keep code tied to the visible module until refresh has imported it.
        this.base = value
        this.revision = value.revision
      }
    } catch (e) {
      this.paused = true
      this.dirty = true
      this.hooks.onError(errorMessage(e) + "。请先下载本地修改，再重新载入。", getLayer())
    } finally {
      this.writing = false
      this.hooks.onStatus()
    }
  }
}
