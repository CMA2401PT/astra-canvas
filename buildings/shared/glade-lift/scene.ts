import { defineBuilding, type Sample } from "astra-canvas"

// 滑雪场 B26 全件 25×28×70，取 Z=11 站房剖面、Z=48 和 52 吊椅
// 雪拱在 Y=8–14 包住三层黑色玻璃，Z=48 和 52 各有三格并排的地狱砖座椅，两端夹铁活板门。主支柱在 X=5、Z=53。
const defaults = { run: 24, rise: 5, gauge: 4, tone: 0, station: 1 }
const limit = (v: number, l: number, h: number) => Math.min(h, Math.max(l, Math.round(v)))
export function liftPlan(options: Partial<typeof defaults> = {}) {
  const p = { ...defaults, ...options },
    run = limit(p.run, 15, 60)
  const rise = limit(p.rise, 0, Math.floor(run / 2)),
    gauge = limit(p.gauge, 4, 7)
  const station = limit(p.station, 0, 2),
    rear = station === 1 ? -18 : station === 2 ? 3 : -2
  const front = run + 2,
    cable = 9,
    width = 2 * (gauge + 2) + 1
  return {
    run,
    rise,
    gauge,
    station,
    rear,
    front,
    cable,
    width,
    depth: front - rear + 1,
    tone: +!!p.tone,
    height: cable + Math.max(rise + 1, station === 1 ? 6 : 0) + 1,
    pairs: Math.max(1, Math.round(run / 16)),
  }
}

function tower(x: number, y: number, dz: number, g: number, h: number, band: string) {
  const z = Math.abs(dz)
  if (z > 2 || x > g + 1) return
  if (z <= 1 && x <= 1 && y <= 1) return "base"
  if (!x && !z && y <= h) return y % 6 === 2 ? band : "column"
  if (y === h - 2 && z <= 1) return z === 0 ? "steel" : "plate"
  if (y === h - 3 && !z && x <= 2) return "steel"
  if (y === h - 1) {
    if (x === g && z === 1) return "hub"
    if (x >= g - 1 && !z) return "steel"
    if (x === g && z === 2) return "plate"
  }
  if (y === h && !z && x === g + 1) return "lamp"
  if (y === h + 1 && !z && !x) return "lamp"
}

function chair(u: number, y: number, z: number, side: number, tone: number) {
  const x = Math.abs(u),
    f = z * side
  if (x > 2 || Math.abs(f) > 1) return
  if (!x && !f && y >= -4 && y < 0) return y === -1 ? "grip" : "wire"
  if (y === -5 && f >= 0) return x === 2 ? "slat" : tone ? "blue" : "red"
  if (y === -4 && !f) return x === 2 ? "wire" : "steel"
  if (y === -6 && f === 1 && x <= 1) return "seat"
}

function form({ local, params: p }: Sample) {
  const [u, y, z] = local.map(Math.floor),
    x = Math.abs(u),
    side = Math.sign(u)
  const { cable, run, rise, gauge: g, station, tone, pairs } = p
  const band = tone ? "teal" : "orange"
  const height = (d: number) => cable + Math.round((Math.min(run - 4, Math.max(0, d - 2)) * rise) / (run - 4))
  // 爬坡的接缝沿竖直方向补一格。首尾两格由塔轮占用。
  const pitch = run / pairs
  const stop =
    z > 0 ? Math.round((Math.floor(z / pitch) + (side > 0 ? 0.33 : 0.67)) * pitch) : side > 0 ? -6 : -10
  if (x === g && z >= -15 && z <= run + 2 && (y === height(z) || y === height(z - 1))) {
    if (z === stop) return "grip"
    if (height(z) > height(z - 1)) return y === height(z) ? "pivot" : "plate"
    return "line"
  }
  if (z >= run - 2) return tower(x, y, z - run, g, cable + rise, band)
  if (station === 0 && z <= 2) return tower(x, y, z, g, cable, band)
  if (z > 0 && side) {
    const seat = chair(x - g, y - height(stop), z - stop, side, tone)
    if (seat) return seat
  }
  if (station !== 1 || z > 0) return
  const h = y - cable,
    edge = Math.min(z + 18, -z)
  if (z === -15 && x <= g && h === 0) return "wire"
  if (side) {
    const seat = chair(x - g, h, z - stop, side, tone)
    if (seat) return seat
  }
  if (y === 0) return x === g + 2 ? "base" : x === g + 1 && z % 3 !== 0 ? band : x === g ? "plate" : "steel"
  if (x === g + 2 && z >= -16 && z <= -2 && y <= 2) return z % 4 === 0 ? (y === 2 ? "lamp" : "steel") : "pane"
  if (z === -4 || z === -13) {
    if (!x && h < 3) return y === 1 ? "base" : y === 2 ? band : "column"
    if (h === -1 && x <= g) return x === g ? "hub" : "steel"
  }
  // 站头两侧各留一条进椅口。车道上方收两圈雪檐。
  const rim = g + 2 - Number(edge < 2)
  if (x <= 1 && z >= -12 && z <= -9 && y <= 4) {
    if (y === 4) return band
    if (y === 3) return "glass"
    return "shell"
  }
  if (h < 0) return
  if (h >= 4) {
    const inset = h - 4
    if (x <= rim - inset && edge >= inset) return h === 4 ? "shell" : "snow"
    return
  }
  if (h === 3 && x <= rim) return x === rim ? band : "shell"
  if (x === rim || (edge === 0 && z < 0 && x < rim)) {
    if (h === 0 || edge <= 1) return "shell"
    return "glass"
  }
  if (!z && x === g - 1 && h === 2) return "lamp"
}
export default defineBuilding({
  name: "雪线 · 双索吊椅站",
  namespace: "shared-glade-lift",
  params: defaults,
  environment: "ink",
  cameras: [
    {
      id: "front",
      name: "正面",
      eye: [60, 50, 70],
      target: [0, 9, 0],
      ortho: 47,
      fov: 42,
      rect: [0, 0, 0.7, 1],
    },
    {
      id: "side",
      name: "侧面",
      eye: [-70, 132, -35],
      target: [0, 9, 0],
      ortho: 59,
      fov: 42,
      rect: [0.7, 0, 0.3, 1],
    },
  ],
  palette: {
    snow: { name: "积雪", color: "#f7ffff" },
    shell: { name: "乳白壳", color: "#eceee7" },
    glass: { name: "烟窗", color: "#474f5b" },
    wire: { name: "牵引索", color: "#7e8793", shape: "fence" },
    hub: { name: "槽轮", color: "#45474e" },
    steel: { name: "横梁", color: "#909495" },
    plate: { name: "托片", color: "#b1b6bc", shape: "slab" },
    column: { name: "钢柱", color: "#d0d0d0" },
    base: { name: "水泥座", color: "#686b73" },
    slat: { name: "扶手", color: "#b9bcbd", shape: "slab" },
    red: { name: "绛椅", color: "#793541" },
    blue: { name: "蓝椅", color: "#3e6fa7" },
    orange: { name: "警示线", color: "#e06825" },
    teal: { name: "青饰条", color: "#2e8e9a" },
    lamp: { name: "指示灯", color: "#fce296", glow: 0.5 },
    grip: { name: "握索器", color: "#403f49" },
    seat: { name: "踏板", color: "#484a55", shape: "slab" },
    line: { name: "索灯", color: "#e1dbd3", shape: "fence" },
    pivot: { name: "上扣片", color: "#8c969f", shape: "slab" },
    pane: { name: "栏板", color: "#bddaea" },
  },
  fills: { shape: { name: "缆索、吊椅与雪棚", preview: "snow", apply: form } },
  build({ params }) {
    const p = liftPlan(params),
      { width, height, depth } = p
    return [
      {
        id: "lift",
        kind: "box",
        params: p,
        fill: "shape",
        size: [width, height, depth],
        center: [0.5, height / 2, (p.front + p.rear + 1) / 2],
      },
    ]
  },
})
