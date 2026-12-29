import { defineBuilding, type Node } from "astra-canvas"
import { defaults, housePlan } from "./plan.ts"
import { roof } from "./roof.ts"
import { frame, inns, plaque, shops } from "./frame.ts"

export { housePlan } from "./plan.ts"

export default defineBuilding({
  name: "锦巷 · 民居与茶楼",
  params: defaults,
  normalize(params, seed) {
    // 只校验指定的值。0 和 -1 留给生成器，换种子时仍能改变未锁定的部分。
    const plan = housePlan(seed, params)
    return {
      width: params.width ? plan.width : 0,
      depth: params.depth ? plan.depth : 0,
      floors: params.floors ? plan.floors : 0,
      kind: params.kind < 0 ? -1 : plan.kind,
      tone: params.tone < 0 ? -1 : plan.tone,
      form: params.form < 0 ? -1 : plan.form,
    }
  },
  seed: 37,
  environment: "ink",
  palette: {
    jade: { name: "暗海晶瓦", color: "#305947", pattern: "tile" },
    jadeHalf: { name: "青筒瓦", color: "#416d5a", pattern: "tile", shape: "slab" },
    ridge: { name: "翡翠垂脊", color: "#518d7b", pattern: "tile" },
    slate: { name: "石灰瓦", color: "#44464b", pattern: "tile" },
    slateHalf: { name: "石灰板瓦", color: "#53545a", pattern: "tile", shape: "slab" },
    stone: { name: "石础", color: "#9d9d9a", pattern: "brick" },
    stoneHalf: { name: "石檐", color: "#adaeae", pattern: "brick", shape: "slab" },
    bronze: { name: "赭金", color: "#aa6834", pattern: "metal" },
    bronzeHalf: { name: "赭金小瓦", color: "#bd733e", shape: "slab" },
    gold: { name: "鎏金", color: "#e9b642", pattern: "metal" },
    goldHalf: { name: "脊饰", color: "#e3af62", shape: "slab" },
    tip: { name: "鸱吻", color: "#dbac62", shape: "fence" },
    beam: { name: "梁枋", color: "#502d1b", pattern: "plank" },
    plank: { name: "杉木", color: "#8b592d", pattern: "plank" },
    ebony: { name: "乌木", color: "#32201c", pattern: "plank" },
    cedar: { name: "枫木", color: "#b65b32", pattern: "plank" },
    vermilion: { name: "朱漆", color: "#ac3325" },
    paper: { name: "粉墙", color: "#fff4e2" },
    honey: { name: "黄花梨", color: "#e7bd7a", pattern: "plank" },
    amber: { name: "窗纸", color: "#ffc776", pattern: "glass", opacity: 0.75 },
    screen: { name: "花格扇", color: "#492817", shape: "fence" },
    rail: { name: "朱栏", color: "#9c342b", shape: "fence" },
    cap: { name: "扶手", color: "#794020", shape: "slab" },
    scarlet: { name: "绛锦", color: "#d63522" },
    cloth: { name: "靛绫", color: "#245479" },
    light: { name: "暖光", color: "#fff0a5", glow: 0.68 },
    flame: { name: "纱灯", color: "#ffa128", glow: 0.75 },
    ink: { name: "墨底", color: "#171415" },
    leaf: { name: "花窗", color: "#589141", pattern: "leaf" },
    ladder: { name: "阁梯", color: "#ac743b" },
    counter: { name: "条案", color: "#93522a", shape: "slab" },
    bench: { name: "矮凳", color: "#bb7134", shape: "slab" },
    chest: { name: "木桶", color: "#956329", pattern: "plank" },
    wares: { name: "瓜果", color: "#90a631" },
    pot: { name: "案花", color: "#e85949", shape: "flower" },
    books: { name: "书架", color: "#7a4a30" },
    pillow: { name: "绸枕", color: "#ffe6b3", shape: "slab" },
    bed: { name: "绣被", color: "#b32622", shape: "slab" },
    mat: { name: "织毯", color: "#8a2625", shape: "slab" },
  },
  fills: {
    frame: { name: "柱廊与起居", preview: "paper", apply: frame },
    roof: { name: "歇山屋面", preview: "jade", apply: roof },
    greyRoof: { name: "灰瓦歇山", preview: "slate", apply: roof },
    plaque: { name: "题匾", preview: "ink", apply: plaque },
    lamp: {
      name: "挑灯",
      preview: "scarlet",
      apply({ local: [, y] }) {
        return ["rail", "scarlet", "flame", "scarlet", "screen"][Math.floor(y)]
      },
    },
    pennant: {
      name: "酒幌",
      preview: "cloth",
      apply({ local, params: { tone } }) {
        const u = Math.abs(Math.floor(local[0])),
          y = Math.floor(local[1])
        if (y === 6) return "beam"
        if (u > 1 || (!u && !y)) return
        if (y === 1 || y === 5 || (!u && y === 3)) return "honey"
        return tone ? "scarlet" : "cloth"
      },
    },
  },
  build({ seed, params }) {
    const { levels, wings, roofs, front, tone, kind, sign, pennant, gilded, form } = housePlan(seed, params)
    const parts: Node[] = []
    function box(
      id: string,
      name: string,
      fill: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      params: Record<string, number> = {},
    ) {
      parts.push({
        id,
        name,
        kind: "box",
        fill,
        params,
        center: [0.5, h / 2, 0.5],
        size: [w, h, d],
        transform: { translate: [x, y, z] },
      })
    }
    for (const p of [...levels, ...wings]) {
      const { x, y, z, a, b, h, level, wing } = p
      box(
        wing ? "annex" : "hall-" + level,
        wing ? "偏厦" : "正房 " + (level + 1),
        "frame",
        x,
        y,
        z,
        2 * a + 5,
        h,
        2 * b + 7,
        p,
      )
    }
    for (const { id, ...r } of roofs) {
      box("roof-" + id, "飞檐", tone ? "greyRoof" : "roof", r.x, r.y, r.z, r.a * 2 + 1, r.rise, r.b * 2 + 1, {
        ...r,
        gilded,
      })
    }
    const entrance = form === 2 ? wings[0] : levels[0]
    if (kind) {
      box("sign", (kind === 1 ? shops : inns)[sign], "plaque", 0, 5, front + 3, 13, 7, 1, { kind, sign })
    }
    for (const side of [-1, 1]) {
      const dx = kind ? Math.min(entrance.a + 1, 8) : 4
      box("lamp-" + side, "迎客灯", "lamp", side * dx, entrance.h - 6, front + 2, 1, 5, 1)
    }
    if (kind && entrance.a >= 11 && form !== 1) {
      box("flag", "锦幌", "pennant", (entrance.a - 1) * pennant, 4, front + 3, 5, 7, 1, { tone })
    }
    return parts
  },
})
