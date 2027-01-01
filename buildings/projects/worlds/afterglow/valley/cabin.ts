import type { Part, Point } from "astra-canvas"
import { Joinery, grain, seq, tau } from "@/shared/lib/joinery.ts"

/** 房内低台抬一格，坐垫顶面正好保留旧窗的 Y=117。 */
function upholstery(j: Joinery): void {
  for (let x = -5; x <= 5; x++) for (let z = -10; z <= -2; z++) {
    const outer = Math.max(Math.abs(x) - 4, Math.abs(z + 6) - 3)
    const stitch = Math.abs(x) + Math.abs(z + 6)
    const fill = outer > 0 ? "ivory" : outer === 0 ? "copperRed" :
      stitch === 3 ? "brocade" : stitch < 2 ? "ivory" : "velvet"
    j.span("rug-" + x + "-" + z, fill, x, 0, z)
  }
  j.span("couch", "copperRed", -3, 1, -5, 2, 1, -3)
  j.span("back", "velvet", -3, 2, -5, 2, 3, -5)
  for (const x of [-3, 2]) {
    j.span("arm-" + x, "oak", x, 2, -4, x, 2, -3)
    j.span("piping-" + x, "brocade", x, 3, -5)
  }
  for (const x of [-1, 0]) {
    j.span("seat-" + x, x < 0 ? "bluebell" : "brocade", x, 1, -4)
    j.span("pillow-" + x, x < 0 ? "ivory" : "velvet", x, 2, -5)
  }
  // 把两杯茶分别放在扶手外侧，让两条视线从同一张长椅上望出去。
  for (const x of [-4, 3]) {
    j.span("tray-" + x, "ashwood", x, 1, -4, x, 1, -3)
    j.span("mug-" + x, x < 0 ? "tealMug" : "whiteMug", x, 2, -3)
    j.span("postcard-" + x, "postcard", x, 2, -4)
  }
}

/** 炉火、炉边的柴架和木板上方的烟道连成一线，隔着露台也能看见橘光。 */
function fireplace(j: Joinery): void {
  j.span("stone", "brick", -8, 0, -7, -6, 5, -3)
  j.span("grate", "iron", -7, 1, -6, -6, 3, -4)
  j.span("opening", "air", -6, 2, -6, -6, 3, -4)
  j.span("fire", "fire", -6, 1, -5)
  j.span("ember", "amber", -7, 2, -5, -7, 3, -5)
  for (const z of [-4, -6]) {
    j.span("coals-" + z, "coalStar", -6, 1, z)
    j.span("log-" + z, "oak", -6, 2, z)
    j.span("sconce-" + z, "amber", -6, 5, z)
  }
  j.span("ledge", "ashwood", -7, 4, -7, -5, 4, -3)
  j.span("kettle", "kettle", -5, 5, -5)
  j.span("cowl", "gold", -6, 5, -5)
  j.span("stack", "brick", -8, 6, -6, -6, 16, -4)
  for (const y of [12, 15, 17]) j.span("collar-" + y, "oak", -8, y, -6, -6, y, -4)
  j.span("hood", "night", -8, 18, -6, -6, 18, -4)
  j.span("vent", "ink", -7, 18, -5)
  for (let k = 0; k < 58; k++) {
    const t = grain(k, 252)
    const stream = t * 10
    const drift = 1 + t * 3
    const here: Point = [
      -6.5 + t * t * 13 + (grain(k, 19) - .5) * drift,
      19.2 + stream + (grain(k, 31) - .5) * drift,
      -4.5 + t * t * 5 + (grain(k, 53) - .5) * drift,
    ]
    j.box("puff-" + k, "smoke", here, [1.18, 1.22, 1.17])
  }
  for (let y = 1; y < 4; y++) for (let z = -10; z <= -8; z++) {
    const fill = y === 3 && z < -8 ? "air" : (z + y) % 2 ? "ashwood" : "umber"
    j.span("log-rack-" + y + "-" + z, fill, -7, y, z, -6, y, z)
  }
}

/** 圣诞树上有一圈旋转的小灯，房间背后的书墙把暖光挡在雪里。 */
function shelves(j: Joinery): void {
  const spines = ["wine", "brocade", "ivory", "jade", "cherry", "bluebell", "oak", "gold"]
  j.span("frame", "oak", -7, 1, -12, 2, 6, -11)
  for (let x = -6; x <= 1; x++) for (const y of [2, 3, 5]) {
    const key = "book-" + x + "-" + y
    j.span(key, spines[Math.floor(grain(x, y, 12) * spines.length)], x, y, -11)
  }
  j.span("desk", "ashwood", -4, 1, -10, 0, 1, -9)
  j.span("lamp", "amber", -4, 2, -10)
  j.span("notes", "postcard", -3, 2, -9, -2, 2, -9)
  j.span("inkwell", "kettle", -1, 2, -10)
  j.span("tree-pot", "brick", 5, 1, -9)
  j.span("tree-stem", "oak", 5, 2, -9, 5, 6, -9)
  for (let y = 2; y <= 6; y++) {
    const r = 2.4 - .36 * (y - 2)
    j.cylinder("spruce-" + y, y % 2 ? "foliage" : "laurel", [5.5, y + .5, -8.5], r, 1)
    for (let k = 0; k < 3; k++) {
      const alpha = tau * k / 3 + y * 1.65
      const lamp = [5.5 + r * Math.cos(alpha), y + .5, -8.5 + r * Math.sin(alpha)] as const
      j.box("bead-" + y + "-" + k, ["gold", "lacquer", "amber"][k], lamp, [1.05, 1, 1.05])
    }
  }
  j.span("star", "flame", 5, 6, -9)
}

function roof(j: Joinery): void {
  for (let x = -11; x <= 12; x++) {
    const rise = Math.floor(Math.abs(x - .5) * .8)
    const y = 17 - rise
    j.span("slate-" + x, "oak", x, y - 1, -15, x, y, 2)
    j.span("brass-" + x, "gold", x, y - 1, 2)
    j.span("snow-" + x, "powder", x, y + 1, -15, x, y + 1, 2)
    if (Math.abs(x) <= 8) {
      j.span("gable-" + x, "umber", x, 7, 0, x, y - 1, 0)
      j.span("gable-back-" + x, "umber", x, 7, -13, x, y - 1, -13)
    }
    if (grain(x, 11) > .54) j.span("icicle-" + x, "frost", x, y, 3, x, y - 1, 3)
  }
  for (const x of [-5, -2, 1, 4, 7]) {
    j.span("girt-" + x, "keel", x, 8, 0, x, 15 - Math.floor(Math.abs(x) * .8), 0)
    if (x < 7) {
      j.span("light-" + x, "amber", x + 1, 8, 0, x + 2, 9, 0)
      j.span("brace-" + x, "oak", x + 1, 10, 0, x + 2, 10, 0)
    }
  }
  j.span("truss", "oak", -8, 7, 0, 8, 7, 0)
  j.span("peak", "gold", 0, 11, 1, 0, 15, 1)
  j.span("halo", "gold", -2, 13, 1, 2, 13, 1)
  j.span("lamp", "flame", 0, 13, 1)
  j.span("finial", "copper", 0, 18, 1, 0, 20, 1)
  j.span("bell", "amber", 0, 21, 1)
}

function garland(j: Joinery): void {
  for (let n = 0; n < 2; n++) {
    const cord = seq(15, t => [-8 + 8 * n + 8 * t, 8.6 - 1.8 * Math.sin(Math.PI * t), 1.5] as Point)
    j.line("wire-" + n, "laurel", cord, .9)
    for (const i of [3, 8, 12]) {
      const [x, y, z] = cord[i]
      j.box("bulb-" + n + "-" + i, i === 8 ? "amber" : "lacquer", [x, y, z], [1.1, 1.1, 1.1])
    }
  }
  for (const x of [-9, 9]) {
    j.span("stem-" + x, "bronze", x, 6, 1, x, 8, 1)
    j.span("lamp-" + x, "flame", x, 5, 1)
    j.span("foot-" + x, "gold", x, 4, 1)
  }
}

/** 铜铃挂在两侧的挑杆上。窗帘只遮住对侧的铃，得换到邻座才看得全。 */
function chimes(j: Joinery): void {
  for (const side of [-1, 1]) {
    const x = side > 0 ? 11 : -12
    const bell = j.group(side > 0 ? "blue" : "red")
    bell.line("brace", "oak", [[side * 8 + .5, 8.5, .5], [x + .5, 10.5, 3.5], [x + .5, 10.5, 10.5]])
    bell.line("stay", "gold", [[side * 5 + .5, 13.5, 1.5], [x + .5, 10.5, 10.5]])
    bell.span("chain", "brassRail", x, 7, 10, x, 9, 10)
    bell.span("cap", "gold", x, 6, 10)
    bell.span("light", side === 1 ? "trace" : "coalStar", x, 5, 10)
    bell.span("pendant", "brassRail", x, 4, 10)
  }
}

export function cabin(): Part {
  const j = new Joinery()
  const wall = j.group("lodge", { translate: [28, 115, -157] }, "留灯 · 待到天亮")
  wall.span("base", "rock1", -9, -2, -14, 10, -1, 2)
  wall.span("floor", "umber", -8, 0, -13, 9, 0, 0)
  wall.span("ceiling", "ashwood", -8, 7, -13, 9, 7, 0)
  wall.span("front", "umber", -8, 1, 0, 9, 6, 0)
  wall.span("rear", "umber", -8, 1, -13, 9, 6, -13)
  for (const x of [-8, 9]) {
    wall.span("wall-" + x, "umber", x, 1, -13, x, 6, 0)
    for (const z of [-13, -9, -5, -1]) wall.span("post-" + x + "-" + z, "keel", x, 1, z, x, 6, z)
    wall.span("side-glass-" + x, "clear", x, 2, -11, x, 4, -10)
  }
  wall.span("window", "clear", -4, 1, 0, 4, 5, 0)
  wall.span("door", "air", 9, 1, -5, 9, 4, -3)
  wall.span("door-beam", "keel", 9, 5, -5, 9, 5, -3)
  wall.span("porch", "umber", 10, 0, -6, 12, 0, -2)
  wall.span("sill", "oak", -5, 0, 0, 5, 0, 0)
  wall.span("lintel", "keel", -8, 6, 0, 9, 6, 0)
  for (const x of [-5, 5]) {
    wall.span("frame-" + x, "keel", x, 1, 0, x, 6, 0)
    wall.span("drape-" + x, "velvet", x, 1, -1, x, 6, -1)
    wall.span("loop-" + x, "brocade", x, 2, -1)
    wall.span("drawn-" + x, "copperRed", x - Math.sign(x), 4, -1, x - Math.sign(x), 6, -1)
    wall.span("fold-" + x, "velvet", x - Math.sign(x), 1, -1, x - Math.sign(x), 3, -1)
    wall.span("tie-" + x, "brocade", x - Math.sign(x), 2, -1)
    wall.span("outpost-" + x, "keel", x + Math.sign(x) * 3, 0, 1, x + Math.sign(x) * 3, 8, 1)
    wall.span("box-" + x, "ashwood", x + Math.sign(x), 1, 1, x + Math.sign(x) * 2, 1, 1)
    for (const k of [1, 2]) wall.span("sprig-" + x + "-" + k, k === 1 ? "laurel" : "ruby", x + Math.sign(x) * k, 2, 1)
  }
  for (const z of [-2, -7, -12]) wall.span("rafter-" + z, "oak", -8, 6, z, 9, 6, z)
  for (const x of [-5, 3]) {
    wall.span("chain-" + x, "brassRail", x, 5, -7)
    wall.span("lantern-" + x, "amber", x, 4, -7)
  }
  wall.span("tie-side", "velvet", 3, 1, -1, 3, 6, -1)
  wall.span("sash", "brocade", 3, 2, -1)
  chimes(wall.group("chimes"))
  roof(wall.group("gable"))
  garland(wall.group("snow"))
  upholstery(wall.group("tea"))
  shelves(wall.group("library"))
  fireplace(wall.group("chimney"))
  return j.parts[0]
}
