import { curve, type Timber } from "./wood.ts"

// 后舱柱间距九格，明间大窗向东让给地平线。面向总图的一侧收起一面红帘。
export function cabin(root: Timber) {
  const g = root.branch("house", "双面开窗的暖室")
  for (const d of [-1, 1]) {
    const side = g.branch(d < 0 ? "port" : "starboard", "木窗格")
    const z = 12 * d
    side.box("foot", "beam", [-18, 9, z], [25, 10, z])
    side.box("sill", "cedar", [-18, 11, z], [25, 11, z])
    side.box("head", "oak", [-18, 21, z], [25, 22, z])
    side.box("eave", "brass", [-18, 21, z + d], [25, 21, z + d])
    for (const x of [-18, -9, 0, 24]) {
      side.box("upright-" + x, "beam", [x, 9, z], [x + 1, 22, z + d])
      side.box("boot-" + x, "bronze", [x, 10, z + d], [x + 1, 11, z + d])
      side.box("key-" + x, "gilt", [x, 19, z + d], [x + 1, 19, z + d])
    }
    for (const x of [-16, -7]) {
      const bay = side.branch("bay-" + x, "十字纱窗")
      bay.box("apron", "cedar", [x, 11, z], [x + 6, 12, z])
      bay.box("lintel", "elm", [x, 19, z], [x + 6, 20, z])
      for (const edge of [0, 6]) bay.box("trim-" + edge, "oak", [x + edge, 13, z], [x + edge, 18, z])
      bay.box("glass", "warmGlass", [x + 1, 13, z], [x + 5, 18, z])
      bay.box("jamb", "beam", [x + 3, 13, z + d], [x + 3, 18, z + d])
      bay.box("cross", "beam", [x, 16, z + d], [x + 6, 16, z + d])
      bay.box("drip", "honey", [x, 12, z + d], [x + 6, 12, z + d])
      bay.box("strip", "brass", [x, 19, z + d], [x + 6, 19, z + d])
      for (const i of [1, 5]) bay.box("pin-" + i, "gilt", [x + i, 11, z + d])
    }
    side.box("transom", "honey", [2, 12, z], [23, 12, z])
    side.box("valance", "bronze", [2, 20, z], [23, 20, z])
    side.line("brace-a", "brass", [[2.5, 17.5, z + 0.5], [6.5, 21.5, z + 0.5]])
    side.line("brace-b", "brass", [[19.5, 21.5, z + 0.5], [24.5, 17.5, z + 0.5]])
    for (const x of [-17, -8, 1, 23]) {
      side.line("corbel-" + x, "oak", [[x + 0.5, 18.5, z + 0.5], [x + 0.5, 22.5, 0.5 + d * 17]], 0.76)
      side.box("rivet-" + x, "gilt", [x, 21, d * 16])
    }
  }
  g.box("bridge-head", "beam", [-18, 18, -11], [-17, 22, 11])
  for (const d of [-1, 1]) {
    g.box("aft-" + d, "cedar", [-18, 10, d * 4], [-18, 17, d * 11])
    g.box("aft-jamb-" + d, "beam", [-19, 10, d * 3], [-17, 19, d * 3])
    g.box("aft-inlay-" + d, "brass", [-19, 11, d * 4], [-19, 17, d * 4])
    g.box("aft-light-" + d, "warmGlass", [-19, 13, d * 6], [-19, 16, d * 9])
    g.box("aft-mullion-" + d, "bronze", [-20, 15, d * 5], [-20, 15, d * 10])
    g.box("fore-rail-" + d, "cedar", [25, 12, d * 10], [25, 21, d * 11])
  }
  g.box("fore-head", "beam", [25, 21, -11], [25, 22, 11])
  g.box("aft-sill", "gilt", [-19, 17, -3], [-19, 17, 3])
  g.box("aft-seal", "marine", [-19, 18, -2], [-19, 20, 2])
  g.box("aft-sun", "gilt", [-20, 19, 0])
  for (const d of [-1, 1]) {
    g.box("aft-star-" + d, "brass", [-20, 19, d])
    g.box("aft-halo-" + d, "brass", [-20, 19 + d, 0])
  }

  // 窗边的帘是向左收的帆。五道起伏各有单独的针脚。
  for (let k = 0; k < 6; k++) {
    g.line("fold-" + k, (["wool", "rouge", "scarlet"] as const)[k % 3], curve(16, u => [
      1.9 + k * 0.65 + (1.1 + k * 0.8) * (1.61 * u - 0.56) ** 2,
      12.34 + 8 * u, 12.55 + 0.48 * Math.cos(2.6 * k),
    ]), 0.72)
  }
  g.box("tie", "brass", [2, 15, 12], [5, 15, 13])
  g.box("brooch", "gilt", [5, 15, 14])
  g.line("tail", "giltWire", [[5.5, 15.5, 14.5], [6.5, 13.5, 14.5]])
  for (const x of [1, 11, 21]) {
    g.box("crossbar-" + x, "oak", [x, 21, -11], [x, 21, 11])
    g.box("bar-light-" + x, "brass", [x, 20, -11], [x, 20, 11])
  }
  for (const [x, z] of [[-12, -2], [-12, 2], [13, -8], [20, 9]]) {
    const lamp = g.branch("lamp-" + x + "-" + z, "茶灯")
    lamp.box("chain", "giltWire", [x, 19, z], [x, 24, z])
    lamp.box("light", "ochre", [x, 17, z], [x, 18, z])
    lamp.box("hood", "bronze", [x - 1, 19, z], [x + 1, 19, z])
    lamp.box("base", "brass", [x, 16, z])
  }
  library(g.branch("shelves", "候鸟书架"))
  hearth(g.branch("hearth", "留灯的炉火"))
}

function library(g: Timber) {
  const tones = ["lapis", "rouge", "vanilla", "elm", "marine", "bloom", "oak", "wool", "honey"] as const
  for (const [i, x] of [-15, -8, -1].entries()) {
    const s = g.branch("alcove-" + i, "小书格")
    s.box("back", "beam", [x, 10, 8], [x + 6, 16, 9])
    s.box("top", "elm", [x, 16, 7], [x + 6, 16, 9])
    s.box("side", "cedar", [x, 10, 7], [x, 16, 7])
    for (let k = 0; k < 2; k++) {
      const y = 10 + 3 * k
      s.box("shelf-" + k, "elm", [x + 1, y, 7], [x + 6, y, 7])
      for (let b = 1; b <= 6; b++) {
        const h = (b + 2 * i + k) % 4 ? 2 : 1
        s.box("book-" + k + "-" + b, tones[(i * 7 + b * 5 + 3 * k) % tones.length], [x + b, y + 1, 7], [x + b, y + h, 7])
      }
    }
    s.box("holder", "brass", [x + 3, 17, 8])
    s.box("light", "candle", [x + 3, 18, 8])
  }
  g.box("east", "oak", [6, 10, 7], [6, 16, 9])
  g.box("seat", "wool", [-14, 10, 4], [-2, 10, 5])
  g.box("backrest", "rouge", [-14, 11, 5], [-2, 12, 5])
  g.box("pad", "vanilla", [-12, 11, 4], [-11, 11, 4])
  g.box("throw", "honey", [-3, 11, 4])
}

function hearth(g: Timber) {
  g.box("base", "coal", [-13, 10, -10], [-6, 10, -6])
  g.box("back", "coal", [-12, 11, -10], [-7, 17, -9])
  for (const x of [-12, -7]) g.box("pillar-" + x, "bronze", [x, 11, -8], [x, 14, -7])
  g.box("coal", "amber", [-11, 11, -8], [-8, 11, -7])
  g.box("flame", "ochre", [-10, 12, -8], [-9, 13, -8])
  g.box("wood", "pitch", [-11, 11, -6], [-8, 11, -6])
  g.box("mantel", "elm", [-13, 15, -10], [-6, 15, -6])
  g.box("hood", "joint", [-12, 16, -10], [-7, 17, -8])
  g.box("pipe", "marine", [-10, 18, -10], [-9, 28, -9])
  g.box("rim", "brass", [-11, 29, -11], [-8, 29, -8])
  g.box("kettle", "gilt", [-8, 16, -7])
  g.box("shelf", "oak", [-3, 10, -10], [3, 10, -8])
  g.box("quilt", "wool", [-2, 11, -10], [3, 11, -8])
  g.box("pillow", "vanilla", [-3, 11, -10], [-2, 11, -8])
  g.box("blanket", "rouge", [0, 11, -10], [2, 11, -8])
}
