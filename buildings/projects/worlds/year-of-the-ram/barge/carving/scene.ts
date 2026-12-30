import { defineBuilding } from "astra-canvas"
import { camera, Workshop } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"

function bow(s: Workshop) {
  s.wire(
    "neck",
    "scales",
    [
      [20, 2, 0],
      [24, 5, 0],
      [25, 9, 0],
      [24, 12, 0],
    ],
    3.7,
    true,
  )
  s.bulb("skull", "teal", [25, 13, 0], [4.9, 4.3, 4.75])
  s.bulb("cheeks", "turquoise", [26, 12.7, 0], [4.1, 3.9, 4.9])
  s.box("jaw", "tile", [25, 8, -2], [31, 9, 2])
  s.box("chin", "teal", [31, 9, -2], [32, 9, 2])
  s.box("tongue", "velvet", [26, 10, -1], [30, 10, 1])
  s.box("fang-pad", "brass", [27, 13, -2], [32, 13, 2])
  s.bulb("bridge", "teal", [29, 14, 0], [4.2, 1.5, 2.8])
  s.bulb("snout", "turquoise", [31.7, 14, 0], [1.8, 1.84, 2.8])
  s.box("spot", "brass", [29, 15, 0], [30, 15, 0])
  s.bulb("pearl", "candle", [31, 11.2, 0], [1.49, 1.49, 1.49])
  s.box("fire", "lamp", [33, 11, 0])
  s.box("lip", "brass", [33, 13, -1], [33, 13, 1])
  s.wire(
    "beard",
    "red",
    [
      [32, 8, 0],
      [30, 6, 0],
      [29, 4, 0],
      [26, 3, 0],
    ],
    1.2,
    true,
  )
  s.wire(
    "throat",
    "brass",
    [
      [27, 7, 0],
      [27, 4, 0],
      [24, 2, 0],
    ],
    1.2,
    true,
  )

  for (const k of [-1, 1]) {
    // 龙须掠过两舷，末端收成一对小钩。
    s.wire(
      "whisker-" + k,
      "brass",
      [
        [32, 14, k * 2],
        [33, 13, k * 4],
        [32, 10, k * 7],
        [29, 9, k * 8],
        [26, 10, k * 8],
        [26, 12, k * 8],
        [28, 12, k * 8],
      ],
      0.75,
      true,
    )
    s.box("whisker-bend-" + k, "brass", [32, 11, k * 7])
    s.box("whisker-tip-" + k, "candle", [28, 12, k * 8])
    s.box("nostril-" + k, "pen", [33, 15, k])
    s.box("tooth-" + k, "frost", [30, 12, k * 2])
    s.box("lower-tooth-" + k, "frost", [29, 10, k * 2])
    s.wire(
      "lower-lip-" + k,
      "brass",
      [
        [28, 9, k * 2],
        [31, 9, k * 2],
        [32, 10, k * 2],
      ],
      0.81,
    )
    s.wire(
      "moustache-" + k,
      "teal",
      [
        [28, 13, k * 2],
        [29, 13, k * 3],
        [31, 14, k * 3],
      ],
      0.95,
      true,
    )
    // 眼眶是金叶，左、右瞳仁都朝船首偏一格。
    s.bulb("rim-" + k, "ochre", [27, 14, k * 4], [2.35, 2.18, 1.35])
    s.bulb("eye-" + k, "candle", [27.3, 14, k * 4.6], [1.78, 1.57, 1.08])
    s.box("pupil-" + k, "pen", [28, 14, k * 5], [28, 15, k * 5])
    s.wire(
      "brow-" + k,
      "teal",
      [
        [29, 15, k * 4],
        [27, 16, k * 4],
        [24, 17, k * 4],
        [22, 16, k * 4],
      ],
      1.13,
      true,
    )
    s.wire(
      "ridge-" + k,
      "brass",
      [
        [29, 16, k * 4],
        [26, 17, k * 4],
        [23, 17, k * 4],
      ],
      0.73,
    )
    s.wire(
      "horn-" + k,
      "brass",
      [
        [25, 16, k * 2],
        [23, 19, k * 3],
        [20, 20, k * 4],
        [18, 22, k * 4],
      ],
      0.97,
      true,
    )
    s.wire(
      "spike-" + k,
      "ochre",
      [
        [22, 19, k * 3],
        [20, 18, k * 4],
        [18, 18, k * 5],
      ],
      0.8,
      true,
    )
    s.box("tip-" + k, "candle", [18, 22, k * 4])
    s.wire(
      "ear-" + k,
      "jade",
      [
        [23, 15, k * 3],
        [22, 16, k * 5],
        [21, 17, k * 6],
      ],
      1.1,
    )
    s.bulb("mane-" + k, "wine", [23, 12, k * 4], [2.3, 3.6, 1.7])
    for (let j = 0; j < 3; ++j) {
      const y = 14 - 2 * j
      s.wire(
        "fringe-" + k + "." + j,
        "velvet",
        [
          [25, y, k * 4],
          [23, y - 0.35, k * 5],
          [21, y + 0.42, k * 6],
          [19, y + 1.7, k * 5.5],
        ],
        1.07,
        true,
      )
      s.wire(
        "glint-" + k + "." + j,
        j === 1 ? "lamp" : "orange",
        [
          [24, y, k * 5.5],
          [22, y - 0.17, k * 6.25],
          [20, y + 0.9, k * 6.3],
          [19, y + 1, k * 6],
        ],
        0.72,
        true,
      )
    }
    s.wire(
      "tuft-" + k,
      "red",
      [
        [28, 9, k * 1],
        [29, 7, k * 2],
        [28, 5, k * 3],
        [26, 5, k * 3],
      ],
      0.91,
      true,
    )
    s.wire(
      "fin-" + k,
      "teal",
      [
        [22, 3, k * 4],
        [20, 4, k * 6],
        [18, 5, k * 7],
        [16, 7, k * 8],
      ],
      1.16,
      true,
    )
    s.wire(
      "fin-ray-" + k,
      "brass",
      [
        [22, 4, k * 4],
        [20, 5, k * 6],
        [18, 6, k * 7],
        [16, 8, k * 8],
      ],
      0.76,
    )
  }
  s.bulb("firecrest", "red", [26, 16, 0], [2.34, 1.92, 2])
  s.bulb("star", "lamp", [27, 17, 0], [1.11, 1.14, 1.09])
  s.wire(
    "crest",
    "red",
    [
      [24, 17, 0],
      [22, 18, 0],
      [20, 18, 0],
    ],
    1.12,
  )
}

function stern(s: Workshop) {
  s.wire(
    "curl",
    "lacquer",
    [
      [-23, 4, 0],
      [-27, 7, 0],
      [-28, 13, 0],
      [-31, 18, 0],
    ],
    2,
    true,
  )
  s.wire(
    "wake",
    "candle",
    [
      [-26, 6, 0],
      [-29, 10, 0],
      [-30, 15, 0],
      [-32, 17, 0],
    ],
    0.9,
    true,
  )
  s.wire(
    "fan",
    "brass",
    [
      [-25, 7, 0],
      [-27, 12, 0],
      [-29, 17, 0],
      [-28, 20, 0],
    ],
    0.94,
    true,
  )
  s.bulb("eyelet", "lamp", [-28, 20, 0], [1.18, 1.21, 1.18])
  for (const k of [-1, 1]) {
    s.wire(
      "fillet" + k,
      "brass",
      [
        [-23, 3, k * 3],
        [-27, 6, k * 2],
        [-30, 11, k * 2],
        [-32, 18, k * 2],
      ],
      0.84,
      true,
    )
    s.wire(
      "streamer" + k,
      "teal",
      [
        [-22, 6, k * 4],
        [-26, 9, k * 4],
        [-28, 15, k * 4],
        [-31, 17, k * 5],
      ],
      1.58,
      true,
    )
    s.wire(
      "barb" + k,
      "mint",
      [
        [-25, 9, k * 4],
        [-29, 12, k * 5],
        [-32, 16, k * 5],
      ],
      1.1,
      true,
    )
    s.bulb("gem-frame" + k, "brass", [-30, 15, k * 5], [2.05, 2.47, 1.7])
    s.bulb("gem" + k, "turquoise", [-30, 15, k * 6], [1.3, 1.64, 0.84])
    s.box("spark" + k, "candle", [-30, 15, k * 7])
    s.wire(
      "plume" + k,
      "red",
      [
        [-21, 6, k * 5],
        [-25, 7, k * 6],
        [-29, 8, k * 7],
        [-32, 11, k * 7],
      ],
      1.38,
      true,
    )
    s.wire(
      "plume-edge" + k,
      "brass",
      [
        [-21, 5, k * 5],
        [-25, 6, k * 6],
        [-29, 7, k * 7],
        [-33, 11, k * 7],
      ],
      0.81,
      true,
    )
    s.wire(
      "inner-fin" + k,
      "orange",
      [
        [-24, 6, k * 5],
        [-27, 8, k * 5],
        [-29, 11, k * 5],
      ],
      0.93,
      true,
    )
    s.wire(
      "edge" + k,
      "orange",
      [
        [-26, 8, k * 7],
        [-29, 8, k * 8],
        [-31, 10, k * 8],
      ],
      0.79,
      true,
    )
    s.box("sparkle" + k, "lamp", [-29, 8, k * 8])
    s.box("lit" + k, "lamp", [-32, 12, k * 7])
  }
}

export default defineBuilding({
  name: "衔珠照水 · 龙首凤尾",
  namespace: "meiting-carving",
  environment: "ink",
  palette: enamels(
    "brass candle frost greenLight jade lacquer lamp mint ochre orange pen red teal tile turquoise velvet wine",
  ),
  fills: {
    scales: {
      name: "碧鳞金腹",
      preview: "teal",
      apply({ local: [X, Y, Z] }) {
        const x = Math.floor(X),
          y = Math.floor(Y),
          z = Math.abs(Math.floor(Z))
        if (y <= 6 && z === 3 && x % 4 === 2 && y % 3 === 0) return "greenLight"
        if (x > 25 && z < 2) return y % 3 ? "brass" : "candle"
        return (x + 2 * y) % 4 ? "teal" : y % 2 ? "mint" : "turquoise"
      },
    },
  },
  build() {
    const s = new Workshop()
    bow(s)
    stern(s)
    return s.parts
  },
  cameras: [
    camera("face", "戏珠", [55, 18, 26], [26, 11, 0], 36),
    camera("profile", "角须", [29, 8, -35], [25, 12, 0], 39),
    camera("wake", "翎尾", [-43, 13, 27], [-27, 12, 0], 40),
  ],
})
