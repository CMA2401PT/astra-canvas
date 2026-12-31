import { defineBuilding, type Palette } from "astra-canvas"
import { airframe, hullColor, rudderColor, wingColor } from "./airframe.ts"
import { attitude, flightSheet } from "./flight.ts"
import { engines, nacelleColor, streamColor, wakes } from "./engines.ts"
export { swiftCameras, swiftStops, swiftSun } from "./flight.ts"

const palette: Palette = {
  pearl: { name: "珍珠白", color: "#fff7e7", glow: 0.18, texture: 0.04 },
  satin: { name: "缎白", color: "#dbe2ed", glow: 0.1, texture: 0.07, pattern: "metal" },
  shadow: { name: "蓝钢阴面", color: "#6e7e9b", texture: 0.12, pattern: "metal" },
  steel: { name: "烟银", color: "#b6c3d1", texture: 0.13, pattern: "metal" },
  warm: { name: "余晖", color: "#e3ae7e", texture: 0.12, pattern: "metal" },
  gold: { name: "暖铜嵌条", color: "#cb874e", texture: 0.08, pattern: "metal" },
  joint: { name: "分缝", color: "#8495a9", texture: 0.07, pattern: "metal" },
  brace: { name: "钛灰", color: "#47596c", texture: 0.13, pattern: "metal" },
  carbon: { name: "石墨", color: "#161d2b", texture: 0.14 },
  visor: { name: "飞行风挡", color: "#112c49", opacity: 0.93, texture: 0.09, pattern: "glass" },
  port: { name: "舷窗", color: "#1c4267", opacity: 0.9, texture: 0.04, pattern: "glass" },
  clear: { name: "远眺窗", color: "#a3d7ff", opacity: 0.13, texture: 0.08, pattern: "glass" },
  vermilion: { name: "朱红尾记", color: "#e53c25", glow: 0.12, texture: 0.06 },
  rouge: { name: "胭脂红", color: "#9a1e24", texture: 0.06 },
  redLight: { name: "左舷航灯", color: "#ff3121", glow: 0.95 },
  greenLight: { name: "右舷航灯", color: "#41f9bd", glow: 0.95 },
  ember: { name: "余火", color: "#f69046", glow: 0.52 },
  aisle: { name: "藏蓝过道毯", color: "#223653", texture: 0.29 },
  tread: { name: "藏蓝过道半级", color: "#263b55", shape: "slab", texture: 0.23 },
  floor: { name: "蓝毡", color: "#3e4e6b", texture: 0.2 },
  seat: { name: "绒布椅", color: "#8b3839", texture: 0.2 },
  wood: { name: "木扶手", color: "#b57651", pattern: "plank", texture: 0.23 },
  walnut: { name: "胡桃木", color: "#774432", pattern: "plank", texture: 0.27 },
  lamp: { name: "暖顶灯", color: "#ffdc92", glow: 0.85 },
  paper: { name: "象牙白", color: "#fff2d8", texture: 0.14 },
  jade: { name: "孔雀绿", color: "#258887", glow: 0.35 },
  instrument: { name: "仪表盘", color: "#222737", texture: 0.08 },
  headliner: { name: "顶棚", color: "#cab79f", texture: 0.12 },
  steam: { name: "凝结 · 白", color: "#fff7e5", texture: 0.06, glow: 0.2 },
  mist: { name: "凝结 · 薄云", color: "#e8e6e2", opacity: 0.56, texture: 0.09 },
  haze: { name: "凝结 · 逸散", color: "#cde3fa", opacity: 0.26, texture: 0.11 },
}

export default defineBuilding({
  name: "银燕 · 快过日落",
  namespace: "voyage-swift",
  seed: 625,
  environment: "ink",
  palette,
  fills: {
    hullSkin: { name: "蒙皮、舷窗和客舱", preview: "pearl", apply: hullColor },
    wing: { name: "曲面三角翼", preview: "satin", apply: wingColor },
    rudder: { name: "朱羽尾翼", preview: "vermilion", apply: rudderColor },
    nacelle: { name: "双联短舱", preview: "brace", apply: nacelleColor },
    stream: { name: "弧形尾流", preview: "mist", apply: streamColor },
  },
  params: { wake: 1 },
  normalize({ wake }) { return { wake: Math.min(1, Math.max(0, wake)) } },
  build({ params }) {
    return [
      ...(params.wake > 0 ? [wakes(params.wake)] : []),
      { id: "craft", name: "上仰十六度", kind: "group", transform: { rotate: attitude }, children: [engines(), airframe()] },
    ]
  },
  cameras: flightSheet(),
})
