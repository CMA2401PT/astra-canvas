import type { Layer } from "../scene/document.ts"
import { errorMessage } from "./dom.ts"

export interface Snapshot {
  revision: string
  code: string
  layer: Layer
  solo?: string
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

  private readonly hooks: SyncHooks

  constructor(hooks: SyncHooks) {
    this.hooks = hooks
  }

  async fetchSnapshot(): Promise<Snapshot> {
    const response = await fetch("snapshot")
    const value = await response.json()
    if (!response.ok) throw Error(value.error ?? "读取作品失败")
    return value
  }

  markDirty(getLayer: () => Layer): void {
    this.dirty = true
    if (!this.writing) this.latestSave = this.flush(getLayer)
  }

  async flush(getLayer: () => Layer): Promise<void> {
    if (this.writing || this.paused || !this.dirty) return
    this.writing = true
    this.hooks.onStatus()
    try {
      while (this.dirty) {
        this.dirty = false
        const response = await fetch("save", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ revision: this.revision, layer: getLayer() }),
        })
        const value = await response.json()
        if (!response.ok) throw Error(value.error ?? "读取作品失败")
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
