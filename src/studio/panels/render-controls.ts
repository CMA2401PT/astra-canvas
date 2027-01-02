import { FILTER_PRESETS, readFilter, type ColorFilter } from "neomega-r2-color"
import { mountFilterEditor } from "neomega-r2-color/editor"
import type { PreviewTier } from "neomega-r2-core"
import { map3 } from "../../geometry/math.ts"
import type { Camera, Project } from "../../scene/types.ts"
import { byId, downloadUrl } from "../dom.ts"
import { round } from "../viewport/camera.ts"
import {
  applyLightingPreset,
  compassLabel,
  formatTimeOfDay,
  resetToBasicSettings,
  type BackdropMode,
  type FlySpeedSetting,
  type R2RenderSettings,
  type RenderPresetId,
} from "../viewport/r2-lighting.ts"
import type { R2RenderStatus, R2Viewport } from "../viewport/r2-stage.ts"

const PRESETS_KEY = "astra.renderPresets.v1"
const TIER_LABELS: Record<string, string> = {
  voxel: "体素",
  basic: "基础",
  shading: "光影",
  accumulation: "累积",
}

interface StoredPreset {
  name: string
  settings: Partial<R2RenderSettings>
}

export interface RenderControlsHost {
  viewport: R2Viewport
  getMode(): "model" | "voxel" | "java"
  getEnvironment(): Project["scene"]["environment"] | undefined
  getTitle(): string
  getActiveCamera(): Camera | undefined
  getViewportSize(): { width: number; height: number }
  onCameraChange(next: Camera, commit: boolean): void
  onSpeedChange(speed: FlySpeedSetting): void
  onSaveFilter?(filter: ColorFilter): void
  onSettingsChanged(): void
}

function cameraAngles(c: Camera) {
  const dx = c.target[0] - c.eye[0]
  const dy = c.target[1] - c.eye[1]
  const dz = c.target[2] - c.eye[2]
  const dist = Math.hypot(dx, dy, dz) || 1
  const yaw = ((Math.atan2(dx / dist, -dz / dist) * 180) / Math.PI + 360) % 360
  const pitch = (Math.asin(Math.max(-1, Math.min(1, dy / dist))) * 180) / Math.PI
  return { yaw, pitch, dist }
}

function orbitCamera(c: Camera, yawDeg: number, pitchDeg: number): Camera {
  const dist = Math.max(0.5, Math.hypot(...map3((i) => c.eye[i] - c.target[i])))
  const yaw = (yawDeg * Math.PI) / 180
  const pitch = (Math.max(-89, Math.min(89, pitchDeg)) * Math.PI) / 180
  const fx = Math.sin(yaw) * Math.cos(pitch)
  const fy = Math.sin(pitch)
  const fz = -Math.cos(yaw) * Math.cos(pitch)
  return {
    ...c,
    eye: [
      round(c.target[0] - fx * dist),
      round(c.target[1] - fy * dist),
      round(c.target[2] - fz * dist),
    ],
  }
}

function loadPresets(): StoredPreset[] {
  try {
    const raw = localStorage.getItem(PRESETS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((p) => p && typeof p.name === "string" && p.settings) : []
  } catch {
    return []
  }
}

function savePresets(list: StoredPreset[]) {
  try {
    localStorage.setItem(PRESETS_KEY, JSON.stringify(list))
  } catch {
    // Ignore storage quota errors in restricted contexts.
  }
}

function photoButtonTitle(status: R2RenderStatus): string {
  if (status.photoKind === "photo" && !status.photoWaiting) return "点击保存累积照片（Esc 取消）"
  if (status.photoWaiting) return "正在准备累积引擎 · 点击取消"
  return "累积多采样拍照（再点保存，Esc 取消）"
}

export function bindRenderControls(host: RenderControlsHost) {
  const bar = byId("render-bar")
  const sheet = byId("render-settings")
  const photoBtn = byId<HTMLButtonElement>("render-photo")
  const exportBtn = byId<HTMLButtonElement>("render-export")
  const resetBtn = byId<HTMLButtonElement>("render-reset")
  const openBtn = byId<HTMLButtonElement>("render-open-settings")
  const closeBtn = byId<HTMLButtonElement>("render-close-settings")
  const tiersWrap = bar.querySelector<HTMLElement>(".render-tiers")!
  const tierButtons = [...bar.querySelectorAll<HTMLButtonElement>(".render-tier")]
  const orthoBtn = byId<HTMLButtonElement>("render-ortho")
  const accumBtn = byId<HTMLButtonElement>("render-accumulate")
  const timeFlowBtn = byId<HTMLButtonElement>("render-time-flow")
  const timeInput = byId<HTMLInputElement>("render-time")
  const timeOut = byId<HTMLOutputElement>("render-time-value")
  const statusEl = byId("render-status")
  const modeHint = byId("render-mode-hint")

  const tabs = [...sheet.querySelectorAll<HTMLButtonElement>(".render-tab")]
  const panels: Record<string, HTMLElement> = {
    camera: byId("render-panel-camera"),
    light: byId("render-panel-light"),
    atmosphere: byId("render-panel-atmosphere"),
    quality: byId("render-panel-quality"),
    filter: byId("render-panel-filter"),
    output: byId("render-panel-output"),
  }

  const editor = mountFilterEditor(byId("render-filter-editor"), {
    value: host.viewport.settings.filter,
    onChange: filter => {
      host.viewport.setFilter(filter)
      host.viewport.refreshFilter()
    },
    onCompare: pressed => host.viewport.compareFilter(pressed),
  })
  const saveFilter = byId("render-filter-save")
  saveFilter.hidden = !host.onSaveFilter
  saveFilter.onclick = () => host.onSaveFilter?.(editor.value)
  host.viewport.onPreviewFrame = (device, frame) => {
    if (!panels.filter.hidden) editor.updatePreviews(device, frame)
  }

  let flowRaf = 0
  let flowLast = 0
  let presets = loadPresets()

  function update(patch: Partial<R2RenderSettings>, markCustom = false) {
    const prev = host.viewport.settings
    const next: R2RenderSettings = {
      ...prev,
      ...patch,
      ...(markCustom ? { preset: "custom" as const } : {}),
    }
    if (patch.filter !== undefined) next.filter = readFilter(patch.filter)
    host.viewport.setSettings(next)
    if ("speed" in patch) host.onSpeedChange(next.speed)
    syncUI()
    host.onSettingsChanged()
  }

  function syncTimeFlow() {
    const shouldRun = host.getMode() !== "model"
    if (shouldRun && !flowRaf) {
      flowLast = performance.now()
      const step = (now: number) => {
        flowRaf = 0
        if (host.getMode() === "model") return
        const dt = Math.min(0.1, Math.max(0, (now - flowLast) / 1000))
        flowLast = now
        if (!document.hidden && host.viewport.advancePreview(now, dt)) {
          if (host.viewport.settings.timeFlow) {
            timeInput.value = String(host.viewport.settings.time)
            timeOut.textContent = formatTimeOfDay(host.viewport.settings.time)
          }
          host.onSettingsChanged()
        }
        flowRaf = requestAnimationFrame(step)
      }
      flowRaf = requestAnimationFrame(step)
    } else if (!shouldRun && flowRaf) {
      cancelAnimationFrame(flowRaf)
      flowRaf = 0
    }
  }

  function syncCameraUI() {
    const cam = host.getActiveCamera()
    if (!cam) return
    const isOrtho = cam.ortho !== undefined
    orthoBtn.setAttribute("aria-pressed", String(isOrtho))
    orthoBtn.title = isOrtho ? "当前正交投影 · 点击切换为透视" : "当前透视投影 · 点击切换为正交"
    byId<HTMLButtonElement>("render-proj-persp").setAttribute("aria-pressed", String(!isOrtho))
    byId<HTMLButtonElement>("render-proj-ortho").setAttribute("aria-pressed", String(isOrtho))
    byId("render-fov-row").hidden = isOrtho
    byId("render-ortho-row").hidden = !isOrtho
    const fovEl = byId<HTMLInputElement>("render-fov")
    fovEl.value = String(Math.round(cam.fov))
    byId("render-fov-value").textContent = Math.round(cam.fov) + "°"
    if (isOrtho) {
      const span = Math.round(cam.ortho!)
      const orthoEl = byId<HTMLInputElement>("render-ortho-span")
      orthoEl.max = String(Math.max(3200, Math.ceil(span * 1.5)))
      orthoEl.value = String(span)
      byId("render-ortho-value").textContent = String(span)
    }
    const { yaw, pitch } = cameraAngles(cam)
    byId<HTMLInputElement>("render-yaw").value = String(Math.round(yaw))
    byId("render-yaw-value").textContent = compassLabel(yaw)
    byId<HTMLInputElement>("render-pitch").value = String(Math.round(pitch))
    byId("render-pitch-value").textContent = Math.round(pitch) + "°"
  }

  function syncStatus(status: R2RenderStatus) {
    for (const btn of tierButtons) {
      const t = btn.dataset.tier as PreviewTier
      btn.setAttribute("aria-busy", String(status.compilingTiers.includes(t)))
    }
    const photoActive = status.photoKind === "photo"
    const exportActive = status.photoKind === "export"
    photoBtn.setAttribute("aria-pressed", String(photoActive))
    photoBtn.disabled = exportActive
    photoBtn.title = photoButtonTitle(status)
    exportBtn.setAttribute("aria-pressed", String(exportActive))
    exportBtn.disabled = photoActive

    const [sw, sh] = status.sampleSize
    byId("render-sample-size").textContent = sw && sh ? `${sw} × ${sh}` : "—"

    let text = ""
    if (status.error) {
      text = "渲染提示：" + status.error.slice(0, 40)
    } else if (status.photoKind === "export") {
      text = `导出中 · ${status.photoSamples}/${status.photoTotal}`
    } else if (status.photoWaiting) {
      text = "正在编译累积渲染…"
    } else if (status.photoKind === "photo") {
      text = status.photoSamples === 0 ? "正在绘制首个样本…" : `拍照 · ${status.photoSamples} 样本 · 再点保存`
    } else if (status.compilingTiers.length > 0) {
      const label = TIER_LABELS[status.compilingTiers[0]] ?? status.compilingTiers[0]
      text = `正在编译${label}档…`
    } else if (host.viewport.settings.stillAccumulation && status.accumulatedSamples > 0) {
      const cap = host.viewport.settings.maxSamples
      text = cap > 0 ? `静止 · ${status.accumulatedSamples}/${cap} 样本` : `静止 · ${status.accumulatedSamples} 样本`
    }
    statusEl.textContent = text
    statusEl.hidden = !text
  }

  function renderPresetList() {
    const listEl = byId("render-preset-list")
    listEl.innerHTML = ""
    if (presets.length === 0) {
      const empty = document.createElement("p")
      empty.className = "render-note"
      empty.textContent = "尚未保存本机参数组。"
      listEl.append(empty)
      return
    }
    presets.forEach((p, idx) => {
      const row = document.createElement("div")
      row.className = "render-preset-item"
      const apply = document.createElement("button")
      apply.textContent = p.name
      apply.title = "应用参数组：" + p.name
      apply.onclick = () => update({ ...p.settings, filter: p.settings.filter }, false)
      const del = document.createElement("button")
      del.textContent = "×"
      del.title = "删除参数组"
      del.setAttribute("aria-label", "删除 " + p.name)
      del.onclick = () => {
        presets = presets.filter((_, i) => i !== idx)
        savePresets(presets)
        renderPresetList()
      }
      row.append(apply, del)
      listEl.append(row)
    })
  }

  function syncUI() {
    syncTimeFlow()
    const s = host.viewport.settings
    if ((s.filter ?? FILTER_PRESETS[0]) !== editor.value) editor.setValue(s.filter)
    const isModel = host.getMode() === "model"
    bar.classList.toggle("model-mode", isModel)
    modeHint.hidden = !isModel

    tiersWrap.dataset.active = s.tier
    for (const btn of tierButtons) {
      btn.setAttribute("aria-checked", String(btn.dataset.tier === s.tier))
    }
    const isResetBasic = s.tier === "basic" && s.preset === "scene" && !s.stillAccumulation && !s.timeFlow
    resetBtn.setAttribute("aria-pressed", String(isResetBasic))
    accumBtn.setAttribute("aria-pressed", String(s.stillAccumulation))
    timeFlowBtn.setAttribute("aria-pressed", String(s.timeFlow))
    timeInput.value = String(s.time)
    timeOut.textContent = s.manualSun ? "固定" : formatTimeOfDay(s.time)

    byId<HTMLSelectElement>("render-speed").value = String(s.speed)
    byId<HTMLInputElement>("render-exposure").value = String(s.exposureEV)
    byId("render-exposure-value").textContent = (s.exposureEV >= 0 ? "+" : "") + s.exposureEV.toFixed(2) + " EV"
    byId<HTMLInputElement>("render-auto-exposure").checked = s.autoExposure

    byId<HTMLSelectElement>("render-preset").value = s.preset
    byId<HTMLInputElement>("render-manual-sun").checked = s.manualSun
    byId("render-sun-angles").hidden = !s.manualSun
    byId<HTMLInputElement>("render-azimuth").value = String(Math.round(s.azimuth))
    byId("render-azimuth-value").textContent = compassLabel(s.azimuth)
    byId<HTMLInputElement>("render-elevation").value = String(Math.round(s.elevation))
    byId("render-elevation-value").textContent = Math.round(s.elevation) + "°"
    byId<HTMLInputElement>("render-direct-color").value = s.directColor
    byId<HTMLInputElement>("render-auto-sun-color").checked = s.autoSunColor
    byId<HTMLInputElement>("render-direct-strength").value = String(s.directStrength)
    byId("render-direct-strength-value").textContent = s.directStrength.toFixed(2) + "×"
    byId<HTMLInputElement>("render-sky-color").value = s.skyColor
    byId<HTMLInputElement>("render-sky-strength").value = String(s.skyStrength)
    byId("render-sky-strength-value").textContent = s.skyStrength.toFixed(2) + "×"
    byId<HTMLSelectElement>("render-backdrop-mode").value = s.backdropMode
    byId("render-backdrop-color-row").hidden = s.backdropMode !== "custom"
    byId<HTMLInputElement>("render-backdrop-color").value = s.backdropColor

    byId<HTMLInputElement>("render-fog-enabled").checked = s.fogEnabled
    byId("render-fog-scale-row").hidden = !s.fogEnabled
    byId<HTMLInputElement>("render-fog-scale").value = String(s.fogScale)
    byId("render-fog-scale-value").textContent = s.fogScale.toFixed(1) + "×"
    byId<HTMLInputElement>("render-solar-haze").checked = s.solarHaze
    byId<HTMLInputElement>("render-cloud-shadows").checked = s.cloudShadows
    byId<HTMLInputElement>("render-air-opacity").value = String(Math.round(s.airOpacity))
    byId("render-air-opacity-value").textContent = Math.round(s.airOpacity) + "%"

    byId<HTMLSelectElement>("render-resolution").value = String(s.resolution)
    byId<HTMLSelectElement>("render-max-samples").value = String(s.maxSamples)

    byId<HTMLSelectElement>("render-export-scale").value = String(s.exportScale)
    byId<HTMLSelectElement>("render-export-ss").value = String(s.exportSupersample)
    byId<HTMLSelectElement>("render-photo-scale").value = String(s.photoScale)

    syncCameraUI()
    syncStatus(host.viewport.status)
  }

  function setSheetOpen(open: boolean) {
    if (open) {
      if (!sheet.matches(":popover-open")) sheet.showPopover()
      syncUI()
      if (!panels.filter.hidden) host.viewport.refreshFilter()
    } else if (sheet.matches(":popover-open")) {
      sheet.hidePopover()
    }
    openBtn.setAttribute("aria-expanded", String(open))
  }

  function toggleProjection(ortho: boolean) {
    const cam = host.getActiveCamera()
    if (!cam) return
    const isOrtho = cam.ortho !== undefined
    if (ortho === isOrtho) return
    const next: Camera = { ...cam }
    if (ortho) {
      const dist = Math.hypot(...map3((i) => cam.eye[i] - cam.target[i])) || 10
      next.ortho = round(2 * dist * Math.tan((cam.fov * Math.PI) / 360))
    } else {
      delete next.ortho
    }
    host.onCameraChange(next, true)
    syncCameraUI()
  }

  // Bind tier selector
  for (const btn of tierButtons) {
    btn.onclick = () => {
      const tier = btn.dataset.tier as PreviewTier
      update({ tier })
    }
  }

  // Quick toolbar buttons
  orthoBtn.onclick = () => {
    const cam = host.getActiveCamera()
    if (cam) toggleProjection(cam.ortho === undefined)
  }
  accumBtn.onclick = () => update({ stillAccumulation: !host.viewport.settings.stillAccumulation })
  photoBtn.onclick = () => {
    if (host.getMode() === "model") return
    const cam = host.getActiveCamera()
    if (!cam) return
    const { width, height } = host.getViewportSize()
    void host.viewport.togglePhotoCapture(cam, width, height, host.getTitle())
  }
  exportBtn.onclick = () => {
    const cam = host.getActiveCamera()
    if (!cam) return
    if (host.getMode() === "model") {
      document.querySelector<HTMLButtonElement>('[data-action="export"]')?.click()
      return
    }
    const { width, height } = host.getViewportSize()
    void host.viewport.startExportCapture(cam, width, height, host.getTitle())
  }
  resetBtn.onclick = () => {
    if (host.getMode() === "model") return
    host.viewport.cancelPhotoCapture()
    const next = resetToBasicSettings(host.viewport.settings, host.getEnvironment())
    update(next, false)
  }
  openBtn.onclick = () => setSheetOpen(!sheet.matches(":popover-open"))
  closeBtn.onclick = () => setSheetOpen(false)
  sheet.addEventListener("toggle", () => {
    openBtn.setAttribute("aria-expanded", String(sheet.matches(":popover-open")))
  })

  // Tabs
  for (const tab of tabs) {
    tab.onclick = () => {
      const id = tab.dataset.renderTab!
      for (const t of tabs) t.setAttribute("aria-selected", String(t === tab))
      for (const [k, panel] of Object.entries(panels)) panel.hidden = k !== id
      if (id === "camera") syncCameraUI()
      if (id === "filter") host.viewport.refreshFilter()
    }
  }

  // Time strip
  timeFlowBtn.onclick = () => {
    const next = !host.viewport.settings.timeFlow
    update({ timeFlow: next, ...(next ? { manualSun: false } : {}) })
  }
  timeInput.oninput = () => {
    update({ manualSun: false, timeFlow: false, time: timeInput.valueAsNumber })
  }

  // Camera tab
  byId("render-proj-persp").onclick = () => toggleProjection(false)
  byId("render-proj-ortho").onclick = () => toggleProjection(true)
  byId<HTMLInputElement>("render-fov").oninput = (e) => {
    const cam = host.getActiveCamera()
    if (!cam) return
    const fov = (e.target as HTMLInputElement).valueAsNumber
    byId("render-fov-value").textContent = Math.round(fov) + "°"
    host.onCameraChange({ ...cam, fov }, false)
  }
  byId<HTMLInputElement>("render-fov").onchange = (e) => {
    const cam = host.getActiveCamera()
    if (cam) host.onCameraChange({ ...cam, fov: (e.target as HTMLInputElement).valueAsNumber }, true)
  }
  byId<HTMLInputElement>("render-ortho-span").oninput = (e) => {
    const cam = host.getActiveCamera()
    if (!cam) return
    const ortho = Math.max(1, (e.target as HTMLInputElement).valueAsNumber)
    byId("render-ortho-value").textContent = String(Math.round(ortho))
    host.onCameraChange({ ...cam, ortho }, false)
  }
  byId<HTMLInputElement>("render-ortho-span").onchange = (e) => {
    const cam = host.getActiveCamera()
    if (cam) host.onCameraChange({ ...cam, ortho: Math.max(1, (e.target as HTMLInputElement).valueAsNumber) }, true)
  }
  for (const axis of ["yaw", "pitch"] as const) {
    const el = byId<HTMLInputElement>("render-" + axis)
    const applyAngle = (commit: boolean) => {
      const cam = host.getActiveCamera()
      if (!cam) return
      const yaw = byId<HTMLInputElement>("render-yaw").valueAsNumber
      const pitch = byId<HTMLInputElement>("render-pitch").valueAsNumber
      byId("render-yaw-value").textContent = compassLabel(yaw)
      byId("render-pitch-value").textContent = Math.round(pitch) + "°"
      host.onCameraChange(orbitCamera(cam, yaw, pitch), commit)
    }
    el.oninput = () => applyAngle(false)
    el.onchange = () => applyAngle(true)
  }
  byId<HTMLSelectElement>("render-speed").onchange = (e) => {
    const val = (e.target as HTMLSelectElement).value
    const speed: FlySpeedSetting = val === "auto" ? "auto" : (Number(val) as FlySpeedSetting)
    update({ speed })
  }
  byId<HTMLInputElement>("render-exposure").oninput = (e) =>
    update({ exposureEV: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLInputElement>("render-auto-exposure").onchange = (e) =>
    update({ autoExposure: (e.target as HTMLInputElement).checked }, true)

  // Light tab
  byId<HTMLSelectElement>("render-preset").onchange = (e) => {
    const val = (e.target as HTMLSelectElement).value as RenderPresetId
    if (val === "custom") return
    const next = applyLightingPreset(host.viewport.settings, val, host.getEnvironment())
    update(next, false)
  }
  byId<HTMLInputElement>("render-manual-sun").onchange = (e) => {
    const manualSun = (e.target as HTMLInputElement).checked
    update({ manualSun, ...(manualSun ? { timeFlow: false } : {}) }, true)
  }
  byId<HTMLInputElement>("render-azimuth").oninput = (e) =>
    update({ azimuth: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLInputElement>("render-elevation").oninput = (e) =>
    update({ elevation: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLInputElement>("render-direct-color").oninput = (e) =>
    update({ directColor: (e.target as HTMLInputElement).value }, true)
  byId<HTMLInputElement>("render-auto-sun-color").onchange = (e) =>
    update({ autoSunColor: (e.target as HTMLInputElement).checked }, true)
  byId<HTMLInputElement>("render-direct-strength").oninput = (e) =>
    update({ directStrength: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLInputElement>("render-sky-color").oninput = (e) =>
    update({ skyColor: (e.target as HTMLInputElement).value }, true)
  byId<HTMLInputElement>("render-sky-strength").oninput = (e) =>
    update({ skyStrength: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLSelectElement>("render-backdrop-mode").onchange = (e) =>
    update({ backdropMode: (e.target as HTMLSelectElement).value as BackdropMode }, true)
  byId<HTMLInputElement>("render-backdrop-color").oninput = (e) =>
    update({ backdropColor: (e.target as HTMLInputElement).value }, true)
  byId("render-reset-light").onclick = () => {
    const next = applyLightingPreset(host.viewport.settings, "scene", host.getEnvironment())
    update(next, false)
  }

  // Atmosphere tab
  byId<HTMLInputElement>("render-fog-enabled").onchange = (e) =>
    update({ fogEnabled: (e.target as HTMLInputElement).checked }, true)
  byId<HTMLInputElement>("render-fog-scale").oninput = (e) =>
    update({ fogScale: (e.target as HTMLInputElement).valueAsNumber }, true)
  byId<HTMLInputElement>("render-solar-haze").onchange = (e) =>
    update({ solarHaze: (e.target as HTMLInputElement).checked }, true)
  byId<HTMLInputElement>("render-cloud-shadows").onchange = (e) =>
    update({ cloudShadows: (e.target as HTMLInputElement).checked }, true)
  byId<HTMLInputElement>("render-air-opacity").oninput = (e) =>
    update({ airOpacity: (e.target as HTMLInputElement).valueAsNumber }, true)

  // Quality tab
  byId<HTMLSelectElement>("render-resolution").onchange = (e) =>
    update({ resolution: Number((e.target as HTMLSelectElement).value) })
  byId<HTMLSelectElement>("render-max-samples").onchange = (e) =>
    update({ maxSamples: Number((e.target as HTMLSelectElement).value) })

  // Output tab
  byId<HTMLSelectElement>("render-export-scale").onchange = (e) =>
    update({ exportScale: Number((e.target as HTMLSelectElement).value) as 1 | 2 | 3 | 4 })
  byId<HTMLSelectElement>("render-export-ss").onchange = (e) =>
    update({ exportSupersample: Number((e.target as HTMLSelectElement).value) as 1 | 2 | 4 })
  byId<HTMLSelectElement>("render-photo-scale").onchange = (e) =>
    update({ photoScale: Number((e.target as HTMLSelectElement).value) as 1 | 2 })

  byId("render-preset-save").onclick = () => {
    const input = byId<HTMLInputElement>("render-preset-name")
    const name = input.value.trim() || `预设 ${presets.length + 1}`
    presets = [...presets.filter((p) => p.name !== name), { name, settings: { ...host.viewport.settings } }]
    savePresets(presets)
    input.value = ""
    renderPresetList()
  }
  byId("render-config-export").onclick = () => {
    const blob = new Blob([JSON.stringify(host.viewport.settings, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    downloadUrl(url, `${host.getTitle() || "astra"}-render.json`)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const fileInput = byId<HTMLInputElement>("render-config-file")
  byId("render-config-import").onclick = () => fileInput.click()
  fileInput.onchange = async () => {
    const file = fileInput.files?.[0]
    fileInput.value = ""
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw Error("配置文件应为 JSON 对象")
      }
      const next = parsed as Partial<R2RenderSettings>
      update({ ...next, filter: next.filter }, false)
    } catch (err) {
      statusEl.textContent = "配置导入失败：" + (err instanceof Error ? err.message : String(err))
      statusEl.hidden = false
    }
  }

  host.viewport.onStatusChange = syncStatus
  host.viewport.onPhotoDownload = (blob, name) => {
    const url = URL.createObjectURL(blob)
    downloadUrl(url, name)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  renderPresetList()
  syncUI()

  return {
    sync: syncUI,
    syncCamera: syncCameraUI,
    closeSheet: () => setSheetOpen(false),
    dispose: () => {
      if (flowRaf) cancelAnimationFrame(flowRaf)
      flowRaf = 0
      host.viewport.onPreviewFrame = undefined
      editor.dispose()
    },
  }
}
