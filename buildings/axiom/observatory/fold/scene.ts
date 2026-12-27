import { defineBuilding, type Node, type Point } from "astra-canvas"
import { center, gem, part, world } from "./shape.ts"
import { folios, manuscript } from "./manuscript.ts"
import { crane } from "./crane.ts"

function flight(): Node {
  const paper: Node[] = [
    crane("first", "初折", [16, -4.7, -6.5], 0.245, -49, 7, 0.83),
    crane("second", "回旋", [0.6, -2.15, 9.2], 0.305, -117, -5, 0.78),
    crane("third", "迎风", [-15.5, 1.65, 3.3], 0.37, -65, 6, 0.86),
  ]
  const path = (t: number): Point => {
    const phi = t * 3.85 - 0.5
    return [Math.cos(phi) * (17.2 - 5 * t), -7.4 + 14.8 * t, Math.sin(phi) * 13.2]
  }
  for (let i = 1; i < 22; i++) {
    const t = i / 22
    if (t < 0.16 || Math.abs(t - 0.49) < 0.095 || Math.abs(t - 0.86) < 0.08) continue
    paper.push(gem("trace-" + i, i % 3 ? "jade" : "shine", path(t)))
  }
  return part("flock", "向上舒展的折痕", paper)
}

export default defineBuilding({
  name: "折纸成鹤",
  namespace: "axiom-fold",
  environment: "ink",
  palette: {
    blueprint: { name: "青印图纸", color: "#10343a", texture: 0.03 },
    night: { name: "墨线", color: "#08131c", texture: 0.01 },
    ink: { name: "石墨", color: "#344151", texture: 0.02 },
    spine: { name: "皮革", color: "#172831", texture: 0.075 },
    foil: { name: "包银", color: "#dce7e8", pattern: "metal", texture: 0.05 },
    shadow: { name: "折痕影", color: "#89979e", texture: 0.03 },
    smoke: { name: "浅青背面", color: "#9cb6c1", texture: 0.035 },
    vellum: { name: "素笺", color: "#d0d5d4", texture: 0.025 },
    paper: { name: "象牙纸", color: "#f6f1e9", texture: 0.035 },
    white: { name: "纸边", color: "#fffcf8", texture: 0.02 },
    emerald: { name: "黛青", color: "#13555b", texture: 0.04 },
    jade: { name: "玉色", color: "#29a78e", texture: 0.02 },
    glass: { name: "翡翠", color: "#75ddca", texture: 0.02 },
    shine: { name: "折痕灯", color: "#50fbd2", glow: 0.9, texture: 0 },
    warm: { name: "珠光", color: "#fff7e5", glow: 0.63, texture: 0 },
  },
  fills: folios,
  build() {
    return [
      part("folio", "纸上长风", [manuscript(), flight(), crane("crane", "展翼", [0, 12.2, -1.2], 1, -57, 0, 1)], {
        translate: center,
      }),
    ]
  },
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: world([-7, 18, 119]),
      target: world([0, 3, 0]),
      fov: 37,
      ortho: 72,
      fitAspect: 0.94,
      rect: [0, 0, 0.5, 0.5],
    },
    {
      id: "high",
      name: "俯瞰",
      eye: world([0, 108, 0.01]),
      target: center,
      fov: 37,
      ortho: 60,
      fitAspect: 1.06,
      rect: [0.5, 0, 0.5, 0.5],
    },
    {
      id: "gallery",
      name: "从环廊仰视",
      eye: world([45, -8, 66]),
      target: world([0, 4, 0]),
      fov: 62,
      rect: [0, 0.5, 0.5, 0.5],
    },
    {
      id: "fold",
      name: "书页与折角",
      eye: world([8, 18, 55]),
      target: world([0, -17.35, 0]),
      fov: 56,
      ortho: 42,
      fitAspect: 1.55,
      rect: [0.5, 0.5, 0.5, 0.5],
    },
  ],
})
