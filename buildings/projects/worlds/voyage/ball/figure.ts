import type { Point, Palette } from "astra-canvas"
import { Joinery, swatch, paints, offset, seq } from "../craft.ts"

export const ballCenter: Point = [21.5, 36.5, 2.5]
export const palette: Palette = {
  ...paints("heart", "lacquer"),
  tan: swatch("落日下的皮肤", "#e89d65", 0.1),
  peach: swatch("脸颊", "#ffbc86", 0.07),
  glow: swatch("耳尖光", "#ffda9d", 0.08),
  rose: swatch("红晕", "#d97953", 0.07),
  umbra: swatch("暗面", "#b96543", 0.06),
  hair: swatch("短发", "#573328", 0.17),
  root: swatch("枣褐", "#382226", 0.14),
  chestnut: swatch("栗子壳", "#85432d", 0.12),
  amber: swatch("蜜蜡", "#af6637", 0.12),
  iris: swatch("眼睛", "#251d29", 0.02),
  wine: swatch("栀子红暗边", "#a5222e", 0.1),
  flash: swatch("阳光", "#fff7c6", 0, undefined, 0.55),
  knit: swatch("奶黄色针织衫", "#ffedbf", 0.16),
  rib: swatch("罗纹袖口", "#efb96e", 0.12),
  gold: swatch("细线", "#d7924e", 0.12),
  fold: swatch("衣褶", "#dcaa75", 0.17),
  milk: swatch("迎光", "#fff9dc", 0.13),
  cord: swatch("灯芯绒", "#995128", 0.18),
  shorts: swatch("赤陶短裤", "#703922", 0.17),
  edge: swatch("折边", "#bf7740", 0.14),
  sole: swatch("生胶鞋底", "#3b2930", 0.2),
  slate: swatch("鞋面", "#364961", 0.2),
  sock: swatch("海盐蓝", "#9cc0c4", 0.12),
  silk: swatch("茜红羊毛", "#de2821", 0.14),
  vermilion: swatch("夕阳映红", "#ff502a", 0.11),
  rim: swatch("绣边", "#ffbe66", 0.06, undefined, 0.08),
  ruby: swatch("朱漆反光", "#ff5424", 0.08, undefined, 0.31),
}

const { sin, cos, atan2, hypot } = Math
const d = 180 / Math.PI
const sub = ([x, y, z]: Point, [a, b, c]: Point): Point => [x - a, y - b, z - c]
const mix = (a: Point, b: Point, t: number): Point =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
function taper(p: Joinery, id: string, fill: string, a: Point, b: Point, lo: number, hi = lo) {
  const [x, y, z] = sub(b, a)
  const direction: Point = [atan2(hypot(x, z), y) * d, atan2(x, z) * d, 0]
  const height = hypot(x, y, z)
  p.cylinder(id, fill, [0, 0, 0], lo, height, hi, { translate: mix(a, b, 0.5), rotate: direction })
}

/** 两膝离开同一水平线，右踝跟着投球手转，前脚掌仍落在原点附近。 */
export function stance(p: Joinery) {
  const legs = [
    { id: "back", hip: [-1.68, 13.27, 1.35], knee: [-4.53, 7.56, 2.24], heel: [-9.29, 3.57, 2.4], cuffs: "cord" },
    { id: "lead", hip: [0.11, 13.03, -1.52], knee: [5.33, 9.48, -2.47], heel: [6.69, 2.36, -2.73], cuffs: "shorts" },
  ] as const
  for (const { id, hip, knee, heel, cuffs } of legs) {
    const leg = p.group(id)
    const lead = id === "lead"
    const skin = lead ? "tan" : "peach"
    const cut = mix(hip, knee, 0.72)
    taper(leg, "thigh", skin, hip, knee, 1.89, 1.28)
    leg.oval("knee", skin, knee, [1.42, 1.4, 1.3])
    const midway = mix(knee, heel, 0.49)
    taper(leg, "calf", skin, knee, midway, 1.32, 1.21)
    taper(leg, "ankle", skin, midway, heel, 1.22, 0.93)
    taper(leg, "fabric", cuffs, hip, cut, 2.27, 2.18)
    leg.oval("seat", cuffs, hip, [2.25, 2.24, 2.28])
    taper(leg, "cuff", "edge", mix(hip, knee, 0.55), cut, 2.29)
    taper(leg, "sock", "milk", mix(knee, heel, 0.45), heel, 1.31, 1.13)
    taper(leg, "stripe", "sock", mix(knee, heel, 0.51), mix(knee, heel, 0.67), 1.36)
  }
  const stride = p.group("shoes")
  stride.oval("front", "slate", [7.38, 1.66, -2.4], [2.56, 1.38, 1.58])
  stride.oval("toe", "milk", [9.33, 1.32, -2.4], [1.2, 0.96, 1.45])
  stride.oval("front-sole", "sole", [7.69, 0.58, -2.4], [3.11, 0.77, 1.66])
  stride.line("lace", "gold", [[7.51, 2.57, -2.56], [8.36, 2.34, -1.48]], 0.71)
  stride.line("patch", "heart", [[6.14, 1.6, -1.34], [7.61, 1.68, -1.09]], 0.63)
  stride.line("heel", "slate", [[-9.59, 3.49, 2.36], [-7.15, 1.81, 2.32]], 1.47)
  stride.oval("back-toe", "milk", [-6.77, 1.35, 2.48], [1.36, 1.09, 1.36])
  taper(stride, "back-sole", "sole", [-10.74, 2.88, 2.45], [-6.97, 0.28, 2.45], 1.08)
  stride.oval("push", "sole", [-6.79, 0.52, 2.49], [1.49, 0.72, 1.36])
  stride.line("heel-stripe", "heart", [[-10.39, 3.12, 3.33], [-9.71, 3.56, 3.58]], 0.68)
  stride.line("back-lace", "gold", [[-8.45, 3.46, 2.41], [-7.61, 2.93, 3.43]], 0.7)
}

const hip: Point = [-0.91, 13.26, 0]
const chest: Point = [1.06, 19.31, 0]
const shoulder: Point = [1.49, 20.39, 0]
export function sweater(p: Joinery) {
  const shirt = p.group("sweater")
  shirt.oval("seat", "shorts", hip, [2.54, 2.12, 3.45])
  taper(shirt, "hem", "fold", hip, mix(hip, chest, 0.28), 3.21, 3.55)
  taper(shirt, "welt", "rib", mix(hip, chest, 0.06), mix(hip, chest, 0.24), 3.27, 3.59)
  taper(shirt, "pullover", "knit", mix(hip, chest, 0.26), chest, 3.69, 3.37)
  shirt.oval("chest", "knit", chest, [3.32, 3.24, 3.64])
  shirt.oval("yoke", "milk", shoulder, [2.77, 2.1, 3.54])
  shirt.oval("loose", "knit", [0.15, 15.9, 0], [3.61, 2.3, 3.82])
  shirt.line("catchlight", "milk", [[2.08, 15.6, 2.56], [3.26, 17.37, 2.17], [4.22, 19.72, 1.32]], 0.69)
  shirt.line("shadow", "fold", [[-2.52, 16.44, 1.75], [-0.81, 17.29, 3.37]], 0.63)
  shirt.line("small-crease", "fold", [[-1.71, 15.07, 3.18], [0.15, 15.96, 3.39]], 0.54)
  shirt.line("neck", "tan", [[1.37, 21.14, 0], [2.07, 24.8, 0.14]], 1.59)
}

export function trailArm(p: Joinery) {
  const arm = p.group("balance")
  const base: Point = [0.92, 20.05, -2.32]
  const elbow: Point = [-4.29, 15.83, -3.74], wrist: Point = [-9.28, 13.9, -3.54]
  arm.oval("sleeve", "knit", base, [1.85, 2, 1.96])
  taper(arm, "upper", "knit", base, elbow, 1.85, 1.58)
  arm.oval("bend", "fold", elbow, [1.64, 1.64, 1.59])
  taper(arm, "forearm", "tan", elbow, wrist, 1.12, 0.9)
  taper(arm, "cuff", "rib", elbow, mix(elbow, wrist, 0.25), 1.61)
  arm.oval("hand", "tan", [-9.78, 13.67, -3.51], [1.15, 0.97, 0.86])
  arm.line("tip", "peach", [[-9.73, 13.69, -3.54], [-11.62, 12.79, -3.65]], 0.76)
  arm.line("thumb", "tan", [[-10.22, 13.87, -3.64], [-11.58, 14.26, -3.45]], 0.57)
}

export function castArm(p: Joinery) {
  const arm = p.group("cast")
  const pivot: Point = [1.07, 20.01, 2.5], elbow: Point = [7.78, 21.79, 3.18], wrist: Point = [11.84, 27.36, 3.03]
  arm.oval("shoulder", "milk", pivot, [2.01, 2.08, 1.9])
  taper(arm, "upper", "knit", pivot, elbow, 1.99, 1.58)
  arm.oval("elbow", "knit", elbow, [1.64, 1.52, 1.64])
  arm.line("pleat", "milk", [[1.53, 20.57, 4.02], [4.63, 21.17, 4.47], [6.61, 21.75, 4.51]], 0.69)
  taper(arm, "forearm", "peach", elbow, wrist, 1.39, 0.89)
  taper(arm, "cuff", "rib", mix(elbow, wrist, 0.03), mix(elbow, wrist, 0.33), 1.75, 1.63)
  taper(arm, "seam", "milk", mix(elbow, wrist, 0.03), mix(elbow, wrist, 0.17), 1.87)
  arm.line("palm", "peach", [wrist, [13.4, 29.08, 2.7]], 1.12)
  arm.line("thumb", "tan", [[12.34, 28.63, 3.73], [12.31, 30.36, 3.65]], 0.64)
  arm.line("finger", "glow", [[13.31, 29.29, 2.54], [14.52, 30.45, 2.49], [15.72, 31.45, 2.5]], 0.66)
  arm.line("middle", "peach", [[13.29, 28.74, 2.49], [14.44, 29.34, 2.55], [15.99, 28.73, 2.63]], 0.64)
  arm.line("ring", "tan", [[13.38, 28.59, 2.47], [14.67, 28.27, 3.13]], 0.59)
}

/** 正面的法线朝 +X 略偏 +Z，微微抬头。头发、眼睛与耳朵均在颅骨的同一坐标系中雕刻。 */
export function face(p: Joinery) {
  const head = p.group("head", { translate: [1.9, 26.01, 0.03], rotate: [0, -23, 21] })
  head.oval("skull", "peach", [0.15, 0, 0], [3.3, 3.46, 3.15])
  head.oval("jaw", "peach", [1.32, -1.46, 0], [2, 1.73, 2.35])
  head.oval("chin", "peach", [2.08, -2.14, 0], [1.13, 1.04, 1.42])
  head.oval("nose", "glow", [3.41, -0.37, 0], [0.67, 0.72, 0.67])
  head.line("smile", "umbra", [[3.05, -1.35, -0.84], [3.38, -1.79, 0], [3.09, -1.44, 0.88]], 0.23)
  const curls = head.group("hair")
  curls.oval("back", "root", [-1.07, 0.35, 0], [3.16, 3.5, 3.48])
  curls.oval("crown", "hair", [-0.52, 1.69, 0.02], [3.95, 2.55, 3.62])
  curls.oval("sweep", "chestnut", [1.39, 2.75, -0.3], [2.5, 1.51, 2.59])
  curls.line("cowlick", "hair", [[0.43, 3.26, 0.45], [-0.5, 4.3, 0.48], [-2.34, 4.86, -0.34]], 0.7)
  curls.line("curl", "amber", [[0.36, 3.56, 1.17], [1.67, 3.74, 0.69], [3.39, 3.35, 0.41]], 0.66)
  curls.line("back-tuft", "hair", [[-2.15, 2.22, 0.14], [-3.72, 1.48, 0.57], [-4.75, 1.66, 0.28]], 0.79)
  curls.line("last-lock", "chestnut", [[-2.85, 0.96, 1.22], [-4.21, -0.2, 0.65]], 0.73)
  for (const side of [-1, 1]) {
    const c = head.group(side > 0 ? "near" : "far")
    const v = (x: number, y: number, z: number): Point => [x, y, z * side]
    c.oval("side", "hair", v(0.22, 1.31, 2.36), [2.42, 1.74, 1.49])
    c.line("fringe", "hair", [v(2.32, 2.06, 1.4), v(3.38, 1.68, 0.76)], 0.71)
    c.line("tuft", "chestnut", [v(0.08, 2.41, 2.81), v(1.76, 1.57, 3.01)], 0.85)
    c.line("lock", "hair", [v(0.85, 1.31, 3.01), v(1.31, -0.6, 2.97)], 0.63)
    c.oval("ear", "tan", v(-0.06, -0.81, 3.11), [0.88, 1.14, 0.68])
    c.oval("brow", "peach", v(2.58, 0.46, 1.52), [0.75, 0.86, 0.77])
    c.oval("eye", "iris", v(2.88, 0.1, 1.51), [0.58, 0.72, 0.61])
    c.oval("cheek", "rose", v(2.15, -0.86, 1.78), [0.56, 0.65, 0.53])
  }
}

export function wind(p: Joinery) {
  const scarf = p.group("ribbon")
  scarf.oval("under", "wine", [1.3, 21.91, 0.01], [2.93, 1.44, 2.77])
  scarf.oval("fold", "silk", [1.32, 22.67, 0.11], [2.74, 1.29, 2.91])
  scarf.oval("knot", "lacquer", [-1.14, 22.06, 1.56], [1.56, 1.48, 1.33])
  scarf.line("seam", "vermilion", [[-0.43, 22.54, 2.51], [1.74, 22.81, 2.92], [3.51, 22.65, 1.65]], 0.61)
  // 两条薄面沿相反方向翻出一小角，红围巾翘起的厚度恰好够一格。
  for (const long of [true, false]) {
    const origin: Point = [-1.2, 22.14, 0.72]
    const f = (t: number, v: number) => {
      const a = 6.1 * t + (long ? 0.3 : 2.8)
      const x = -(long ? 19.4 : 15.35) * t + v * 0.52 * t
      const y = (long ? 5.16 : -4.06) * t + t ** 0.77 * (long ? 1.92 : 1.34) * sin(a)
      const z = t * (long ? 0.98 : -1.72) + 1.08 * sin(a * 1.3) * t
      return offset(origin, [x, y + v * (0.8 + 0.26 * cos(a)), z + v * sin(a) * 0.48])
    }
    const path = (v: number) => seq(28, t => f(t, v))
    if (long) {
      scarf.strip("sail", "silk", path(-1), path(1))
      scarf.line("edge", "vermilion", path(0.92), 0.48)
      scarf.line("stitch", "rim", [f(0.887, 0.94), f(0.905, -0.86)], 0.69)
    } else {
      scarf.strip("tail", "lacquer", path(-0.87), path(0.73))
      scarf.line("tape", "wine", path(-0.87), 0.44)
    }
  }
}

export function ball(p: Joinery) {
  const globe = p.group("red")
  globe.oval("leather", "heart", ballCenter, [2.48, 2.48, 2.48])
  globe.oval("shade", "lacquer", [21.21, 35.87, 2.29], [2.31, 1.99, 2.29])
  globe.oval("mid", "heart", [21.58, 36.98, 2.56], [2.33, 1.96, 2.31])
  globe.oval("light", "ruby", [22.03, 37.55, 3.23], [1.73, 1.18, 1.52])
  globe.oval("spark", "flash", [22.52, 37.52, 4.12], [0.63, 0.61, 0.72])
}
