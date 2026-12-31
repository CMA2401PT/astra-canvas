import { defineBuilding } from "astra-canvas"
import { lens, translated } from "./craft.ts"
import { home, morning, shore, delta, thrower, otherEnd, pastEye } from "./sites.ts"
import shell, { shellSeed } from "./shell/scene.ts"
import room, { windowCameras } from "./window/scene.ts"
import orbit, { repriseCameras } from "./reprise/scene.ts"
import sky, { slope } from "./daybreak/scene.ts"
import keel from "./keel/scene.ts"
import sea from "./tidepool/scene.ts"
import rest, { seat } from "./rest/scene.ts"
import arcade from "./causeway/scene.ts"
import weather from "./weather/scene.ts"
import port from "./harbor/scene.ts"
import child from "./ball/scene.ts"
import plane, { swiftCameras } from "./swift/scene.ts"
import flight from "./flight/scene.ts"
import kites from "./pennants/scene.ts"
import traveler, { travelerCameras, travelerSight } from "./traveler/scene.ts"
import { midway } from "./causeway/path.ts"
import letter from "./letter/scene.ts"

export default defineBuilding({
  name:"远航 · 1.08 格", namespace:"voyage", seed:108, environment:"ink",
  params:{ sky:1, limb:1, skySeed:shellSeed, star:0, light:0 },
  build({place,params}){
    return [
      place("sky",sky,{params:{sky:params.sky,limb:params.limb}}),
      place("tide",sea),
      place("keel",keel),
      place("weather",weather),
      place("harbor",port),
      place("kites",kites),
      place("arcade",arcade),
      place("traveler",traveler,{transform:{translate:midway}}),
      place("child",child,{transform:{translate:thrower}}),
      place("swift",plane,{transform:{translate:delta}}),
      place("flight",flight),
      place("shell",shell,{seed:shellSeed,transform:{translate:shore},params:{skySeed:params.skySeed,star:params.star}}),
      place("neon",rest,{transform:{translate:seat},params:{light:params.light}}),
      place("reprise",orbit,{transform:{translate:morning},params:{showSun:0}}),
      place("window",room,{transform:{translate:home},params:{showSun:0}}),
      place("letter",letter,{transform:{translate:home}})
    ]
  },
  cameras:[
    { ...lens("voyage","从随机之海出发",[0,337+slope*1500,1500],[0,337,0],42,838), fitAspect:.68,avoidPanels:true },
    ...translated(windowCameras,home),
    lens("neon","不等提示，也不问落点",[115.6,12.2,101.6],[97.5,7.7,108.9],68),
    lens("catch","有人在下面接着",[-99.5,17.62,163.5],[-101,46,147],83),
    lens("bindery","装订室的窗",[-114.5,24.62,17.5],[-108,38,146],52),
    lens("three-lights","三盏灯",[-158.91,549.46,106.43],[185,648,-125],25.5),
    lens("return","从太阳这一边",otherEnd,pastEye,5.4),
    lens("red-rail","她的手还扶着朱栏",otherEnd,[-158,530,106],14),
    ...repriseCameras(morning),
    lens("encounter","第一次用手遮住阳光",[-149,541,137],[-138,544.5,104],65),
    ...translated([...travelerCameras,travelerSight],midway),
    ...kites.cameras!, ...flight.cameras!,
    ...keel.cameras!,
    ...translated(room.cameras!.filter(c=>["house","deck"].includes(c.id)),home),
    ...swiftCameras(delta),
    ...port.cameras!,
    ...translated(child.cameras!,thrower),
    ...translated(shell.cameras!,shore),
    ...translated(rest.cameras!,seat)
  ]
})
