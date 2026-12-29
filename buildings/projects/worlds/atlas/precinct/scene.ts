import { defineBuilding, type Node, type Fills } from "astra-canvas"
import terrace from "../terrace/scene.ts"
import slab from "../slab/scene.ts"
import crown from "../crown/scene.ts"
import sapling from "../sapling/scene.ts"
import villa from "../villa/scene.ts"
import works from "../warehouse/scene.ts"
import { box, onRoad, tau } from "../plan.ts"
import { zones, inside, reserved } from "../zones.ts"
import { isLand } from "../terrain/coast.ts"

const fills: Fills = {
  lots: {
    name: "巷道与院落",
    preview: "paving",
    apply({ local: [x, , z], params: p, random }) {
      const {
        origin: [cx, cz],
        hull,
        pitch,
        kind,
      } = zones[p.zone]
      if (!inside(hull, x + cx, z + cz) || !isLand(cx + x, cz + z)) return
      const u = (x * p.c - z * p.s) / pitch,
        v = (x * p.s + z * p.c) / pitch
      const d = pitch * (0.5 - Math.max(Math.abs(u - Math.round(u)), Math.abs(v - Math.round(v))))
      if (kind === "villa")
        return d < 0.6 ? (random() < 0.5 ? "shrub" : "paving") : random() < 0.93 ? "yard" : "shrub"
      if (d < 0.9) return kind === "works" ? "concrete" : "lane"
      if (d < 1.6) return "paving"
      if (reserved(x + cx, z + cz)) return random() < 0.85 ? "yard" : "shrub"
      if (kind === "works") return "concrete"
      return d > 2.5 || random() > 0.42 ? "paving" : "yard"
    },
  },
}

export default defineBuilding({
  name: "街廓",
  seed: 2025,
  params: { zone: 0, density: 0.96, height: 1 },
  palette: {
    lane: { name: "支路", color: "#464653", pattern: "grain" },
    paving: { name: "石板", color: "#8e8a86", pattern: "tile" },
    concrete: { name: "码头铺地", color: "#999594", pattern: "grain" },
    yard: { name: "庭院草", color: "#598044", pattern: "leaf" },
    shrub: { name: "灌木", color: "#365c34", pattern: "leaf" },
  },
  fills,
  build({ params: p, place, random, seedFor }) {
    const zone = Math.min(zones.length - 1, Math.max(0, Math.round(p.zone)))
    const {
      origin: [cx, cz],
      size: [w, d],
      kind,
      pitch,
      height,
      angle,
      hull,
    } = zones[zone]
    const c = Math.cos((angle * tau) / 360),
      s = Math.sin((angle * tau) / 360)
    const parts: Node[] = [box("ground", [0, 0.5, 0], [w, 1, d], "lots", { zone, c, s })]
    const n = Math.ceil(Math.hypot(w, d) / (2 * pitch))
    for (let i = -n; i <= n; i++)
      for (let j = -n; j <= n; j++) {
        const homeX = pitch * (i * c + j * s),
          homeZ = pitch * (-i * s + j * c)
        let X = homeX + cx,
          Z = homeZ + cz
        const id = "site-" + i + "-" + j
        if (!inside(hull, X, Z) || reserved(X, Z, 2) || !isLand(X, Z) || random(id + ":density") > p.density)
          continue
        const nominal = pitch - 3
        let width = Math.floor(nominal * (0.82 + 0.18 * random(id + ":width"))),
          depth = Math.floor(nominal * (0.83 + 0.17 * random(id + ":depth")))
        // 街角地块按道路走向收短开间。四角全部落地才接纳。
        function fits(w: number, d: number) {
          if (onRoad(X, Z, Math.min(w, d) / 2 - 0.35)) return false
          for (const dx of [-w / 2, w / 2])
            for (const dz of [-d / 2, d / 2]) {
              const a = X + dx * c + dz * s,
                b = Z - dx * s + dz * c
              if (!isLand(a, b) || onRoad(a, b, -0.35)) return false
            }
          return true
        }

        let found = false
        for (let pass = 0; !found && pass < 3; pass++) {
          if (pass === 1) {
            width = Math.max(6, width - 2)
            depth = Math.max(6, depth - 2)
          }
          if (pass === 2) {
            width = 6
            depth = 6
          }
          const a = (pitch - 1 - width) / 2,
            b = (pitch - 1 - depth) / 2
          for (const [u, v] of [
            [0, 0],
            [a, 0],
            [-a, 0],
            [0, b],
            [0, -b],
            [-a, b],
            [a, b],
            [-a, -b],
            [a, -b],
          ]) {
            X = homeX + cx + (u * c + v * s)
            Z = homeZ + cz + (-u * s + v * c)
            if (fits(width, depth)) {
              found = true
              break
            }
          }
        }

        if (found) {
          const variant = random(id + ":type")
          const model =
            kind === "villa"
              ? variant < 0.83
                ? villa
                : slab
              : kind === "works"
                ? variant < 0.88
                  ? works
                  : terrace
                : variant < 0.2 && Math.min(width, depth) >= 9
                  ? crown
                  : variant < 0.49
                    ? slab
                    : terrace
          const turn = kind !== "tower" && random(id + ":turn") < 0.28
          const floors = Math.max(1, Math.round(height * p.height * (0.5 + 0.82 * random(id + ":height"))))
          parts.push(
            place(id, model, {
              seed: seedFor(id),
              params: { width: turn ? depth : width, depth: turn ? width : depth, floors },
              transform: { translate: [X - cx, 1, Z - cz], rotate: angle + (turn ? 90 : 0) },
            }),
          )
        }
        // 按地块剩余空间种街树，不阻挡车道。
        if (kind !== "villa" && found && random(id + ":plant") > 0.22) continue
        const flowers = kind === "villa" ? 0.12 : 0.06
        const count = kind === "villa" ? 2 : 1
        for (let k = 0; k < count; k++) {
          const key = id + "-tree-" + k
          const a = (pitch / 2 - 1.6) * (k === 0 ? -1 : 1),
            b = (pitch / 2 - 1.6) * (random(key + "-side") < 0.5 ? -1 : 1)
          const dx = homeX + cx + a * c + b * s,
            dz = homeZ + cz - a * s + b * c
          const rx = (dx - X) * c - (dz - Z) * s,
            rz = (dx - X) * s + (dz - Z) * c
          if (found && Math.abs(rx) < width / 2 + 0.9 && Math.abs(rz) < depth / 2 + 0.9) continue
          if (!isLand(dx, dz) || onRoad(dx, dz, 1)) continue
          parts.push(
            place(key, sapling, {
              seed: seedFor(key),
              params: {
                height: 5 + 3 * random(key),
                radius: 2.1,
                pink: random(key + "-flower") < flowers ? 1 : 0,
              },
              transform: { translate: [dx - cx, 1, dz - cz] },
            }),
          )
        }
      }
    return parts
  },
})
