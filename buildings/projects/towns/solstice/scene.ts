import { defineBuilding, type BuildContext, type Group, type Node, type Part, type Point } from "astra-canvas"
import cloudTree from "@/shared/nature/trees/cloud-tree"
import frame from "./frame/scene.ts"
import halo from "./halo/scene.ts"
import { paints as vines } from "./frame/paints.ts"
import { paints } from "./paints.ts"

// 「曦轮庭」 以正 Z 为入口。组 ID 也用于保存用户对某一扇翼、某一枚刻度的独立修改。
const dialHeight = 20.5

function court(ctx: BuildContext): Node[] {
  const children: Part[] = [
    { id: "lawn", name: "庭院与镜池石座", kind: "box", center: [0, 1, 0], size: [104, 8, 104], fill: "garden" },
  ]
  const trees: Node[] = []
  const corners: Array<[number, number]> = [
    [31.5, 31.5],
    [31.5, -31.5],
    [-31.5, -31.5],
    [-31.5, 31.5],
  ]
  for (let i = 0; i < 4; i++) {
    const id = "corner" + i
    children.push({
      kind: "group",
      id,
      name: "角园 " + (i + 1),
      transform: { rotate: i * 90 },
      children: [
        {
          id: id + "-bed",
          name: "圆形花圃",
          kind: "cylinder",
          center: [31.5, 5, 31.5],
          radius: 8.6,
          height: 2,
          fill: "flowerbed",
        },
        { id: id + "-path", name: "步道", kind: "box", center: [0, 4, 34], size: [9, 1, 25], fill: "marble" },
        {
          id: id + "-rail",
          name: "石栏",
          kind: "line",
          points: [
            [-41, 5, 6],
            [-41, 5, 30],
            [-30, 5, 41],
            [-6, 5, 41],
          ],
          radius: 1,
          fill: "slate",
        },
        {
          id: id + "-rim",
          name: "金边",
          kind: "line",
          points: [
            [-41, 6, 6],
            [-41, 6, 30],
            [-30, 6, 41],
            [-6, 6, 41],
          ],
          radius: 0.73,
          fill: "gold",
        },
      ],
    })
    const [tx, tz] = corners[i]
    const treeId = id + "-tree"
    trees.push(
      ctx.place(treeId, cloudTree, {
        name: "四季春樱 " + (i + 1),
        seed: ctx.seedFor(treeId),
        params: { height: 15, width: 12, blossom: 1 },
        transform: { translate: [Math.round(tx), 6, Math.round(tz)], rotate: i * 90 },
      }),
    )
  }
  return [{ id: "court", name: "四季花园", kind: "group", children }, ...trees]
}

function hall(): Group {
  const children: Part[] = [
    { id: "drum", name: "穿廊", kind: "cylinder", center: [0, 16, 0], radius: 20, height: 24, fill: "vault" },
    {
      id: "cornice",
      name: "挑檐",
      kind: "cylinder",
      center: [0, 28.5, 0],
      radius: 20,
      topRadius: 23,
      height: 3,
      fill: "graphite",
    },
    { id: "balcony", name: "悬台", kind: "cylinder", center: [0, 30.5, 0], radius: 23, height: 1, fill: "marble" },
    { id: "frieze", name: "灯带", kind: "ring", center: [0, 29, 0], radius: 22.5, tube: 0.85, fill: "gold" },
    {
      id: "terrace",
      name: "空中花圃",
      kind: "cylinder",
      center: [0, 32, 0],
      radius: 21.8,
      height: 2,
      fill: "flowerbed",
    },
    {
      id: "pedestal",
      name: "尖塔基座",
      kind: "cylinder",
      center: [0, 33, 0],
      radius: 15,
      topRadius: 12,
      height: 4,
      fill: "slate",
    },
    { id: "seal", name: "嵌金铜托", kind: "ring", center: [0, 35, 0], radius: 11.5, tube: 1.2, fill: "gold" },
  ]
  for (let i = 0; i < 4; i++) {
    const id = "gate" + i,
      beams: Part[] = []
    children.push({ id, name: "门廊 " + (i + 1), kind: "group", transform: { rotate: i * 90 }, children: beams })
    for (const side of [-1, 1]) {
      const key = id + (side > 0 ? "-right" : "-left")
      beams.push(
        {
          id: key + "-balm",
          name: "悬花",
          kind: "ellipsoid",
          center: [side * 13, 32, 17.5],
          radii: [5, 3.5, 4],
          fill: "garland",
        },
        {
          id: key + "-trail",
          name: "垂藤",
          kind: "line",
          points: [
            [side * 12, 32, 19],
            [side * 13, 29, 20],
            [side * 12, 22 + i, 20],
          ],
          radius: 1.8,
          fill: "garland",
        },
        {
          id: key + "-wreath",
          name: "花带",
          kind: "line",
          points: [
            [side * 11, 32, 19],
            [side * 10, 28, 21],
            [side * 11, 26 - i, 20],
          ],
          radius: 1.2,
          fill: "garland",
        },
        {
          id: key + "-stair",
          name: "阶梯",
          kind: "box",
          center: [side * 13, 10, 26],
          size: [8, 12, 23],
          fill: "stairs",
        },
        {
          id: key + "-post",
          name: "壁柱",
          kind: "box",
          center: [side * 8, 15, 18],
          size: [3, 22, 4],
          fill: "slate",
        },
        {
          id: key + "-lamp",
          name: "暖白灯",
          kind: "box",
          center: [side * 8, 11, 20],
          size: [1.6, 10, 1.4],
          fill: "light",
        },
        {
          id: key + "-brace",
          name: "扶壁",
          kind: "line",
          points: [
            [side * 17, 5, 34],
            [side * 17, 10, 29],
            [side * 14, 26, 16],
            [side * 12, 29, 15],
          ],
          radius: 2,
          fill: "marble",
        },
      )
    }
  }
  return { id: "hall", name: "穹顶与阶梯", kind: "group", children }
}

function clock(): Group {
  // 坐标先按平放的表盘书写，再绕 X 轴转到入口立面。
  return {
    id: "clock",
    name: "珐琅钟面",
    kind: "group",
    transform: { translate: [0.5, dialHeight, 21.5], rotate: [90, 0, 0] },
    children: [
      {
        id: "cast",
        name: "铸铁座",
        kind: "cylinder",
        center: [0, -1.5, 0],
        radius: 10,
        height: 6,
        fill: "graphite",
      },
      { id: "dial", name: "时盘", kind: "cylinder", center: [0, 2, 0], radius: 9, height: 1, fill: "dial" },
      { id: "bezel", name: "金圈", kind: "ring", center: [0, 2, 0], radius: 9.4, tube: 0.9, fill: "gold" },
      {
        id: "hour",
        name: "时针",
        kind: "line",
        points: [
          [0, 3, 0],
          [-4, 3, -3],
        ],
        radius: 0.13,
        sampling: "touch",
        fill: "porcelain",
      },
      {
        id: "minute",
        name: "分针",
        kind: "line",
        points: [
          [0, 3, 0],
          [5, 3, -3],
        ],
        radius: 0.13,
        sampling: "touch",
        fill: "light",
      },
      {
        id: "second",
        name: "秒针",
        kind: "line",
        points: [
          [0, 4, 0],
          [-2, 4, 6],
        ],
        radius: 0.08,
        sampling: "touch",
        fill: "copper",
      },
      { id: "pivot", name: "轴心", kind: "point", center: [0, 4, 0], radius: 1.3, fill: "gold" },
    ],
  }
}

function needle(): Group {
  const children: Part[] = [
    {
      id: "crystal",
      name: "玫瑰铜柱",
      kind: "cylinder",
      center: [0, 77, 0],
      radius: 10,
      topRadius: 0.5,
      height: 84,
      fill: "facet",
    },
    { id: "spark", name: "星火", kind: "point", center: [0, 121, 0], radius: 1.5, fill: "light" },
  ]
  for (let i = 0; i < 8; i++) {
    const at = (v: number, offset: number): Point => {
      const angle = (i * Math.PI) / 4 - v * 0.83
      const r = 10 - 9.5 * v + offset
      return [r * Math.sin(angle), 35 + 84 * v, r * Math.cos(angle)]
    }
    children.push({
      id: "facet" + i,
      name: "晶棱 " + (i + 1),
      kind: "line",
      radius: i % 2 ? 1.1 : 1.35,
      points: [at(0, -1.2), at(0.12, 0.1), at(0.35, 0.8), at(0.68 + (i % 4) * 0.06, -0.6)],
      fill: ["clay", "blush", "copper", "bronze"][i % 4],
    })
  }
  return { id: "needle", name: "玫瑰铜尖塔", kind: "group", children }
}

export default defineBuilding({
  name: "曦轮庭",
  selection: "crystal",
  seed: 26,
  catalog: { frame, halo, cloudTree },
  fills: {
    garland: vines.garland,
    garden: paints.garden,
    vault: paints.vault,
    stairs: paints.stairs,
    dial: paints.dial,
    facet: paints.facet,
  },
  build(ctx) {
    const { place } = ctx
    return [
      ...court(ctx),
      hall(),
      clock(),
      needle(),
      place("frame", frame, { name: "三翼骨架" }),
      place("halo", halo, { name: "日冕金环", transform: { translate: [0, 52, 0] } }),
    ]
  },
  cameras: [
    {
      id: "hero",
      name: "全景",
      eye: [61, 146, 245],
      target: [0, 59, 0],
      fov: 35,
      ortho: 178,
      rect: [0, 0, 0.68, 1],
    },
    {
      id: "plan",
      name: "俯视",
      eye: [0, 240, 0.01],
      target: [0, 0, 0],
      fov: 40,
      ortho: 146,
      rect: [0.68, 0, 0.32, 0.5],
    },
    { id: "clock", name: "钟楼", eye: [3, 24, 78], target: [0, 20, 20], fov: 46, rect: [0.68, 0.5, 0.32, 0.5] },
  ],
})
