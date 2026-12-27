import { defineBuilding, type Part } from "astra-canvas"
import { assembly, Detail, range } from "../works.ts"
import { dist, mix, sat } from "../survey.ts"

export default defineBuilding({
  name: "候风 · 霜岭风机",
  namespace: "spring-wind",
  params: { hub: 90, blade: 42, phase: 9, yaw: 0 },
  palette: range(
    "silk",
    "chalk",
    "bone",
    "dark",
    "carbon",
    "amber",
    "teal",
    "steel",
    "cyan",
    "red",
    "gilt",
    "stripe",
    "pipe",
    "cream",
    "wire",
    "blueSteel",
    "snow",
    "whiteCap",
    "onyx",
    "brass",
  ),
  fills: {
    tower: {
      name: "复材锥筒",
      preview: "chalk",
      apply({ local: [x, y, z], params: { h } }) {
        const r = dist(x, z),
          radius = mix(4.25, 1.94, sat(y / h))
        if (r < radius - 1.16 && y > 6 && y < h - 2) return
        if (y < 7) return "dark"
        if (y < 9 || y > h - 5) return "gilt"
        if (y < 11) return "teal"
        if ((y - 13) % 17 < 1) return "steel"
        return Math.abs(x) < 0.6 && z < 0 ? "blueSteel" : x < -0.66 * radius ? "steel" : "chalk"
      },
    },
    vane: {
      name: "反扭叶片与翼尖",
      preview: "chalk",
      apply({ local: [x, y, z], params: { r } }) {
        const t = sat(y / r)
        const sweep = (t - 0.31) ** 2 * r * 0.117 - 1.08
        const blade = (r / 43) * (t < 0.23 ? 1.44 + 4.25 * t : 2.41 - 2.18 * (t - 0.23))
        const edge = x - sweep
        if (Math.abs(edge) > Math.max(1.04, blade)) return
        if (Math.abs(z + edge * (0.38 - 0.45 * t)) > 1.41 - 0.61 * t) return
        if (t < 0.13) return t < 0.105 ? "gilt" : "blueSteel"
        if (t > 0.96 || (t > 0.865 && t < 0.907)) return "stripe"
        if (edge < 0.91 - blade && t < 0.85) return "blueSteel"
        return z < 0 ? "silk" : "chalk"
      },
    },
  },
  build({ params: { hub, blade, phase, yaw } }) {
    const h = Math.max(30, Math.round(hub)),
      r = Math.min(h - 11, Math.max(14, blade))
    const mast = new Detail(),
      head = new Detail()
    mast.post("shoe", "dark", 0, -2, 0, 9.5, 3)
    mast.post("ring", "teal", 0, 1, 0, 8.8, 1)
    mast.post("sill", "chalk", 0, 2, 0, 8, 1)
    mast.circle("handrail", "wire", [0, 3.5, 0], 7.6, 0.67)
    mast.rect("step1", "steel", -2, 0, 7, 2, 1, 11)
    mast.rect("step2", "bone", -2, 1, 6, 2, 2, 10)
    mast.rect("step3", "chalk", -2, 2, 5, 2, 3, 9)
    mast.rect("gate", "air", -2, 3, 6, 2, 5, 10)
    mast.list.push({
      id: "mast",
      kind: "cylinder",
      center: [0, h / 2, 0],
      radius: 4.25,
      height: h,
      topRadius: 1.94,
      fill: "tower",
      params: { h },
    })
    mast.rect("door", "carbon", -1, 3, 3, 1, 6, 5)
    mast.rect("door-light", "cream", -1, 6, 3, 1, 7, 5)
    mast.rect("panel", "steel", -4, 3, 3, -2, 6, 5)
    mast.rect("panel-display", "cyan", -4, 5, 4, -3, 6, 5)
    mast.post("slip", "blueSteel", 0, h - 4, 0, 3, 2)
    mast.post("rim", "teal", 0, h - 3, 0, 3.5, 1)
    head.sphere("gearbox", "steel", [0, 0, -1], [3.4, 3.8, 8.1])
    head.box("hood", "silk", [0, 0.5, -1], [6, 5, 13])
    head.box("lip", "teal", [0, -0.5, -7], [5, 3, 2])
    head.box("tail", "dark", [0, 0.5, -7.5], [4, 3, 1])
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) head.box("vent" + s + "-" + i, "dark", [3.1 * s, 0.7, -5 + 2 * i], [1.1, 2, 1.4])
      head.box("chevron" + s, "pipe", [3.2 * s, 1, 3], [1, 3, 2])
    }
    head.box("skid", "dark", [0, 3, -2], [4, 1.1, 5])
    head.box("mantle", "whiteCap", [0, 4, -2], [3, 1.1, 4])
    head.tube("probe", "steel", [
      [0.5, 3, -6.5],
      [0.5, 7, -6.5],
    ])
    head.box("beacon", "red", [0.5, 7.5, -6.5], [1.48, 1, 1.48])
    head.sphere("centre", "dark", [0, 0, 6.5], [4.2, 4.1, 3.3])
    head.sphere("dome", "silk", [0, 0, 7.5], [3.4, 3.4, 3.8])
    head.sphere("tip", "amber", [0, 0, 10.5], [1.5, 1.5, 1.5])
    for (let i = 0; i < 3; i++) {
      head.list.push({
        id: "blade-" + i,
        kind: "box",
        name: "桨叶 " + (i + 1),
        center: [0, r / 2, 0],
        size: [9, r, 5],
        transform: { translate: [0, 0, 6.5], rotate: [0, 0, phase + i * 120] },
        fill: "vane",
        params: { r },
      })
    }
    const parts: Part[] = [
      assembly("foot", mast.list),
      assembly("rotor", head.list, { translate: [0, h, 0], rotate: yaw }),
    ]
    return parts
  },
})
