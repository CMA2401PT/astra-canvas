import { defineBuilding, type Fill, type Part, type Point } from "astra-canvas"

// 崖屋的局部原点在正立面、地板和窗台相交的那一格的左上角：X 向左右，Y 向上，南为 +Z。
// 在初春号里，总图把这个原点放在北侧山肩（59, 115, -400）。屋子向山体里退九格，向南开一条观景洞。
export const site: Point = [59, 115, -400]

// 每个材质都尽量贴近最终 Java 方块，体素预览和游戏里的冷暖关系才不会走样。
const palette = {
  wall: { name: "暖云杉墙", color: "#9b693c", pattern: "plank" as const, texture: 0.28 },
  floor: { name: "深色木地板", color: "#6a4527", pattern: "plank" as const, texture: 0.28 },
  ceiling: { name: "暖木顶", color: "#7a5230", pattern: "plank" as const, texture: 0.28 },
  roof: { name: "深木屋顶", color: "#3b291c", pattern: "plank" as const, texture: 0.3 },
  beam: { name: "深木梁柱", color: "#46301f", pattern: "plank" as const, texture: 0.26 },
  stone: { name: "山石基座", color: "#7a7772", pattern: "grain" as const, texture: 0.45 },
  glass: { name: "清窗", color: "#d7eef5", opacity: 0.16, pattern: "glass" as const, texture: 0.05 },
  railGlass: { name: "栏窗", color: "#d9f0f4", opacity: 0.22, pattern: "glass" as const, texture: 0.06 },
  deck: { name: "露台木", color: "#6b4a2e", pattern: "plank" as const, texture: 0.3 },
  snow: { name: "檐雪", color: "#eef5ff", texture: 0.1 },
  hearth: { name: "炉石", color: "#88847d", pattern: "brick" as const, texture: 0.4 },
  hearthDark: { name: "炉膛", color: "#2e2824", pattern: "grain" as const, texture: 0.45 },
  fire: { name: "炉火", color: "#ff8a2e", glow: 0.95 },
  ember: { name: "余烬", color: "#b83a18", glow: 0.55 },
  coal: { name: "炭", color: "#24201f", pattern: "grain" as const, texture: 0.5 },
  wood: { name: "蜂蜜木", color: "#b17b46", pattern: "plank" as const, texture: 0.28 },
  brass: { name: "黄铜", color: "#b67d3f", pattern: "metal" as const, texture: 0.2 },
  lamp: { name: "暖灯", color: "#ffd27a", glow: 0.85 },
  lampSmall: { name: "小灯", color: "#ffbc5e", glow: 0.8 },
  sofa: { name: "砖红沙发", color: "#994b37", pattern: "grain" as const, texture: 0.36 },
  sofaDark: { name: "沙发暗边", color: "#6b3528", pattern: "grain" as const, texture: 0.36 },
  cushionA: { name: "赭黄靠垫", color: "#d69a4a", pattern: "grain" as const, texture: 0.36 },
  cushionB: { name: "米白靠垫", color: "#eadcc0", pattern: "grain" as const, texture: 0.36 },
  throw: { name: "羊毛毯", color: "#e3d2b4", pattern: "grain" as const, texture: 0.3 },
  mattress: { name: "床垫", color: "#e8dcc4", pattern: "grain" as const, texture: 0.3 },
  pillow: { name: "枕头", color: "#f2e8d2", pattern: "grain" as const, texture: 0.25 },
  blanket: { name: "红毯", color: "#a63c2c", pattern: "grain" as const, texture: 0.3 },
  shelf: { name: "书架木", color: "#5e3f26", pattern: "plank" as const, texture: 0.3 },
  bookRed: { name: "书脊·砖红", color: "#8f3c33" },
  bookCream: { name: "书脊·米白", color: "#d8c7a3" },
  bookGreen: { name: "书脊·松绿", color: "#5a6b47" },
  bookBlue: { name: "书脊·靛蓝", color: "#46596a" },
  bookOchre: { name: "书脊·赭黄", color: "#a67539" },
  bookPlum: { name: "书脊·酒红", color: "#5f3e47" },
  curtain: { name: "红帘", color: "#8f322e", pattern: "grain" as const, texture: 0.36 },
  curtainTie: { name: "帘带", color: "#9b7440" },
  attic: { name: "山墙暖窗", color: "#ffd489", opacity: 0.55, pattern: "glass" as const, glow: 0.25, texture: 0.06 },
  pot: { name: "陶盆", color: "#9e5a3a", pattern: "brick" as const, texture: 0.4 },
  leaf: { name: "松枝", color: "#315b3a", pattern: "leaf" as const, texture: 0.4 },
  leafLight: { name: "新松", color: "#5c8244", pattern: "leaf" as const, texture: 0.4 },
  rugRed: { name: "地毯·赤", color: "#7e2f2a", pattern: "tile" as const, texture: 0.34 },
  rugCream: { name: "地毯·米", color: "#e7d7b7", pattern: "tile" as const, texture: 0.34 },
  rugOchre: { name: "地毯·赭", color: "#bf8741", pattern: "tile" as const, texture: 0.34 },
  rugDark: { name: "地毯·暗", color: "#4b2c24", pattern: "tile" as const, texture: 0.34 },
}

// 把一组格点包成一个 box。所有坐标都是建筑局部格坐标，含两端。
function cells(id: string, fill: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Part {
  return {
    id,
    kind: "box",
    fill,
    center: [(x0 + x1 + 1) / 2, (y0 + y1 + 1) / 2, (z0 + z1 + 1) / 2],
    size: [x1 - x0 + 1, y1 - y0 + 1, z1 - z0 + 1],
  }
}

// 主壳：一条 13×9×11 的盒子。填充规则在里面开出十一格宽的房间，把墙、地板、屋顶和窗框留给后面的陈设。
const shell: Fill = {
  name: "崖屋外壳",
  preview: "wall",
  apply({ local }) {
    const x = Math.floor(local[0]),
      y = Math.floor(local[1]),
      z = Math.floor(local[2])
    if (y < 0 || y > 7) return
    // 房间内部：让旧山体消失。地板、顶棚和墙另外写。
    if (x >= -5 && x <= 5 && y >= 1 && y <= 5 && z >= -9 && z <= -1) return "air"
    if (y === 0) return x >= -5 && x <= 5 && z >= -9 && z <= -1 ? "floor" : "stone"
    if (y === 7) return "roof"
    if (y === 6) {
      if (x >= -5 && x <= 5 && z >= -9 && z <= -1) return "ceiling"
      if (z === 0 && x >= -5 && x <= 5) return "wall"
      return "beam"
    }
    // 正立面：八格宽的整片观景窗，右侧是一扇小门和门楣窗。
    if (z === 0) {
      if (y >= 1 && y <= 4) {
        if (x >= -5 && x <= 4) return x === -5 || x === 4 ? "beam" : "glass"
        if (x === 5) return y === 3 || y === 1 || y === 2 ? "air" : "glass"
      }
      if (y === 5) return "beam"
      return x === -6 || x === 6 ? "beam" : "wall"
    }
    if (x === -6 || x === 6) return z === -10 || z === -7 || z === -4 || z === -1 ? "beam" : "wall"
    if (z === -10) return x === -3 || x === 0 || x === 3 ? "beam" : "wall"
    return "wall"
  },
}

// 观景洞：先向南挖出一条十一格宽的洞，再在洞顶收出阶梯拱肩。
// 洞底只留两格深的木阳台，外面靠山体自己留下雪檐；更远处的洞口敞开，视野不被地板挡住。
const cut: Fill = {
  name: "观景洞口",
  preview: "stone",
  apply({ local }) {
    const x = Math.floor(local[0]),
      y = Math.floor(local[1]),
      z = Math.floor(local[2])
    if (y < 0 || y > 11) return
    if (y === 0) {
      if (x < -5 || x > 5 || z < 1 || z > 5) return
      if (z > 2) return "air"
      if (z === 2 && (x <= -4 || x >= 4)) return "snow"
      if (z === 2) return "stone"
      return "deck"
    }
    if (y >= 1 && y <= 5 && x >= -5 && x <= 5) return "air"
    if (y === 6 && x >= -4 && x <= 4) return "air"
    if (y === 7 && x >= -3 && x <= 3) return "air"
    if (y === 8 && x >= -2 && x <= 2) return "air"
    if (y === 9 && x >= -1 && x <= 1) return "air"
    if (y >= 10 && y <= 11 && x === 0) return "air"
  },
}

// 书架：五格宽、四格高，两层书板。书脊随机取色，整面书墙会像一束干花。
const books: Fill = {
  name: "书墙",
  preview: "shelf",
  apply({ local, random }) {
    const row = Math.floor(local[1])
    if (row === 1 || row === 4) return "shelf"
    const spines = ["bookRed", "bookCream", "bookGreen", "bookBlue", "bookOchre", "bookPlum"]
    return spines[Math.floor(random(1) * spines.length)]
  },
}

// 山墙：从正立面向上收成一个陡三角。正面（z=0）是暖木山墙；后两层是屋顶面，脊上压一层薄雪。
const gable: Fill = {
  name: "山墙与坡顶",
  preview: "roof",
  apply({ local }) {
    const x = Math.floor(local[0]),
      y = Math.floor(local[1]),
      z = Math.floor(local[2])
    if (y < 7 || y > 12 || z < -2 || z > 1) return
    const roof = 10 - Math.floor(Math.abs(x) * 0.5)
    if (y < roof) return z === 0 ? "wall" : undefined
    if (y === roof) return "roof"
    if (y === roof + 1) return Math.abs(x) <= 1 ? "snow" : undefined
  },
}

// 一张旧地毯：米色包边、赭色第二道边、赤红芯子和中间的菱形。
const rug: Fill = {
  name: "旧地毯",
  preview: "rugRed",
  apply({ uvw: [u, , v], random }) {
    const edge = Math.min(u, 1 - u, v, 1 - v)
    if (edge < 0.14) return "rugCream"
    if (edge < 0.22) return "rugOchre"
    const d = Math.abs(u - 0.5) + Math.abs(v - 0.5)
    if (d < 0.16) return "rugCream"
    if (d < 0.31) return "rugOchre"
    return random(1) < 0.07 ? "rugDark" : "rugRed"
  },
}

export default defineBuilding({
  name: "留灯 · 悬崖暖屋",
  namespace: "spring-hearth",
  seed: 1503,
  environment: "coast",
  palette,
  fills: { shell, cut, books, rug, gable },
  build() {
    return [
      // 先挖观景洞，再放屋壳；这样山体的旧方块不会盖住窗。
      cells("view-cut", "cut", -5, 0, 1, 5, 11, 5),
      cells("cabin-shell", "shell", -6, 0, -10, 6, 8, 0),
      cells("gable-roof", "gable", -6, 7, -2, 6, 12, 1),
      cells("gable-window-sill", "beam", -2, 7, 0, 2, 7, 0),
      cells("gable-window-west", "attic", -1, 8, 0, -1, 9, 0),
      cells("gable-window-east", "attic", 1, 8, 0, 1, 9, 0),
      cells("gable-window-post", "beam", 0, 8, 0, 0, 9, 0),

      // 露台：玻璃栏板、木柱、檐下小灯。栏板是透明的，所以不挡电站。
      cells("rail-glass", "railGlass", -4, 1, 2, 4, 1, 2),
      cells("rail-post-0", "beam", -5, 1, 2, -5, 2, 2),
      cells("rail-post-1", "beam", 5, 1, 2, 5, 2, 2),
      cells("door-lamp-bracket", "beam", 4, 5, 1, 4, 5, 1),
      cells("door-lamp", "lampSmall", 4, 4, 1, 4, 4, 1),

      // 屋内顶梁与吊灯。
      cells("beam-back", "beam", -5, 5, -7, 5, 5, -7),
      cells("beam-middle", "beam", -5, 5, -4, 5, 5, -4),
      cells("beam-front", "beam", -5, 5, -1, 5, 5, -1),
      cells("lamp-west", "lamp", -3, 4, -4, -3, 4, -4),
      cells("lamp-east", "lamp", 3, 4, -4, 3, 4, -4),
      cells("lamp-cap-west", "brass", -3, 5, -4, -3, 5, -4),
      cells("lamp-cap-east", "brass", 3, 5, -4, 3, 5, -4),
      cells("lamp-middle", "lamp", -1, 4, -4, -1, 4, -4),
      cells("lamp-cap-middle", "brass", -1, 5, -4, -1, 5, -4),

      // 旧地毯。
      cells("rug", "rug", -4, 0, -7, 2, 0, -1),

      // 左侧石砌壁炉：炉膛朝东，炉台和黄铜水壶留给炉火旁。
      cells("hearth-floor", "hearth", -5, 0, -6, -3, 0, -3),
      cells("hearth-body", "hearth", -5, 1, -6, -4, 3, -4),
      cells("hearth-back", "hearth", -5, 4, -6, -4, 5, -4),
      cells("hearth-mantel", "wood", -5, 4, -6, -3, 4, -4),
      cells("hearth-opening", "hearthDark", -4, 1, -5, -4, 2, -4),
      cells("hearth-fire", "fire", -4, 1, -5, -4, 1, -5),
      cells("hearth-ember", "ember", -4, 1, -4, -4, 1, -4),
      cells("hearth-coal", "coal", -5, 1, -6, -5, 1, -6),
      cells("hearth-kettle", "brass", -3, 5, -5, -3, 5, -5),

      // 沙发：座面朝南，面向窗；背靠壁炉一侧。毯子搭在靠背上。
      cells("sofa-seat", "sofa", -3, 1, -4, 1, 1, -3),
      cells("sofa-back", "sofaDark", -3, 2, -5, 1, 3, -5),
      cells("sofa-arm-east", "sofaDark", 1, 2, -4, 1, 2, -3),
      cells("sofa-throw", "throw", 1, 3, -5, 1, 3, -5),

      // 矮桌和桌上的杯子、书。
      cells("table", "wood", 1, 1, -2, 2, 1, -2),
      cells("table-mug", "brass", 1, 2, -2, 1, 2, -2),
      cells("table-book", "bookCream", 2, 2, -2, 2, 2, -2),

      // 东侧卧铺和床头灯。
      cells("bed-base", "wood", 3, 1, -9, 4, 1, -6),
      cells("bed-mattress", "mattress", 3, 2, -9, 4, 2, -6),
      cells("bed-pillow", "pillow", 3, 2, -9, 4, 2, -9),
      cells("bed-blanket", "blanket", 3, 2, -8, 4, 2, -6),
      cells("bed-cushion", "cushionA", 3, 2, -7, 4, 2, -7),
      cells("bed-headboard", "wood", 3, 3, -9, 4, 3, -9),
      cells("bedside-table", "wood", 5, 1, -9, 5, 1, -9),
      cells("bedside-lamp", "lampSmall", 5, 2, -9, 5, 2, -9),
      cells("bedside-book", "bookRed", 5, 1, -8, 5, 1, -8),

      // 后墙书墙。
      cells("book-shelf", "books", -5, 1, -9, -1, 4, -9),

      // 窗两边的红帘和帘杆。帘子压在窗框柱上，不挡中间的玻璃。
      cells("curtain-rod", "beam", -5, 5, -1, 3, 5, -1),
      cells("curtain-west", "curtain", -5, 1, -1, -5, 4, -1),
      cells("curtain-east", "curtain", 3, 1, -1, 3, 4, -1),
      cells("curtain-tie-west", "curtainTie", -5, 2, -1, -5, 2, -1),
      cells("curtain-tie-east", "curtainTie", 3, 2, -1, 3, 2, -1),

      // 卧铺旁的一棵小松，枝头挂一盏暖灯。
      cells("tree-pot", "pot", 2, 1, -8, 2, 1, -8),
      cells("tree-low", "leaf", 2, 2, -8, 2, 2, -8),
      cells("tree-mid", "leafLight", 2, 3, -8, 2, 3, -8),
      cells("tree-top", "leaf", 2, 4, -8, 2, 4, -8),
      cells("tree-light", "lampSmall", 2, 3, -8, 2, 3, -8),
    ]
  },
  cameras: [
    {
      id: "front",
      name: "崖屋正面",
      eye: [14, 11, 28],
      target: [0, 4, 0],
      fov: 40,
      rect: [0, 0, 0.56, 1],
    },
    {
      id: "inside",
      name: "炉边望出去",
      eye: [-1, 3.2, -4.2],
      target: [-77, -90, 355],
      fov: 50,
      rect: [0.56, 0, 0.44, 1],
    },
  ],
})
