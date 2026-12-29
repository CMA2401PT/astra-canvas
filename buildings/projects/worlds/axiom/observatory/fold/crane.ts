import type { Node, Point } from "astra-canvas"
import { blend, face, gem, part, stitch } from "./shape.ts"

// 局部 +Z 指向喙，+X 沿翼展。两侧共用胸骨和折尖，分纸面用不同的明度。
export function crane(
  id: string,
  name: string,
  translate: Point,
  scale: number,
  turn: number,
  roll: number,
  spread: number,
): Node {
  const hero = scale >= 0.9
  const accent = scale < 0.27 ? "glass" : scale < 0.34 ? "jade" : "foil"
  const pieces: Node[] = []
  const brow: Point = [0, 15.4, 15.9],
    chin: Point = [0, 11.9, 17.4]
  const beak: Point = [0, 9.3, 25.6],
    tail: Point = [0, 11.8, -25.4]
  const nose: Point = [0, 0.15, 7.4],
    nape: Point = [0, 3.1, 3.5],
    throat: Point = [0, -2.8, 4.1]
  const breast: Point = [0, -5, 0.2],
    apex: Point = [0, 6.3, -0.7],
    back: Point = [0, -0.1, -8.5]
  const rump: Point = [0, 2.2, -4.7]
  for (const side of [-1, 1]) {
    const key = id + (side < 0 ? "-port" : "-starboard")
    const p = (x: number, y: number, z: number): Point => [side * x, y, z]
    const small = side < 0
    const shoulder = p(5, 1.45, 0.3),
      base = p(3.7, -2.3, -0.5)
    const neck = p(2.15, 0.55, 5.4),
      cheek = p(1.41, 15.05, 18.95)
    const quill = p(1.7, -0.8, -6.8)
    // 翼尖略有高低差，在正面仍能同时看到两片折翼和头尾。
    const tip = small ? p(24.1, 22.6 * spread, -3.55) : p(25.6, 17.9 * spread, -0.95)
    const leading = p(8.8, 3.55, 9.75),
      trailing = p(10.6, 1.15, -10.4)
    const ridge = p(12.65, 8.9 * spread, 0.7)
    const folds: Node[] = [
      face(key + "-chest", "paper", nose, shoulder, apex),
      face(key + "-flank", "vellum", back, apex, shoulder),
      face(key + "-keel", "smoke", nose, base, shoulder),
      face(key + "-flute", "shadow", back, shoulder, base),
      face(key + "-belly", hero ? "jade" : "vellum", nose, breast, base),
      face(key + "-rump", "emerald", base, breast, back),

      face(key + "-neck-high", "white", nape, brow, cheek, neck),
      face(key + "-neck-low", "vellum", throat, neck, cheek, chin),
      face(key + "-neck-root", "paper", nape, neck, throat),
      face(key + "-head", "white", brow, cheek, chin),
      face(key + "-bill", hero ? "foil" : "paper", cheek, beak, chin),
      face(key + "-bill-ridge", "paper", brow, beak, cheek),
      face(key + "-tail", "paper", rump, quill, tail),
      face(key + "-tail-low", "smoke", back, tail, quill),

      face(key + "-fan-front", "vellum", nose, leading, shoulder),
      face(key + "-fan-back", "smoke", shoulder, trailing, back),
      face(key + "-shoulder", "foil", shoulder, leading, ridge),
      face(key + "-socket", hero ? "jade" : accent, shoulder, ridge, trailing),
      face(key + "-loft", hero ? (small ? "white" : "paper") : accent, leading, tip, ridge),
      face(key + "-turn", small ? "vellum" : "white", ridge, tip, trailing),
    ]
    if (hero) {
      // 翼前缘向里返折一小片，翼后缘借一条镀银的折痕收尖。
      const tuck = blend(leading, ridge, 0.28),
        fin = blend(trailing, ridge, 0.14)
      folds.push(
        face(key + "-inset", "foil", leading, tuck, tip),
        face(key + "-reverse", "smoke", trailing, fin, tip),
        stitch(key + "-paper-edge", "white", [leading, tip]),
        stitch(key + "-nickel", "foil", [trailing, tip]),
        stitch(key + "-jade", "jade", [shoulder, ridge, tip]),
        stitch(key + "-light", "shine", [blend(shoulder, ridge, 0.4), ridge, blend(ridge, tip, 0.87)]),
        stitch(key + "-heel", "warm", [nose, leading, blend(leading, tip, 0.38)]),
        stitch(key + "-back-edge", "warm", [trailing, blend(trailing, tip, 0.7)]),
        stitch(key + "-underwing", "emerald", [back, base, nose]),
        stitch(key + "-keel-light", "shine", [base, breast]),
        stitch(key + "-neck-fold", "smoke", [neck, cheek]),
        stitch(key + "-beak", "ink", [blend(cheek, beak, 0.45), beak]),
        stitch(key + "-beak-rim", "glass", [blend(chin, beak, 0.64), beak]),
        stitch(key + "-wing-trailing", "emerald", [back, trailing, blend(trailing, tip, 0.94)]),
        stitch(key + "-wing-leading", "jade", [nose, leading, blend(leading, tip, 0.83)]),
        stitch(key + "-throat-edge", "jade", [neck, blend(neck, cheek, 0.19)]),
        stitch(key + "-tail-edge", "emerald", [quill, blend(quill, tail, 0.84)]),
        stitch(key + "-aft-light", "warm", [blend(trailing, tip, 0.29), blend(trailing, tip, 0.57)]),
        stitch(key + "-fore-light", "warm", [blend(leading, tip, 0.39), blend(leading, tip, 0.63)]),
        stitch(key + "-fore-notch", "shine", [blend(leading, tip, 0.88), tip]),
        stitch(key + "-back-light", "shine", [blend(back, trailing, 0.58), trailing]),
        gem(key + "-eye", "night", p(1.61, 14.2, 18.36)),
      )
    }
    if (!hero)
      folds.push(
        stitch(key + "-second-rib", "warm", [ridge, blend(ridge, tip, 0.64)]),
        gem(key + "-touchlight", "shine", base),
      )
    pieces.push(part(key, small ? "左翼" : "右翼", folds))
  }
  pieces.push(
    stitch(id + "-back", hero ? "jade" : "paper", [nape, apex, rump]),
    stitch(id + "-light-tail", "warm", [rump, hero ? blend(rump, tail, 0.82) : tail]),
    stitch(id + "-light-neck", "warm", [nape, brow]),
    gem(id + "-star", "shine", apex),
    stitch(id + "-folded-head", "warm", [chin, blend(chin, beak, 0.5)]),
  )
  if (hero)
    pieces.push(
      stitch(id + "-throat", "shine", [throat, blend(throat, chin, 0.76)]),
      stitch(id + "-tail-fold", "jade", [back, blend(back, tail, 0.67)]),
      stitch(id + "-head-light", "warm", [brow, blend(brow, beak, 0.54)]),
      stitch(id + "-heart", "shine", [breast, blend(breast, nose, 0.55)]),
    )
  return part(id, name, pieces, { translate, scale, rotate: [0, turn, roll] })
}
