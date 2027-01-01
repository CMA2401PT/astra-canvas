import { survey } from "@/projects/worlds/voyage/causeway/path.ts"
import { ascentPath } from "../ascent/path.ts"

// 两股向上盘旋的线，一股是临空的朱栏，一股是有住户的石巷。
// 巷口从雪谷桥的北面起步，折返时在机尾下与朱栏相遇。
export const alley=survey([
  [-220.5,12,41.5],[-220.5,12,31],[-245,23,12],[-266,42,-19],[-269,63,-56],
  [-257,84,-95],[-227,105,-123],[-194,125,-146],[-154,145,-160],[-125,161,-180],
  [-93,178,-196],[-59,196,-208],[-28,212,-224],[8,231,-235],[40,248,-250],
  [54,263,-275],[39,277,-298],[9,292,-305],[-37,316,-294],[-75,339,-268],
  [-125,365,-239],[-173,391,-198],[-209,417,-150],[-225,442,-90],[-230,464,-26],
  [-227,486,28],[-221,501,61],[-218.5,506.5,73],[-218.5,506.5,77.5],
])

export interface Reach {
  name:string
  path:typeof alley
  begin:number
  end:number
  sign:number
}

export const levels:Reach[]=[
  {name:"海风街",path:alley,begin:18,end:alley.length-23,sign:1},
  {name:"云下街",path:ascentPath,begin:1435,end:1664,sign:-1},
  {name:"云上街",path:ascentPath,begin:2162,end:2405,sign:-1},
]
