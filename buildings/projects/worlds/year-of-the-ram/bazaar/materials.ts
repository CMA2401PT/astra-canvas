import type { Palette } from "astra-canvas"

export const timber: Palette = {
  cedar: { name: "丹梁", color: "#a34a2b", pattern: "plank" },
  jamb: { name: "朱漆柱", color: "#c63229" },
  plum: { name: "红木", color: "#832b23", pattern: "grain" },
  beam: { name: "栗梁", color: "#532821", pattern: "grain" },
  wood: { name: "杉木", color: "#9d5e37", pattern: "plank" },
  carve: { name: "翘榫", color: "#d0813e", pattern: "plank" },
  bamboo: { name: "竹篾", color: "#d6b665", pattern: "plank" },
  ink: { name: "漆墨", color: "#261b22" },
  paper: { name: "皓墙", color: "#fff2d9" },
  case: { name: "赭梁影", color: "#663323", pattern: "plank" },
  rail: { name: "朱栏", color: "#b0392e", shape: "fence" },
  screen: { name: "乌檀隔扇", color: "#462621", shape: "fence" },
  rattan: { name: "竹格", color: "#e9af52", shape: "fence" },
  copper: { name: "花格", color: "#a5562e", shape: "fence" },
  plank: { name: "木级", color: "#915029", shape: "slab", pattern: "plank" },
  step: { name: "卷檐", color: "#643321", shape: "slab" },
  ginger: { name: "斗拱", color: "#be4730", shape: "slab" },
  table: { name: "供案", color: "#ae7143", shape: "slab" },
  paperWindow: { name: "明瓦", color: "#ffcd77", pattern: "glass", opacity: 0.67, glow: 0.28 },
  amberWindow: { name: "蜜黄窗", color: "#f09028", pattern: "glass", opacity: 0.63, glow: 0.23 },
}

export const tiles: Palette = {
  teal: { name: "黛青筒瓦", color: "#174e52", pattern: "tile" },
  tealHalf: { name: "黛青滴水", color: "#206367", shape: "slab", pattern: "tile" },
  clay: { name: "黛瓦", color: "#26444a", pattern: "tile" },
  clayHalf: { name: "乌檐", color: "#33515b", shape: "slab", pattern: "tile" },
  ridge: { name: "绿釉瓦垄", color: "#2b8278", pattern: "tile" },
  ridgeHalf: { name: "绿釉瓦当", color: "#459786", shape: "slab", pattern: "tile" },
  blue: { name: "碧玉", color: "#408797", pattern: "tile" },
  blueHalf: { name: "碧瓦", color: "#499895", shape: "slab", pattern: "tile" },
}

export const stone: Palette = {
  ivory: { name: "汉白玉", color: "#e7ded0" },
  ring: { name: "石刻", color: "#d6c4aa" },
  stone: { name: "月白阶", color: "#bcafa9", pattern: "tile" },
  slate: { name: "乌砖", color: "#5a595f", pattern: "tile" },
  ash: { name: "石阶", color: "#988984", pattern: "tile" },
  pave: { name: "香砖", color: "#ad9e98", pattern: "brick" },
  slab: { name: "青阶", color: "#938d8c", shape: "slab" },
  marble: { name: "白石级", color: "#f1e7d8", shape: "slab" },
  railStone: { name: "白石栏", color: "#c7b9ad", shape: "fence" },
  river: { name: "海心蓝", color: "#205974" },
  cobalt: { name: "靛蓝", color: "#18365b" },
}

export const festival: Palette = {
  scarlet: { name: "绯红锦", color: "#f32924", glow: 0.13 },
  crimson: { name: "绛红缎", color: "#bd2520" },
  brocade: { name: "朱花斜纹", color: "#c23326" },
  yellow: { name: "明黄穗", color: "#f3ad24" },
  tangerine: { name: "橘纱", color: "#ff6f11" },
  glaze: { name: "胭脂纱", color: "#fa3229", pattern: "glass", opacity: 0.74, glow: 0.26 },
  light: { name: "蜜灯", color: "#fff0a2", glow: 0.93 },
  flame: { name: "橘灯", color: "#ffa237", glow: 0.92 },
  wick: { name: "花格灯", color: "#ffb13d", glow: 0.85 },
  silk: { name: "珠光纸", color: "#ffeae1", glow: 0.89 },
  ice: { name: "碧灯", color: "#96f8f1", glow: 0.9 },
  gold: { name: "鎏金", color: "#fac13f", pattern: "metal", glow: 0.16 },
  foil: { name: "金叶", color: "#e59d26", pattern: "metal" },
  gilt: { name: "金沿", color: "#eeb442", shape: "slab" },
  rope: { name: "灯绳", color: "#d59442", shape: "fence" },
  hook: { name: "坠金", color: "#e3a832", shape: "slab" },
  chain: { name: "挑灯铜钩", color: "#c16b26", shape: "fence" },
  tassel: { name: "朱穗", color: "#cc2623", shape: "fence" },
  pendant: { name: "吊灯", color: "#f9b045", shape: "fence", glow: 0.87 },
  lamp: { name: "小宫灯", color: "#ffb142", shape: "fence", glow: 0.93 },
  bells: { name: "编钟", color: "#d6a341", glow: 0.12 },
  ribbon: { name: "青绔", color: "#169293" },
  turquoise: { name: "宝石绿", color: "#19b4a4" },
}

export const lotus: Palette = {
  petal: { name: "桃蕊", color: "#ff82a3" },
  petalTip: { name: "芙蓉粉", color: "#ffc4c1", pattern: "plank" },
  rose: { name: "蔷薇", color: "#df396d" },
  cream: { name: "月纱", color: "#fff3dd" },
}

export const grove: Palette = {
  leaves: { name: "蕙兰", color: "#438657", pattern: "leaf" },
  green: { name: "绿篱", color: "#447038", pattern: "leaf" },
  grass: { name: "苔坪", color: "#709342" },
  ivy: { name: "冬青", color: "#34604b", pattern: "leaf" },
  bark: { name: "老梅", color: "#553731", pattern: "grain" },
  knots: { name: "树结", color: "#654447", pattern: "grain" },
  blossom: { name: "早梅", color: "#ffadc3", pattern: "leaf" },
  floret: { name: "盆景", color: "#f96279", shape: "flower" },
  lotus: { name: "绣球", color: "#6f9635", shape: "flower" },
  rhodo: { name: "海棠", color: "#ef4522", shape: "flower" },
  fern: { name: "苔盆", color: "#438c43", shape: "flower" },
  cherry: { name: "落英", color: "#ffa0bf", pattern: "glass", opacity: 0.58 },
}

export const pond: Palette = {
  pool: { name: "碧水", color: "#2990aa", pattern: "water", opacity: 0.77 },
  tile: { name: "绿瓷池", color: "#1c7b82", pattern: "tile" },
  lotusPad: { name: "荷叶", color: "#5d923e" },
  bud: { name: "水花", color: "#ffa09e", shape: "slab" },
  bank: { name: "池沿", color: "#bfafa5", shape: "slab" },
  jade: { name: "霁青", color: "#2c6762" },
}

export const wares: Palette = {
  crate: { name: "竹笼", color: "#975426", pattern: "grain" },
  garnish: { name: "满筐", color: "#e89e2d" },
  lime: { name: "青瓜", color: "#89a436" },
  bundle: { name: "稻草", color: "#d99e25" },
  pot: { name: "瓷壶", color: "#99512a" },
  jug: { name: "茶盏", color: "#b15931", shape: "flower" },
  cake: { name: "糕点", color: "#ffedcf", shape: "slab" },
  brass: { name: "金桔", color: "#f5881b", shape: "flower" },
  peony: { name: "供花", color: "#f3b42d", shape: "flower" },
  candle: { name: "蜡烛", color: "#ffd853", shape: "flower", glow: 0.63 },
  book: { name: "书架", color: "#955450", pattern: "plank" },
  rug: { name: "朱毯", color: "#cb2929", shape: "slab" },
  mat: { name: "靛毯", color: "#17888e", shape: "slab" },
  seat: { name: "竹凳", color: "#c6a04c", shape: "slab" },
}

export const vocation: Palette = {
  bench: { name: "工作台", color: "#a64f2a" },
  kettle: { name: "茶釜", color: "#534543" },
  tea: { name: "水缸", color: "#4f5353" },
  furnace: { name: "炉灶", color: "#545454" },
  smith: { name: "锻冶台", color: "#3e3027" },
  anvil: { name: "铁砧", color: "#554549" },
  cutter: { name: "切石机", color: "#a78164" },
  blast: { name: "高炉", color: "#5d5a5b" },
  stove: { name: "烟熏炉", color: "#655144" },
  loom: { name: "绫机", color: "#a36e4b" },
  ender: { name: "末影箱", color: "#334349" },
  map: { name: "舆图", color: "#825231" },
  spell: { name: "附魔台", color: "#4f2041" },
  note: { name: "乐器", color: "#993f28" },
  record: { name: "唱机", color: "#603728" },
}

export const switches: Palette = {
  button: { name: "石钮", color: "#938877", shape: "flower" },
  dark: { name: "未点灯", color: "#975332", pattern: "metal" },
}
