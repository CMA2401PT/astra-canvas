/** 制图单位是输出像素。轮廓、中心线、剖面线、尺寸各有独立的线宽和明度。 */
const white = "#eeebec",
  pale = "#b8c6c5",
  steel = "#869c9b",
  teal = "#5eb5a8",
  emerald = "#1de9bd"
const path = (d: string, width = 1.25, color = white, extra = "") =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" ${extra}/>`
const guide = (d: string) => path(d, 0.8, steel, 'stroke-dasharray="8 3 2 3"')
const hatch = (d: string, width = 1.15) => path(d, width, pale, 'fill="url(#hatch)" fill-rule="evenodd"')
const circle = (cx: number, cy: number, r: number, width = 1.2, color = white, fill = "none") =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${color}" stroke-width="${width}" fill="${fill}"/>`
const group = (pose: string, ...parts: string[]) => `<g transform="${pose}">${parts.join("")}</g>`
const label = (x: number, y: number, str: string, size = 9, color = pale, math = false) =>
  `<text x="${x}" y="${y}" fill="${color}" stroke="${color}" stroke-width=".18"
    text-anchor="middle" font-size="${size}" font-family="${math ? "STIX Two Text,serif" : "Menlo,monospace"}"
    font-style="${math ? "italic" : "normal"}">${str}</text>`
const repeat = (n: number, fn: (i: number) => string) => Array.from({ length: n }, (_, i) => fn(i)).join("")

function svg(w: number, h: number, ...parts: string[]) {
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"
      fill="none" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <pattern id="hatch" patternUnits="userSpaceOnUse" width="4.4" height="4.4">
        <path d="M-1 1L1-1M-1 5.4L5.4-1M3.4 5.4L5.4 3.4" stroke="${steel}" stroke-width=".8"/>
      </pattern>
    </defs>${parts.join("")}</svg>`
}

function arrow(x: number, y: number, rotation: number, length = 6, color = pale) {
  return group(
    `translate(${x} ${y}) rotate(${rotation}) scale(${length / 6})`,
    `<path d="M0 0L-6 -1.9L-4.7 0L-6 1.9Z" fill="${color}"/>`,
  )
}

function dimension(x: number, y: number, angle: number, length: number, text: string) {
  const gap = 2.6 * text.length + 2,
    mid = length / 2
  return group(
    `translate(${x} ${y}) rotate(${angle})`,
    path(`M0 -3V3M0 0H${mid - gap}M${mid + gap} 0H${length}m0 -3v6`, 0.93, pale),
    arrow(0, 0, 180, 5),
    arrow(length, 0, 0, 5),
    label(mid, 3.2, text, 9, white),
  )
}

export function terminal() {
  return svg(
    268,
    114,
    path("M3 3H265V111H3Z", 0.9, steel),
    path("M3 11V3H11M257 3H265V11M265 103V111H257M11 111H3V103", 1.35, pale),
    path("M14 3H48", 1.45, teal),
    path("M39.5 35V59M39.5 69V94H57", 0.86, "#42635f"),
    '<rect x="138" y="91" width="8" height="13" fill="' + emerald + '"/>',
  )
}

/** 86 mm 活塞，连杆中心距 151 mm，绘图比例 0.875 格/mm。 */
export function piston() {
  const rodLength = 151 * 0.875
  const shift = 16
  const big = Math.round(rodLength * 100) / 100
  const side = [
    path("M-9 9Q-6 15-7 34L-9 84C-9.8 99-13 102-19 108L-24 113L-26 127", 1.6),
    path("M-5 17L-5 81Q-5 96-11 104L-5 101Q0 99 5 101", 1.05, pale),
    path("M-8 45L-10 89Q-11 97-17 102", 0.76, steel),
    path("M-25 125H-29V143H-24L-22 147Q-17 157-5 158H0", 1.35),
    path("M-26 134H-31M-27 121H-21M-26 127L-23 124M-24 145H-29V148H-23", 0.92, pale),
  ].join("")
  return svg(
    151,
    194,
    guide("M74 1V77M23 35H126"),
    // 活塞裙与销孔的剖切边
    hatch("M36.5 9H111.5V15H36.5ZM36.5 27H41V56L36.5 58ZM107 27H111.5V58L107 56Z"),
    path("M36.5 9H111.5V58H108Q106 51 90 51H58Q42 51 40 58H36.5Z", 1.45),
    path("M36.5 16H111.5M36.5 21H111.5M36.5 26.5H111.5M41 55Q46 48 56 48H92Q106 48 107 55", 1.3),
    path("M37 18H111M37 23H111M53 27V47M95 27V47M58 27V46M90 27V46", 0.9, steel),
    repeat(8, (i) => path(`M${44 + i * 8.5} 23.4v1.5`, 1.05, pale)),
    // 连杆与大端轴瓦
    group(
      `translate(74 35) rotate(${shift})`,
      guide(`M0 10V${big + 30}M-35 ${big}H35`),
      circle(0, 0, 11.2, 1.28),
      circle(0, 0, 8, 1.28),
      circle(0, 0, 5.9, 0.8, steel),
      side,
      group("scale(-1 1)", side),
      circle(0, big, 24, 1.45),
      circle(0, big, 20.4, 1.18),
      circle(0, big, 17.6, 0.82, steel),
      path(`M-5 ${big}h10m-5 -5v10`, 0.87, teal),
      path("M-23 109H-27V114H-21M23 109H27V114H21", 1.05, pale),
      path("M13 0H45M29 132H45", 0.86, steel),
      dimension(42, big, -90, big, "151"),
    ),
    // 尺寸界线
    path("M33 9H9M33 58H9M111.5 6V2M36.5 6V2", 0.8, steel),
    dimension(12, 58, -90, 49, "56"),
    path("M116 9H134M116 35H134", 0.82, steel),
    dimension(131, 35, -90, 26, "30"),
    path("M112 24H121L134 50H149", 0.85, pale),
    label(136, 62, "⌀86", 10, white),
    arrow(112, 24, 180, 5),
  )
}

/** 双顶置凸轮轴剖视。两组挺柱、锁夹、弹簧、导管和伞阀沿各自轴线同心布置。 */
function valve() {
  return [
    guide("M0 3V-172"),
    path("M-17 0H17L15 -3Q2 -7 2 -15V-128H-2V-15Q-2 -7-15 -3Z", 1.3),
    path("M-14 -3H14M-8 -5H8", 0.83, pale),
    // 导管与油封
    hatch("M-7 -30H-3V-78H-7ZM3 -30H7V-78H3Z"),
    path("M-9 -69H-6V-83H-3M9 -69H6V-83H3M-8 -74H-3M3 -74H8", 0.84, white),
    path("M-13 -71H13V-68H-13ZM-13 -113H13V-109H-13Z", 1.16, pale),
    // 弹簧，回程段用灰线表示
    repeat(6, (i) => {
      const y = -108 + i * 6
      return path(`M-10 ${y}l20 4`, 0.9, steel) + path(`M-9 ${y + 6}q-3 0 -3 -1.5l22 -4q2.5 0 2.5 -1.5`, 1.44)
    }),
    path("M-6 -115L-4 -109H4L6 -115ZM-15 -118H15L14 -134H-14Z", 1.15),
    path("M-12 -130H12L11 -122H-11ZM-14 -116H14", 0.9, pale),
    // 凸轮基圆、偏心凸起与油孔
    path("M-11 -146C-10 -163 5 -163 17 -155Q26 -148 13 -141Q9 -134 -2 -135Q-11 -136 -11 -146Z", 1.36),
    circle(0, -147, 7.4, 1.1),
    circle(0, -147, 3.9, 1.05, pale),
    path("M-4 -147H4M0 -151V-143", 0.86, teal),
  ].join("")
}

export function cylinderHead() {
  const port = [
    // 燃烧室顶、气门座与气道，桥接缸盖的水套
    hatch("M0 146H-4L-8 118L-8 110H-15L-19 117L-14 165L-22 170L-24 174L-9 168L0 167Z"),
    hatch("M-78 209V170L-54 161Q-45 157-43 145L-45 122L-37 118L-34 144Q-32 159-40 169L-53 177V209Z"),
    path("M-78 196V154L-59 145Q-54 144-55 135L-59 118L-70 108V81M-69 169L-56 164Q-49 161-46 155", 1.17, pale),
    path("M-67 108L-56 109L-53 116Q-47 122-37 115L-42 89H-31L-27 103", 1.08, pale),
    path("M-72 74V60Q-72 47-60 47L-37 46Q-17 47-15 60L-6 99V112", 1.06, steel),
    path("M-67 74V61L-56 57L-57 71H-53L-49 95H-66L-65 108", 1.04, pale),
    path("M-50 182L-38 178M-41 181L-27 178M-53 196H-47V208", 0.87, steel),
  ].join("")
  return svg(
    217,
    216,
    guide("M130 0V208M43 184H210"),
    // 外轮廓与凸轮轴轴承盖
    path("M54 108V23H77L85 17H108L113 11H143L151 18H171L181 23H205V209H20V163L51 149L76 137L75 126Z", 1.4),
    path("M54 27H205M56 32H65M196 32H204M70 23V17H85V6H94V17M119 12V4H139V12M165 18V10H175V18", 0.99, pale),
    path("M68 23L80 26H97L102 21H114L118 25H142L147 20H158L164 26H180L187 23", 1.08, pale),
    hatch("M78 25L83 19H109L114 13H145L152 20H173L180 25H153L148 22H114L109 25Z", 0.8),
    // 进排气法兰
    path("M20 168H14V181H20M14 170H5V178H14M8 168V181M20 185H29V165L52 155L59 142", 1.02, pale),
    path("M20 201H33V180L52 172M25 186V200M0 174H30M43 156L78 140", 0.85, steel),
    hatch("M20 209V204H37V192L51 185V209ZM20 186V167L27 165V186Z"),
    path("M198 40H205M197 52H205M197 75H205M197 106H205M197 131H205M198 151H205", 1.04, pale),
    group("translate(130 0)", port, group("scale(-1 1)", port)),
    group("translate(103 183) rotate(-12)", valve()),
    group("translate(157 183) rotate(12) scale(-1 1)", valve()),
    // 火花塞
    path(
      "M127 49H133V73L136 78V87L140 91V101L136 104V122L134 126V150H126V126L124 122V104L120 101V91L124 87V78L127 73Z",
      1.18,
    ),
    path("M126 150V154H131V152M130 145V151M125 80H135M125 85H135M121 94H139M121 99H139M124 118H136", 0.97, pale),
    repeat(5, (i) => path(`M125 ${105 + 3 * i}l10 1`, 0.82, steel)),
    path("M127 157L124 160L129 159L126 164M133 156L136 161", 1.3, emerald),
    // 缸口与活塞冠部
    path("M77 209V188H99L117 192H143L160 188H183V209M81 207V193H99L117 197H143L161 193H179V207", 1.14),
    hatch("M77 188H99L117 192H143L161 188H183V193H161L143 197H117L99 193H77Z", 0.87),
    path("M77 202H86M174 202H183M82 207H88M172 207H179", 0.9, pale),
  )
}

export function bank() {
  const pitch = 51,
    first = 50
  const bore = [
    circle(0, 0, 21.9, 1.22),
    circle(0, 0, 24.7, 1.2, pale),
    guide("M-20 0H20M0 -20V20"),
    path("M-4 0H4M0 -4V4", 0.84, teal),
    repeat(2, (i) =>
      group(
        `scale(1 ${i ? -1 : 1})`,
        path("M-17 -22Q0 -35 17 -22L14 -29Q10 -32 6 -32H-7Q-13 -32-17 -22Z", 0.98, steel),
        path("M-8 -34L-5 -38H5L9 -34M-13 -39H-9M9 -39H14", 1, pale),
        circle(0, -35, 1.58, 0.92, pale),
      ),
    ),
  ].join("")
  const main = [
    path(
      "M23 74V37H33L37 31H73L77 33H112L116 30H169L175 33H213L218 28H230L235 34V114L229 120H215L207 126H169L160 122H111L101 126H69L59 122H37L34 117H23V92H13V69H23",
      1.18,
    ),
    path(
      "M24 69L28 65V42H36L40 36H70L77 39H104L116 35H168L174 38H214L222 32H229L231 38V110L225 115H212L204 120H171L163 117H110L100 120H72L62 117H40L37 112H28V93L24 88H16V73H24",
      0.92,
      pale,
    ),
    hatch(
      "M25 39H35L39 33H57V37H42L38 42H25ZM224 30H229L234 35V50H230V38H222ZM227 112L234 105V115L230 119H217L210 124H199V120H208L215 115Z",
      0.8,
    ),
    repeat(4, (i) => group(`translate(${first + i * pitch} 77)`, bore)),
    repeat(5, (i) =>
      group(
        `translate(${first - 25.5 + i * pitch} 77)`,
        repeat(2, (j) =>
          group(
            `scale(1 ${j ? -1 : 1})`,
            circle(0, -24.9, 3.5, 1.15),
            circle(0, -24.9, 5.7, 0.83, steel),
            path("M-4 -33L0 -36L4 -33", 1.03, pale),
            path("M-3 -16L0 -11L3 -16", 0.9, teal),
          ),
        ),
      ),
    ),
  ].join("")
  return svg(
    243,
    151,
    main,
    path("M22 34V8M232 26V8M7 67V32H30M7 95V128H35M25 120V141M229 123V141M76 31V7M178 30V7", 0.77, steel),
    dimension(22, 12, 0, 210, "4 × ⌀86"),
    dimension(7, 128, -90, 96, "188"),
    dimension(25, 138, 0, 204, "400"),
    path("M50 130V141M101 130V141M152 130V141M203 130V141M20 81H13M13 77H18", 0.9, pale),
    path("M119 29V22H125V29M134 29V22H141V29M44 123V130H58V124M189 126V130H203V126", 1.04),
  )
}

/** 理想四冲程循环。高低两条绝热线和两条等容线围成循环净功。 */
export function otto() {
  const a = 55,
    b = 166
  const y = (x: number, k: number) => 152 - k * ((a - 20) / (x - 20)) ** 1.4
  const curve = (k: number, reverse = false) =>
    repeat(b - a + 1, (i) => {
      const x = reverse ? b - i : a + i
      return "L" + x + " " + y(x, k).toFixed(3)
    })
  const upper = 122,
    lower = 66
  const cycle = "M55 30" + curve(upper) + curve(lower, true) + "Z"
  return svg(
    224,
    166,
    path("M20 159V6M12 152H198", 1.36),
    arrow(20, 5, -90, 8, white),
    arrow(200, 152, 0, 9, white),
    label(7, 22, "p", 20, white, true),
    label(211, 156, "V", 18, white, true),
    path(
      `M55 18V152M166 124V152M166 ${y(b, upper)}H188M166 ${y(b, lower)}H188`,
      0.94,
      pale,
      'stroke-dasharray="4 4"',
    ),
    hatch(cycle, 1.36),
    path(cycle, 1.18),
    arrow(a, 53, -90, 7, emerald),
    arrow(89, y(89, upper), 42, 7, emerald),
    arrow(74, y(74, lower), 226, 7, emerald),
    circle(a, y(a, upper), 2.53, 0.58, white, white),
    circle(a, y(a, lower), 2.42, 0.63, white, white),
    circle(b, y(b, upper), 2.12, 0.75, white, white),
    circle(b, y(b, lower), 2, 1, white),
    label(45, 31, "3"),
    label(45, 89, "2"),
    label(173, 132, "4"),
    label(181, 149, "1"),
    path("M20 31H25M20 86H25M20 120H25M85 152V157M116 152V157M142 152V157", 0.89, steel),
  )
}

export function harmonic() {
  const sine = (phase: number) =>
    "M" +
    repeat(
      149,
      (i) => (i ? "L" : "") + (i + 21) + " " + (49 - 25 * Math.sin((i * Math.PI) / 35 + phase)).toFixed(2),
    )
  return svg(
    175,
    97,
    path("M21 93V7M19 49H169", 1.2, pale, 'stroke-dasharray="6 3"'),
    path("M21 92V7", 1.2, pale),
    arrow(21, 5, -90, 7, white),
    arrow(21, 94, 90, 5),
    arrow(170, 49, 0, 7, white),
    label(9, 16, "x", 18, white, true),
    label(162, 37, "t", 17, white, true),
    path("M17 24H40M17 74H74M56 46V52M91 46V52M126 46V52M161 46V52", 0.85, steel),
    path("M38.5 24V49M73.5 74V49M108.5 24V49M143.5 74V49", 0.78, steel, 'stroke-dasharray="2 3"'),
    path(sine(0), 1.6),
    circle(38.5, 24, 2, 0.67, emerald, emerald),
    circle(108.5, 24, 2, 0.67, emerald, emerald),
    label(10, 28, "A", 11),
    label(10, 52, "0", 9),
    label(9, 78, "−A", 10),
  )
}
