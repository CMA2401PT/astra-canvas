/** 由矢量小稿和印刷字形生成款识。只有本文件在离线制图时需要 Chrome。 */
import { fileURLToPath } from "node:url"
import { imagePlane, textPlane, savePlanes } from "../plates/compile.ts"

const figure = (width: number, height: number, paths: string, material = "chrome", alpha = 0.34) =>
  imagePlane({
    source:
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      width +
      '" height="' +
      height +
      '" fill="none" stroke="white" stroke-width="1.32" stroke-linejoin="round">' +
      paths +
      "</svg>",
    material,
    alpha,
    sample: 5,
  })
const cap = (text: string, height = 15, material = "chrome") =>
  textPlane({
    text,
    height,
    material,
    font: "Songti SC, STSong, serif",
    weight: 500,
    stroke: 0.12,
    alpha: 0.33,
    sample: 5,
  })

// 古典大写衬线体。两枚 A 的横杠用一颗狭长的星替换。
const first =
  "M1 39 H3 Q5 39 7 34 L21 1 H22 L37 35 Q39 39 43 39 V41 H26 V39 Q33 39 31 35 L20 9 L9 35 Q7 39 14 39 V41 H1 Z M10 27 Q19.4 27 20 23 Q20.6 27 30 27 V28 Q20.6 28 20 32 Q19.4 28 10 28Z"
const letters = figure(
  219,
  45,
  '<g fill="white" stroke="none">' +
    '<path d="' +
    first +
    '"/>' +
    '<path d="M75 1 V15 H73 C72-3 51 2 56 12 C59 18 78 20 78 31 C78 43 63 44 55 40 Q52 39 51 42 H50 V28 H52 C54 44 73 43 73 34 C73 25 52 25 51 14 C50 2 61 -1 70 3 Q73 5 74 1 Z"/>' +
    '<path d="M87 2 H123 L124 13 H122 Q121 4 115 4 H108 V35 Q108 39 114 39 V41 H96 V39 Q102 39 102 35 V4 H95 Q89 4 88 13 H86Z"/>' +
    '<path fill-rule="evenodd" d="M132 2 H149 C166 2 170 20 154 23 L165 36 Q168 40 173 40 V41 L161 41 L147 24 H144 V35 Q144 39 150 39 V41 H132 V39 Q138 39 138 35 V8 Q138 4 132 4Z M144 5 V22 C164 22 160 0 144 5Z"/>' +
    '<path d="' +
    first +
    '" transform="translate(174)"/></g>',
  "foil",
)
const logo = figure(
  78,
  85,
  '<g transform="translate(39 42)"><circle r="30"/><circle r="24" stroke-width=".76"/>' +
    '<ellipse rx="41" ry="13" transform="rotate(-43)"/>' +
    '<path fill="white" stroke="none" d="M0-41 L4-8 L22-22 L8-4 L36 0 L8 4 L23 23 L4 8 L0 41 L-4 8 L-22 22 L-8 4 L-36 0 L-8-4 L-18-18 L-4-8 Z"/>' +
    '<circle cx="23" cy="-29" r="3" fill="white"/><circle cx="-32" cy="17" r="2.2" fill="white"/></g>',
  "verdant",
)

// 四个曲柄位置。进排气门各自开启，中央一格的火花点明膨胀做功的一程。
const drawings: string[] = [],
  light: string[] = []
for (let i = 0; i < 4; i++) {
  const a = ([105, 310, 418, 634][i] * Math.PI) / 180
  const x = 29 + 8.5 * Math.sin(a),
    y = 51.5 - 8.5 * Math.cos(a),
    r = y - Math.sqrt(25 * 25 - (x - 29) ** 2)
  const valve1 = i === 0 ? 3.8 : 0,
    valve2 = i === 3 ? 3.8 : 0
  const head =
    '<path d="M10 43 V14 L20 5 H38 L48 14 V43 M11 39 L19 49 M47 39 L39 49 M4 7 H12 L19 2 M54 7 H46 L39 2 M3 13 H11 M55 13 H47"/>'
  const valves =
    '<g transform="translate(0 ' +
    valve1 +
    ')"><path d="M13 1 L20 9 M16 12 L24 6"/></g>' +
    '<g transform="translate(0 ' +
    valve2 +
    ')"><path d="M45 1 L38 9 M42 12 L34 6"/></g>'
  const piston =
    '<g transform="translate(0 ' +
    r +
    ')"><path d="M13 -1 V-7 H45 V-1 Z M13-4 H45 M17-1 V3 H21 M41-1 V3 H37"/><circle cx="29" cy="1" r="2"/></g>'
  const crank =
    '<path d="M29 ' +
    (r + 1) +
    " L" +
    x +
    " " +
    y +
    ' L29 51.5"/><circle cx="29" cy="51.5" r="10"/><circle cx="29" cy="51.5" r="2.55"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="2.7"/>'
  const arrows = [
    '<path d="M3 10 Q27 9 27 22 M23 18 L27 23 L31 18"/>',
    '<path d="M29 9 V3 M25 6 L29 2 L33 6 M15 54 V44 M12 47 L15 43 L18 47"/>',
    '<path d="M28 2 L25 11 L32 10 L28 17 M17 14 L20 18 M39 18 L42 14 M14 44 V53 M11 50 L14 54 L17 50"/>',
    '<path d="M30 19 Q32 10 54 10 M50 7 L55 10 L50 13"/>',
  ]
  const start = '<g transform="translate(' + i * 75 + ',1)">'
  drawings.push(start + head + valves + piston + crank + "</g>")
  light.push(start + arrows[i] + (i === 3 ? "" : '<path d="M60 30 H72 M68 26 L72 30 L68 34"/>') + "</g>")
}
await savePlanes(
  fileURLToPath(new URL("marks.ts", import.meta.url)),
  {
    letters,
    logo,
    title: cap("万  物  可  解", 22, "foil"),
    intake: cap("进气"),
    compress: cap("压缩"),
    expand: cap("做功"),
    exitGas: cap("排气"),
    stages: figure(285, 65, drawings.join(""), "chrome", 0.27),
    motion: figure(285, 65, light.join(""), "mint", 0.31),
  },
  true,
)
