import { curve, type Timber } from "./wood.ts"

// 舷缘、龙骨、甲板取同一组站线，船尖在日出这一头。屋底留空，能从铜骨下看见撑梁。
function beam(x: number) {
  if (x < -19) return 16 - 0.52 * (-19 - x) ** 1.28
  if (x > 24) return 16 - 0.68 * (x - 24) ** 1.5
  return 16
}
function bottom(x: number) {
  return 1 + 0.0073 * (x + 1) ** 2
}

export function hull(root: Timber) {
  const g = root.branch("keel", "托起屋子的船底")
  for (let x = -24; x <= 29; x++) {
    const edge = Math.round(beam(x))
    if (x === -24) {
      for (const d of [-1, 1]) g.box("dock-edge-" + d, "elm", [x, 8, 5 * d], [x, 9, edge * d])
    } else {
      g.box("deck-" + x, x % 4 === 0 ? "elm" : "cedar", [x, 8, -edge], [x, 9, edge])
    }
    const floor = Math.round(bottom(x))
    g.box("spine-" + x, "beam", [x, floor, -1], [x, 7, 1])
    g.box("strip-" + x, "bronze", [x, floor - 1, 0])
  }
  for (const d of [-1, 1]) {
    const side = g.branch(d < 0 ? "port" : "starboard", "舷边")
    for (const [id, color, h, dr] of [
      ["brace", "beam", 7.78, 0], ["belt", "brass", 8.51, 0.67], ["lip", "gilt", 9.51, 1],
    ] as const) {
      side.line(id, color, curve(45, u => {
        const x = -24 + u * 53
        return [x + 0.5, h, 0.5 + (beam(x) + dr) * d]
      }), id === "brace" ? 1.06 : 0)
    }
    for (let x = -22; x <= 28; x += 5) {
      const w = beam(x), b = bottom(x), t = x + 0.5
      side.line("rib-" + x, "oak", curve(16, u => [t, b + (8.5 - b) * (1 - Math.cos(u * Math.PI / 2)), 0.5 + d * w * u]), 0.88)
      side.line("wear-" + x, "brass", curve(12, u => [t, b - 0.76 + (8.5 - b) * (1 - Math.cos(u * Math.PI / 2)), 0.5 + d * w * u]))
      side.box("nail-" + x, "joint", [x, 8, d * Math.round(w + 1)])
    }
    side.line("strake", "bronze", curve(40, u => {
      const x = -23 + 51 * u
      return [x + 0.5, bottom(x) * 0.63 + 2.85, 0.5 + d * beam(x) * 0.61]
    }), 0.9)
  }
  for (const x of [-11, 0, 11])
    g.box("tie-" + x, "beam", [x, 7, -15], [x + 1, 8, 15])

  // 转接平台在 x = -32，地板为 y = 5；四级台阶总升四格。
  const landing = root.branch("arrival", "月牙伸来的登船口")
  landing.box("dock", "oak", [-32, 4, -4], [-27, 5, 4])
  landing.box("inlay", "honey", [-32, 5, -2], [-27, 5, 2])
  for (let n = 0; n < 4; n++) {
    const x = -26 + n
    landing.box("riser-" + n, "elm", [x, 5, -4], [x, 6 + n, 4])
    landing.box("tread-" + n, n % 2 ? "honey" : "cedar", [x, 6 + n, -2], [x, 6 + n, 2])
  }
  for (const d of [-1, 1]) {
    const z = d * 4
    landing.box("post-" + d, "beam", [-31, 4, z], [-31, 9, z])
    landing.box("light-" + d, "ochre", [-31, 10, z])
    landing.box("cap-" + d, "bronze", [-31, 11, z])
    landing.line("rail-" + d, "brass", [[-31.5, 8.5, z + 0.5], [-26.5, 8.5, z + 0.5], [-22.5, 12.5, z + 0.5], [-17.5, 12.5, z + 0.5]])
    landing.line("gusset-" + d, "bronze", [[-30.5, 4.5, z + 0.5], [-22.5, 2.5, z + 0.5], [-18.5, 6.5, z + 0.5]])
  }
  gallery(root.branch("deck", "看云的窄廊"))
}

function gallery(g: Timber) {
  for (const d of [-1, 1]) {
    const side = g.branch(d < 0 ? "night" : "morning", "铜扶手")
    const z = 16 * d
    for (let x = -19; x <= 21; x += 5) {
      side.box("post-" + x, "oak", [x, 9, z], [x, 11, z])
      side.box("cap-" + x, "gilt", [x, 12, z])
      if (x < 21) {
        side.box("bar-" + x, "bronze", [x + 1, 12, z], [x + 4, 12, z])
        side.line("stay-" + x, "brass", [[x + 0.5, 11.5, z + 0.5], [x + 2.5, 10.5, z + 0.5], [x + 5.5, 11.5, z + 0.5]])
      }
    }
    side.line("turn", "bronze", [[21.5, 12.5, z + 0.5], [24.5, 12.5, z + 0.5], [29.5, 12.5, 0.5 + d * 8]])
    side.box("stem", "brass", [29, 9, d * 8], [29, 12, d * 8])
  }
  g.box("nose", "oak", [29, 9, -8], [29, 10, 8])
  g.box("nose-edge", "brass", [29, 11, -8], [29, 11, 8])
  // 靠窗的前半部是高两步的暖室，船尾书房与甲板齐平。
  g.box("step", "honey", [7, 10, -10], [7, 10, 10])
  g.box("platform", "oak", [8, 10, -11], [25, 11, 11])
  for (let z = -10; z <= 10; z++)
    g.box("board-" + z, z % 3 === 0 ? "honey" : "elm", [8, 11, z], [24, 11, z])
}
