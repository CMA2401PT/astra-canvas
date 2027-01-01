import { defineBuilding } from "astra-canvas"
import { lens } from "@/shared/lib/joinery.ts"
import { pigments } from "./stone.ts"
import { novels, pages } from "./folio.ts"
import { rotunda } from "./rotunda.ts"
import { town } from "./street.ts"
import { esplanade, orchard } from "./garden.ts"
import { works } from "./works.ts"
import { terraces, promontory, pressWharf } from "./quays.ts"

const panels = [
  terraces(), promontory(), pressWharf(), esplanade(), orchard(), ...town(), works(), ...novels.map(rotunda), ...novels.map(pages),
]

export default defineBuilding({
  name:"晨版 · 三本书沿石阶升起",namespace:"first-bay",environment:"ink",
  palette:pigments, fills:Object.fromEntries(panels.map(p=>[p.part.id,p.fill])),
  build:()=>panels.map(p=>p.part),
  cameras:[
    lens("flowers","当春天抵达海边",[-210.5,37.62,173.5],[-185,44,135],71),
    lens("under-boughs","树影下的一封信",[-215,43,184],[-183,51,132],71),
    lens("botany","风从花园那边吹来",[-377,97,291],[-182,35,156],45),
    lens("sea-wall","沿着堤岸",[-52,21,276],[-133,22,182],65),
    lens("clock-face","十一点五十九分",[125,110,180],[148,78,0],39),
    lens("clock-hall","日出以前的摆锤",[160.5,8.62,16.5],[159,44,1],75),
    lens("clock-stair","听钟表厂的心跳",[149.5,51.62,-8.5],[163,44,7],61),
    lens("clockwork","长桥尽头",[62,81,-22],[145,84,-19],62),
    lens("shore","在这里投球",[-163,67,573],[-71,82,183],44),
    lens("book","书页迎风",[58,242,694],[0,115,-42],34),
    lens("folio","三页书",[54,489,502],[0,137,-42],38),
    lens("letterpress","扉页",[-164,201,147],[-76,98,19],49),
    lens("port","街廊",[-312,152,302],[-8,100,-14],48),
  ]
})
