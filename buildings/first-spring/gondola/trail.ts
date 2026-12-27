import { height } from "../basin/land.ts"
import { assembly, Detail } from "../works.ts"

type Stake = readonly [number, number]
type Step = { x: number; z: number; top: number; ground: number }

// 断面按地表高度实测。每一折都沿方块的正面相接，窄处也不用跳斜角。
// 从冰门西侧走过杉林，沿冰舌向北，到分水岭后再回头走上站的背坡。
const traverse: Stake[] = [
  [-259, -380],
  [-259, -405],
  [-257, -405],
  [-257, -409],
  [-255, -409],
  [-255, -414],
  [-254, -414],
  [-254, -424],
  [-255, -424],
  [-255, -434],
  [-256, -434],
  [-256, -442],
  [-258, -442],
  [-258, -450],
  [-257, -450],
  [-257, -459],
  [-259, -459],
  [-259, -464],
  [-260, -464],
  [-260, -475],
  [-263, -475],
  [-263, -484],
  [-260, -484],
  [-260, -496],
  [-270, -496],
  [-270, -498],
  [-283, -498],
  [-283, -500],
  [-292, -500],
  [-292, -496],
  [-295, -496],
  [-295, -494],
  [-296, -494],
  [-296, -483],
  [-299, -483],
  [-299, -482],
  [-300, -482],
  [-300, -480],
  [-320, -480],
  [-320, -482],
  [-327, -482],
  [-327, -489],
  [-335, -489],
  [-335, -494],
  [-336, -494],
  [-336, -497],
  [-342, -497],
  [-342, -496],
  [-351, -496],
  [-351, -493],
  [-354, -493],
  [-354, -484],
  [-356, -484],
  [-356, -478],
  [-363, -478],
  [-363, -483],
  [-381, -483],
  [-381, -462],
  [-368, -462],
  [-368, -461],
]

export function footsteps(): Step[] {
  const path: Step[] = []
  let [x, z] = traverse[0]
  function measure() {
    const ground = height(x, z)
    path.push({ x, z, top: ground, ground })
  }
  measure()
  for (const [u, v] of traverse.slice(1)) {
    while (x !== u || z !== v) {
      x += Math.sign(u - x)
      z += Math.sign(v - z)
      measure()
    }
  }
  // 平整两个转脚台，把每一步的最大高差控制为一格。只架高，不削掉雪面或冰顶。
  const limits = new Map([
    ["-256,-409", 24],
    ["-254,-414", 29],
    ["-368,-462", 161],
    ["-368,-461", 161],
  ])
  for (const p of path) p.top = Math.max(p.ground, limits.get(p.x + "," + p.z) ?? p.ground)
  for (let i = 1; i < path.length; i++) path[i].top = Math.max(path[i].top, path[i - 1].top - 1)
  for (let i = path.length - 2; i >= 0; i--) path[i].top = Math.max(path[i].top, path[i + 1].top - 1)
  return path
}

class Outcrops {
  details = new Detail()
  path = footsteps()
  deck = new Map<string, Step>()
  constructor() {
    for (const step of this.path) this.deck.set(step.x + "," + step.z, step)
  }
  level(x: number, z: number) {
    return this.deck.get(x + "," + z)!.top
  }
  tread(x: number, z: number, top: number, fill = "plank") {
    const ground = height(x, z)
    if (top <= ground) return
    const key = x + "_" + z
    const q = this.details
    q.rect("tread" + key, fill, x, top - 1, z, x + 1, top, z + 1)
    if (top - ground > 1) q.rect("sill" + key, "trim", x, top - 2, z, x + 1, top - 1, z + 1)
  }
  foot(x: number, z: number, top: number) {
    const h = height(x, z)
    if (top <= h) return
    const key = x + "_" + z
    const q = this.details
    q.rect("shoe" + key, "dark", x, h, z, x + 1, h + 1, z + 1)
    if (top > h + 1) q.rect("stake" + key, "trim", x, h + 1, z, x + 1, top, z + 1)
  }
  // 贴山的一侧是岩钉，临空的一侧用钢索，拐角销子涂橙漆。
  rope(x: number, z: number, top: number, anchor = false) {
    const ground = height(x, z)
    const q = this.details
    top = Math.max(top, ground)
    const id = x + "_" + z
    if (ground < top) q.rect("edge" + id, anchor ? "brass" : "dark", x, top - 1, z, x + 1, top, z + 1)
    if (anchor) {
      this.foot(x, z, top - 1)
      q.rect("hook" + id, "wood", x, top, z, x + 1, top + 1, z + 1)
      q.rect("tip" + id, "blaze", x, top + 1, z, x + 1, top + 2, z + 1)
    } else {
      q.rect("cord" + id, "wire", x, top, z, x + 1, top + 2, z + 1)
    }
  }
}

function narrows() {
  const g = new Outcrops()
  // 陡坎与乱石地只在落脚格补石阶。冰门边、悬崖上和末段改用双人木梯。
  for (const { x, z, top, ground } of g.path) {
    const repair = ground + 1 === top && x < -270 && z < -468 && x > -380
    g.tread(x, z, top, repair ? "stone" : "plank")
  }
  for (let z = -385; z >= -393; z--) {
    const h = g.level(-259, z)
    g.tread(-258, z, h)
    g.rope(-257, z, h, z === -385 || z === -389 || z === -393)
    if (z === -387 || z === -391) g.foot(-259, z, h - 2)
  }
  // 冰洞之上有两处短悬梯，回折时共用一方小平台。
  for (let z = -405; z >= -408; z--) {
    const h = g.level(-257, z)
    g.tread(-256, z, h)
    if (z >= -407) g.rope(-255, z, h, z !== -406)
  }
  g.tread(-255, -408, 24)
  g.tread(-254, -408, 24)
  g.rope(-254, -407, 24)
  g.rope(-253, -408, 24, true)
  for (let z = -409; z >= -420; z--) {
    const h = z >= -414 ? g.level(-255, z) : g.level(-254, z)
    if (z > -414) g.tread(-254, z, h)
    g.rope(-253, z, h, z === -412 || z === -416 || z === -420)
    if (z === -409 || z === -411) g.foot(-255, z, h - 2)
  }
  return g.details
}

function ridge() {
  const g = new Outcrops()
  // 冰碛上的三道横切，索链只在暴露的边缘延伸。
  for (let z = -481; z <= -480; z++) {
    const h = g.level(-300, z)
    g.tread(-299, z, h)
    g.rope(-298, z, h, z === -481)
  }
  for (let x = -299; x >= -301; x--) g.rope(x, -479, 97, x !== -300)
  for (let x = -310; x >= -320; x--) g.rope(x, -479, g.level(x, -480), (x + 310) % 5 === 0)
  for (let z = -492; z <= -484; z++) {
    const h = g.level(-354, z)
    if (z >= -487) g.tread(-353, z, h)
    g.rope(z >= -487 ? -352 : -353, z, h, z === -492 || z === -488 || z === -484)
  }
  for (let z = -483; z <= -478; z++) {
    const h = g.level(-356, z)
    g.tread(-355, z, h)
    g.rope(-354, z, h, z === -483 || z === -478)
    if (z === -481) g.foot(-355, z, h - 2)
  }
  return g.details
}

function switchback() {
  const g = new Outcrops()
  const q = g.details
  // 北坡最后一道折返。长跨搭在三角支架上，下方仍可看清山脊。
  for (let z = -471; z <= -462; z++) {
    const h = g.level(-381, z)
    g.tread(-382, z, h)
    g.rope(-383, z, h, z === -471 || z === -466 || z === -462)
  }
  for (let x = -380; x <= -368; x++) {
    const h = g.level(x, -462)
    g.tread(x, -463, h)
    const post = [-380, -376, -372, -368].includes(x)
    g.rope(x, -464, h, post)
    if (x < -369) g.rope(x, -461, h, post)
    if (post) {
      g.foot(x, -462, h - 2)
      if (x > -380) {
        q.tube("knee" + x, "blueSteel", [
          [x - 2.5, h - 6.5, -461.5],
          [x + 0.5, h - 2.5, -461.5],
        ])
        q.tube(
          "tie" + x,
          "steel",
          [
            [x + 0.5, h - 8.5, -463.5],
            [x - 2.5, h - 5.5, -463.5],
          ],
          0.77,
        )
      }
    }
  }
  for (const x of [-367, -366]) {
    for (let z = -463; z <= -461; z++) g.tread(x, z, 161)
    g.rope(x, -464, 161)
  }
  for (let z = -463; z <= -461; z++) g.rope(-365, z, 161, z === -461)
  g.tread(-369, -461, 161)
  g.foot(-367, -462, 159)
  q.rect("beam", "dark", -369, 158, -463, -364, 159, -460)
  q.tube("arch", "blueSteel", [
    [-367.5, 151.5, -461.5],
    [-365.5, 157.5, -461.5],
  ])
  q.box("gateLight", "cream", [-364.5, 163.5, -460.5], [1, 1, 1])
  return q
}

function cairns() {
  const q = new Detail()
  // 雪地不铺路，以短橙桩和小石堆引路。经过林荫时，矮桩给枝叶留出空间。
  const poles: Stake[] = [
    [-260, -397],
    [-260, -403],
    [-256, -429],
    [-257, -436],
    [-257, -444],
    [-256, -451],
    [-258, -458],
    [-259, -465],
    [-261, -472],
    [-264, -478],
    [-264, -484],
    [-259, -489],
    [-259, -496],
    [-265, -495],
    [-270, -499],
    [-277, -497],
    [-283, -501],
    [-291, -501],
    [-291, -496],
    [-295, -493],
    [-295, -487],
    [-295, -483],
    [-303, -481],
    [-309, -481],
    [-326, -481],
    [-328, -488],
    [-334, -490],
    [-334, -493],
    [-338, -498],
    [-345, -495],
    [-351, -497],
    [-353, -492],
    [-362, -477],
    [-364, -482],
    [-371, -484],
    [-378, -482],
    [-382, -480],
    [-380, -474],
  ]
  for (const [i, [x, z]] of poles.entries()) {
    const h = height(x, z)
    const key = x + "_" + z
    const tall = i % 4 === 1
    q.box("pin" + key, tall ? "stone" : "trim", [x + 0.5, h + 0.5, z + 0.5], [1, 1, 1])
    q.box("paint" + key, "blaze", [x + 0.5, h + 1.5, z + 0.5], [1, 1, 1])
    if (tall) q.box("lamp" + key, "lightPipe", [x + 0.5, h + 2.5, z + 0.5], [1, 1, 1])
  }
  // 树冠下与盲弯的补充桩，杆高区别于主桩，以便上、下山时都看得到。
  for (const [x, z, cap] of [
    [-254, -425, 35],
    [-261, -465, 57],
    [-346, -497, 104],
    [-299, -485, 99],
    [-257, -438, 37],
    [-356, -485, 114],
    [-355, -493, 103],
    [-295, -497, 90],
    [-362, -484, 127],
    [-329, -490, 99],
    [-313, -481, 102],
    [-335, -488, 94],
    [-298, -484, 94],
    [-311, -481, 100],
  ]) {
    const key = x + "_" + z
    q.rect("shaft" + key, "wood", x, height(x, z), z, x + 1, cap, z + 1)
    q.box("reflector" + key, "blaze", [x + 0.5, cap + 0.5, z + 0.5], [1, 1, 1])
  }
  for (const [x, z] of [
    [-262, -382],
    [-263, -498],
    [-374, -484],
  ]) {
    const n = new Detail()
    const h = height(x, z)
    n.box("foot", "stone", [0.5, 0.5, 0.5], [1, 1, 1])
    n.box("haft", "wood", [0.5, 2.5, 0.5], [1, 3, 1])
    n.box("band", "chalk", [0.5, 2.5, 0.5], [1, 1, 1])
    n.box("light", "cream", [0.5, 4.5, 0.5], [1, 1, 1])
    n.box("flag", "blaze", [2, 3.5, 0.5], [2, 1, 1])
    n.box("flutter", "stripe", [1.5, 2.5, 0.5], [1, 1, 1])
    q.add("staff" + x, n, { translate: [x, h, z] }, "雪深标尺")
  }
  return q
}

export function footpath() {
  const g = new Detail()
  g.add("steps", narrows(), undefined, "冰门栈道与踏石")
  g.add("ridge", ridge(), undefined, "分水岭的系绳")
  g.add("return", switchback(), undefined, "上站北梯")
  g.add("pins", cairns(), undefined, "橙色雪标")
  return assembly("trail", g.list, undefined, "松明径 · 从冰川西缘到山口")
}
