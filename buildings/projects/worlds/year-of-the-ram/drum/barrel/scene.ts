import { defineBuilding, type Node } from "astra-canvas"
import { box, paint, signs, type Paint } from "../../gate/mason.ts"
import { bronze, wood } from "../../gate/paint.ts"
import { q } from "../stage.ts"
import { camera } from "../../joinery.ts"

const counter = Math.abs

// 工尺格上写一个朱砂「春」。三横缓缓放开，撇捺在日字两边收锋。
function spring(x: number, y: number) {
  const a = counter(x)
  if (y === 8 || y === 9) return x >= -7.3 && x <= 7.6
  if (y === 5 || y === 6) return x >= -6.4 && x <= 6.8
  if (y === 2 || y === 3) return x >= -9.4 && x <= 9.9
  if (y <= 12 && y >= -4) {
    const left = y >= 3 ? (y - 6) * 0.22 : -1.3 - 0.18 * (3 - y) ** 2
    const right = 1.6 + 1.44 * (2 - y)
    if (counter(x - left) < (y >= 3 ? 1.4 : 1.74)) return true
    if (y < 2 && counter(x - right) < 1.65) return true
  }
  if (a <= 5.2 && y <= -3 && y >= -11) return a >= 3.25 || y === -3 || y === -7 || y <= -10
  return false
}

function blossom(r: number, a: number) {
  const petal = 9 + 2.7 * Math.sin(5 * a)
  if (r <= 2.2) return "sun"
  if (r <= 3.5) return "gilt"
  if (r <= 5.6 && Math.sin(5 * a) > 0.3) return "ember"
  if (r < petal) return "silk"
  if (r < petal + 1.5) return "gilt"
}

// 鼓腰稍鼓，鼓革与钉圈分层。在近似圆柱的鼓身上，先按弧度等距分钉，再以距离控制圆钉的凸起。
const skin: Paint = (x, y, z, _p, random) => {
  const u = (x + z) * q, v = (z - x) * q, t = counter(v)
  const radius = Math.hypot(u, y), a = Math.atan2(y, u)
  const edge = 17.8 + 1.24 * Math.max(0, 1 - (t / 10) ** 2)
  const angular = (n: number) => counter(Math.atan2(Math.sin(a * n), Math.cos(a * n))) / n
  const rivet = Math.hypot(radius - 16.2, angular(24) * 16.2)
  if (t > 9 && rivet <= 1.28 && t <= 12.25) {
    if (t > 11.25) return rivet < 0.72 ? "sun" : "gilt"
    return "gilt"
  }
  if (t > 10.75 || radius > edge) return
  if (t >= 8.48) {
    if (radius > 17.12) return t > 10 ? "gilt" : "plum"
    if (radius >= 15.1) return rivet < 1.6 ? "ochre" : "silk"
    if (radius >= 14.05) return "gilt"
    if (t > 9.95) return
    if (v > 0 && spring(u, y)) return t > 9.18 ? "silk" : "carmine"
    if (v < 0) {
      const flower = blossom(radius, a)
      if (flower) return flower
    }
    if (radius > 12.7 && angular(16) < 0.04) return "ochre"
    if (radius > 13.35) return "skinEdge"
    if (t < 8.76) return "sun"
    const grain = random()
    return grain < 0.13 ? "sun" : grain < 0.21 ? "skinLight" : "skin"
  }
  if (radius < edge - 2.5) return
  if (t > 7.1 || t < 0.53) return "gilt"
  if (t > 5.95) return "plum"
  const knot = Math.abs(Math.sin(8 * a)) * 6
  if (Math.abs(t - knot) < 0.6) return knot > 5 ? "ember" : "ochre"
  if (angular(16) < 0.035) return "vermilion"
  return random() < 0.14 ? "scarlet" : "silk"
}

const loop: Paint = (x, y, z, { side }) => {
  const u = (x + z) * q * side, v = (z - x) * q
  if (u < 18 || u > 21.7) return
  const r = Math.hypot(v, y + 2)
  if (Math.abs(v) < 1.5 && Math.abs(y - 1) <= 1.2) return "ingot"
  if (r >= 2.4 && r < 3.9) return u > 20 ? "gilt" : "ochre"
  if (Math.abs(v) > 1.65 || y > -5 || y < -12) return
  if (y === -6 || y === -9) return "gilt"
  return Math.abs(v) < 0.6 ? "silk" : "braid"
}

export default defineBuilding({
  name: "春字大鼓",
  namespace: "newyear-drum",
  environment: "ink",
  palette: {
    ...bronze, ...wood,
    skin: { name: "素面", color: "#f5d6a6", texture: 0.17, glow: 0.13 },
    skinLight: { name: "透光鼓革", color: "#ffedc3", glow: 0.4 },
    skinEdge: { name: "贴边", color: "#dbad69", pattern: "grain" },
  },
  fills: {
    skinwork: paint("朱书鼓面、漆腰与鎏金乳钉", "silk", skin),
    ring: paint("金绶镜环", "gilt", loop),
  },
  build() {
    const nodes: Node[] = [box("hide", "skinwork", [-22, -19, -22], [22, 19, 22])]
    for (const s of signs) {
      nodes.push(box("link-" + s, "ring", [10 * s, -12, 10 * s], [19 * s, 2, 19 * s], { side: s }))
    }
    return nodes
  },
  cameras: [
    camera("face", "春光", [-74, 10, 74], [0, 0, 0], 25),
    camera("skin", "钉圈", [0, 32, 64], [0, 0, 0], 43),
    camera("reverse", "背面", [56, 14, -84], [0, 0, 0], 25),
  ],
})
