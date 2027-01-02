import type { ColorFilter } from "neomega-r2-color"
import * as T from "three"
import type { LightingOptions, PreviewTier } from "neomega-r2-core"
import type { Project } from "../../scene/types.ts"

export type RenderPresetId = "scene" | "coast" | "studio" | "ink" | "sunset" | "dawn" | "custom"
export type BackdropMode = "scene" | "sky" | "ink" | "paper" | "custom"
export type FlySpeedSetting = "auto" | 16 | 32 | 64 | 128 | 256

export interface R2RenderSettings {
  filter?: ColorFilter
  tier: PreviewTier
  stillAccumulation: boolean
  maxSamples: number
  resolution: number
  speed: FlySpeedSetting
  preset: RenderPresetId
  time: number
  timeFlow: boolean
  manualSun: boolean
  azimuth: number
  elevation: number
  directColor: string
  autoSunColor: boolean
  directStrength: number
  skyColor: string
  skyStrength: number
  exposureEV: number
  autoExposure: boolean
  backdropMode: BackdropMode
  backdropColor: string
  fogEnabled: boolean
  fogScale: number
  solarHaze: boolean
  cloudShadows: boolean
  airOpacity: number
  exportScale: 1 | 2 | 3 | 4
  exportSupersample: 1 | 2 | 4
  photoScale: 1 | 2
}

export type LightingPresetFields = Pick<
  R2RenderSettings,
  | "manualSun"
  | "time"
  | "azimuth"
  | "elevation"
  | "directColor"
  | "autoSunColor"
  | "directStrength"
  | "skyColor"
  | "skyStrength"
  | "exposureEV"
  | "autoExposure"
  | "backdropMode"
  | "backdropColor"
  | "fogEnabled"
  | "fogScale"
  | "solarHaze"
  | "cloudShadows"
  | "airOpacity"
>

export const LIGHTING_PRESETS: Record<Exclude<RenderPresetId, "scene" | "custom">, LightingPresetFields> = {
  coast: {
    manualSun: true,
    time: 10.5,
    azimuth: 220,
    elevation: 48,
    directColor: "#fff4e4",
    autoSunColor: false,
    directStrength: 0.86,
    skyColor: "#f6f9ff",
    skyStrength: 1.12,
    exposureEV: 0.04,
    autoExposure: false,
    backdropMode: "sky",
    backdropColor: "#020d10",
    fogEnabled: true,
    fogScale: 1,
    solarHaze: false,
    cloudShadows: false,
    airOpacity: 0,
  },
  studio: {
    manualSun: true,
    time: 10.5,
    azimuth: 222,
    elevation: 49,
    directColor: "#fff2df",
    autoSunColor: false,
    directStrength: 0.8,
    skyColor: "#ffd8b2",
    skyStrength: 1.34,
    exposureEV: 0.04,
    autoExposure: false,
    backdropMode: "paper",
    backdropColor: "#e4e9ed",
    fogEnabled: false,
    fogScale: 1,
    solarHaze: false,
    cloudShadows: false,
    airOpacity: 0,
  },
  ink: {
    manualSun: true,
    time: 12.0,
    azimuth: 307,
    elevation: 68,
    directColor: "#fffafa",
    autoSunColor: false,
    directStrength: 0.62,
    skyColor: "#ffd8b5",
    skyStrength: 1.5,
    exposureEV: 0.04,
    autoExposure: false,
    backdropMode: "ink",
    backdropColor: "#020d10",
    fogEnabled: false,
    fogScale: 1,
    solarHaze: false,
    cloudShadows: false,
    airOpacity: 0,
  },
  sunset: {
    manualSun: true,
    time: 17.6,
    azimuth: 252,
    elevation: 14,
    directColor: "#fff2df",
    autoSunColor: true,
    directStrength: 0.98,
    skyColor: "#ffd9b8",
    skyStrength: 0.95,
    exposureEV: 0.05,
    autoExposure: false,
    backdropMode: "sky",
    backdropColor: "#020d10",
    fogEnabled: true,
    fogScale: 1,
    solarHaze: true,
    cloudShadows: false,
    airOpacity: 0,
  },
  dawn: {
    manualSun: true,
    time: 6.9,
    azimuth: 105,
    elevation: 20,
    directColor: "#ffeada",
    autoSunColor: true,
    directStrength: 0.88,
    skyColor: "#daeaff",
    skyStrength: 1.05,
    exposureEV: 0.0,
    autoExposure: false,
    backdropMode: "sky",
    backdropColor: "#020d10",
    fogEnabled: true,
    fogScale: 1,
    solarHaze: true,
    cloudShadows: false,
    airOpacity: 0,
  },
}

export function presetForEnvironment(
  environment?: Project["scene"]["environment"],
): Exclude<RenderPresetId, "scene" | "custom"> {
  if (environment === "ink") return "ink"
  if (environment === "coast") return "coast"
  return "studio"
}

/** 一键重置为基础渲染档位与当前作品默认线性布光（关闭光追阴影/水反/静止累积/时间流逝）。 */
export function resetToBasicSettings(
  prev: R2RenderSettings,
  environment?: Project["scene"]["environment"],
): R2RenderSettings {
  const base = LIGHTING_PRESETS[presetForEnvironment(environment)]
  return {
    ...prev,
    ...base,
    tier: "basic",
    stillAccumulation: false,
    resolution: 1,
    preset: "scene",
    timeFlow: false,
    backdropMode: "scene",
  }
}

export function defaultRenderSettings(environment?: Project["scene"]["environment"]): R2RenderSettings {
  const base = LIGHTING_PRESETS[presetForEnvironment(environment)]
  return {
    tier: "shading",
    stillAccumulation: false,
    maxSamples: 128,
    resolution: 1,
    speed: "auto",
    preset: "scene",
    ...base,
    timeFlow: false,
    backdropMode: "scene",
    exportScale: 2,
    exportSupersample: 2,
    photoScale: 1,
  }
}

export function applyLightingPreset(
  settings: R2RenderSettings,
  preset: Exclude<RenderPresetId, "custom">,
  environment?: Project["scene"]["environment"],
): R2RenderSettings {
  const key = preset === "scene" ? presetForEnvironment(environment) : preset
  return {
    ...settings,
    ...LIGHTING_PRESETS[key],
    preset,
    timeFlow: false,
    ...(preset === "scene" ? { backdropMode: "scene" as const } : {}),
  }
}

const RADIANS = Math.PI / 180

export function srgbHexToLinear(hex: string): [number, number, number] {
  const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : "#000000"
  const ch = (start: number) => {
    const s = parseInt(clean.slice(start, start + 2), 16) / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return [ch(1), ch(3), ch(5)]
}

function lightGain(hex: string, strength: number): [number, number, number] {
  const [r, g, b] = srgbHexToLinear(hex)
  return [r * strength, g * strength, b * strength]
}

function computeFrameExposure(sunHeight: number, ev = 0, adapt = true): number {
  const night = adapt ? 1 - Math.max(0, Math.min(1, (sunHeight + 0.1) / 0.3)) : 0
  return 0.9 * (1 + 2.3 * night) * 2 ** ev
}

/** 给定目标 sRGB 底色与当前曝光，返回经线性曝光直出后严格落到该底色的辐射度。 */
export function backdropRadianceForHex(
  hex: string,
  sunY: number,
  exposureEV: number,
  autoExposure: boolean,
): [number, number, number] {
  const exposure = Math.max(1e-4, computeFrameExposure(sunY, exposureEV, autoExposure))
  const [r, g, b] = srgbHexToLinear(hex)
  return [r / exposure, g / exposure, b / exposure]
}

export function resolveBackdropHex(
  mode: BackdropMode,
  customHex: string,
  environment?: Project["scene"]["environment"],
): string | undefined {
  if (mode === "sky") return undefined
  if (mode === "ink") return "#020d10"
  if (mode === "paper") return "#e4e9ed"
  if (mode === "custom") return customHex
  if (environment === "ink") return "#020d10"
  if (environment === "coast") return undefined
  return "#e4e9ed"
}

export function sunDirection(settings: Pick<R2RenderSettings, "manualSun" | "azimuth" | "elevation" | "time">): [number, number, number] {
  if (settings.manualSun) {
    const alt = settings.elevation * RADIANS
    const bearing = settings.azimuth * RADIANS
    return [
      Math.sin(bearing) * Math.cos(alt),
      Math.sin(alt),
      -Math.cos(bearing) * Math.cos(alt),
    ]
  }
  const orbit = ((settings.time - 6) * Math.PI) / 12
  return [Math.cos(orbit), Math.sin(orbit), 0.3]
}

export function resolveLightingSettings(
  settings: R2RenderSettings,
  environment?: Project["scene"]["environment"],
): R2RenderSettings {
  if (settings.preset === "scene") {
    const base = LIGHTING_PRESETS[presetForEnvironment(environment)]
    return {
      ...base,
      ...settings,
    }
  }
  return settings
}

export function buildLightingOptions(
  settings: R2RenderSettings,
  environment: Project["scene"]["environment"],
  bounds: T.Box3,
  waterTime = 0,
): LightingOptions {
  const sun = sunDirection(settings)
  const sunLen = Math.hypot(sun[0], sun[1], sun[2]) || 1
  const sunY = sun[1] / sunLen
  const size = bounds.getSize(new T.Vector3())
  const span = Math.max(64, size.length())
  const baseFog = Math.max(4096, span * 4)
  const backdropHex = resolveBackdropHex(settings.backdropMode, settings.backdropColor, environment)
  const options: LightingOptions = {
    sun,
    sunColor: lightGain(settings.directColor, 1),
    autoSunColor: settings.autoSunColor,
    directLight: [settings.directStrength, settings.directStrength, settings.directStrength],
    skyLight: lightGain(settings.skyColor, settings.skyStrength),
    exposureEV: settings.exposureEV,
    autoExposure: settings.autoExposure,
    solarHaze: settings.solarHaze,
    cloudShadows: settings.cloudShadows,
    airExtinction: settings.airOpacity > 0 ? -Math.log1p(-Math.min(0.95, settings.airOpacity / 100)) / 100 : 0,
    fog: settings.fogEnabled ? baseFog * Math.max(0.25, settings.fogScale) : 1e9,
    time: waterTime,
  }
  if (backdropHex) {
    options.background = backdropRadianceForHex(
      backdropHex,
      sunY,
      settings.exposureEV,
      settings.autoExposure,
    )
  }
  return options
}

export function formatTimeOfDay(hours: number): string {
  const wrapped = ((hours % 24) + 24) % 24
  const h = Math.floor(wrapped)
  const m = Math.floor((wrapped - h) * 60)
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
}

export function compassLabel(degrees: number): string {
  const d = ((Math.round(degrees) % 360) + 360) % 360
  const names = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"]
  return `${names[Math.round(d / 45) % 8]} ${d}°`
}
