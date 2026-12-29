import { defineBuilding } from "astra-canvas"
import { range } from "../works.ts"
import { station } from "./stations.ts"
import { refuge } from "./refuge.ts"
import { footpath } from "./trail.ts"
import { tram } from "./lift.ts"

export default defineBuilding({
  name: "末雪 · 冰河索道与高山观测舍",
  namespace: "spring-lift",
  seed: 421,
  environment: "coast",
  palette: {
    ...range(
      "silk",
      "chalk",
      "steel",
      "blueSteel",
      "dark",
      "carbon",
      "amber",
      "gilt",
      "brass",
      "lightPipe",
      "fire",
      "stripe",
      "red",
      "cream",
      "teal",
      "cyan",
      "aqua",
      "screen",
      "wood",
      "plank",
      "birch",
      "trim",
      "fence",
      "wire",
      "snow",
      "fern",
      "leaf",
      "rose",
      "stone",
    ),
    claret: { name: "铁红防水层", color: "#a02724", pattern: "metal", texture: 0.28 },
    honey: { name: "蜂蜜色玻璃", color: "#ffae45", pattern: "glass", opacity: 0.63, glow: 0.41 },
    solar: { name: "山地电池板", color: "#2b416d", pattern: "metal", texture: 0.11 },
    seaWool: { name: "湖色毛毯", color: "#298c99", texture: 0.55 },
    brickWool: { name: "绯红织物", color: "#b03335", texture: 0.47 },
    down: { name: "绒枕", color: "#fff3d8", texture: 0.39 },
    books: { name: "冰川志", color: "#87503d", pattern: "plank", texture: 0.85 },
    blaze: { name: "雪径橙标", color: "#ff721c", pattern: "metal", texture: 0.13 },
    saffron: { name: "明黄面漆", color: "#ffb31f", pattern: "metal", texture: 0.16 },
  },
  cameras: [
    {
      id: "line",
      name: "飞越峡湾",
      eye: [40, 175, -220],
      target: [-342, 88, -320],
      fov: 37,
      rect: [0, 0, 1, 0.62],
    },
    {
      id: "valley",
      name: "下站",
      eye: [-263, 26, -146],
      target: [-305, 20, -195],
      fov: 44,
      rect: [0, 0.62, 0.33, 0.38],
    },
    {
      id: "cabin",
      name: "朱鹭号",
      eye: [-294, 72, -264],
      target: [-321, 64, -282],
      fov: 40,
      rect: [0.33, 0.62, 0.33, 0.38],
    },
    {
      id: "hut",
      name: "冰川观测舍",
      eye: [-344, 194, -355],
      target: [-385, 171, -446],
      fov: 48,
      rect: [0.66, 0.62, 0.34, 0.38],
    },
  ],
  build() {
    return [station(false), station(true), ...tram(), refuge(), footpath()]
  },
})
