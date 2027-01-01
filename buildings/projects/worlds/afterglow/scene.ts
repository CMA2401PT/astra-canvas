import { defineBuilding, type Camera } from "astra-canvas"
import { lens, translated, offset } from "@/shared/lib/joinery.ts"
import { otherEnd, pastEye } from "@/projects/worlds/voyage/sites.ts"
import { shore, thrower, lift, walker, gallery, jet, jetScale, sun, inJet, childScale, inCast } from "./stations.ts"
import sky from "@/projects/worlds/voyage/daybreak"
import { plate } from "./moon/seats.ts"
import child from "@/projects/worlds/voyage/ball"
import chamber, { shellSeed } from "@/projects/worlds/voyage/shell/scene.ts"
import traveler, { travelerSight, travelerCameras } from "@/projects/worlds/voyage/traveler/scene.ts"
import press from "./press/scene.ts"
import port from "./harbor/scene.ts"
import airplane, { swiftCameras } from "@/projects/worlds/voyage/swift/scene.ts"
import windowRoom from "./moon/scene.ts"
import letter from "@/projects/worlds/voyage/letter"
import orbit, { repriseCameras } from "@/projects/worlds/voyage/reprise/scene.ts"
import rest, { seat } from "@/projects/worlds/voyage/rest/scene.ts"
import sea from "./water/scene.ts"
import ridge from "./ridge/scene.ts"
import clouds from "./clouds/scene.ts"
import valley from "./valley/scene.ts"
import library from "./library/scene.ts"
import probe, { probeSite } from "./probe/scene.ts"
import ascent from "./ascent/scene.ts"
import passage from "./passage/scene.ts"
import highstreet from "./highstreet/scene.ts"

const photo = (c: Camera): Camera => ({ ...c, rect: [0, 0, 1, 1] })
export const flightCameras: Camera[] = swiftCameras().map((c) => ({
  ...c,
  eye: inJet(c.eye),
  target: c.id === "swift-window" || c.id === "swift-companion" ? sun : inJet(c.target),
  ...(c.ortho ? { ortho: c.ortho * jetScale } : {}),
}))

const main: Camera[] = [
  { ...lens("whole", "和你看同一颗太阳", [0, 1192, 3200], [0, 462, 0], 36, 1240), fitAspect: 1.34, avoidPanels: true },
  { ...lens("voyage", "从海里长出的楼梯", [15, 1087, 3200], [10, 468, 0], 38, 1187), fitAspect: 0.704 },
  lens("books", "越过纸的边缘", [-20, 204, 946], [0, 112, -50], 33, 406),

  lens("harbour", "日光写过的城", [-206, 305, 986], [9, 79, -29], 40),
  lens("north", "山海之间", [27, 142, 720], [34, 89, 0], 47),
  lens("takeoff", "快过昨天", [108, 577, 654], [33, 495, 220], 31),
  lens("meeting", "她望过去的方向", [-179, 824, 179], [-134, 830, 95], 49),
  lens("three", "从指缝望出去", [-158.91, 837.46, 106.43], [185, 936, -125], 25.5),
  lens("return", "太阳看见了什么", offset(otherEnd, lift), offset(pastEye, lift), 5.4),
  lens("rail", "归途", offset(otherEnd, lift), [-158, 818, 106], 14),
  lens("observatory", "第一次看见太阳", [-305, 895, 313], [18, 873, 0], 40),
  lens("crescent", "悬挂在月牙上的家", [-101, 937, 419], [-39, 913, -25], 31),
  lens("throw", "风从哪儿来", [-134, 59, 246], [-103, 51, 347], 47),
  lens("arm", "球从手里飞出去", [-86, 29, 409], [-92, 68, 346], 53),
  lens("farther", "再远一点", [-149, 23, 412], [-85, 68, 333], 65),
  lens("palm", "孩子与海", [-15, 65, 451], [-98, 55, 351], 42),
  lens("neon", "不等提示，也不问落点", [115.6, 12.2, 101.6], [97.5, 7.7, 108.9], 68),
  lens("bindery", "书灯", [-76.5, 62.62, -15.5], [-75, 53, 16], 75),
  lens("yesterday", "又回到昨天", [-1.5, 134.62, -75.5], [0, 115, -41], 72),
  lens("text", "推窗", [84.5, 188.62, -88.5], [28, 101, 52], 74),
]

export default defineBuilding({
  name: "远航 · 和你看同一颗太阳",
  namespace: "first-light",
  seed: 240108,
  environment: "ink",
  params: { clouds: 1, sea: 1, star: 0, light: 0 },
  build({ place, params }) {
    return [
      ...(params.sea ? [place("sea", sea), place("ridge", ridge)] : []),
      ...(params.clouds ? [place("clouds", clouds)] : []),
      place("sky", sky, { transform: { translate: lift }, params: { sky: 0, limb: 0 } }),
      place("harbor", port),
      place("press", press),
      place("valley", valley),
      place("library", library),
      place("passage", passage),
      place("ascent", ascent),
      place("highstreet", highstreet),
      place("traveler", traveler, { transform: { translate: walker } }),
      place("child", child, { transform: { translate: thrower, scale: childScale } }),
      place("swift", airplane, { transform: { translate: jet, scale: jetScale } }),
      place("shell", chamber, {
        seed: shellSeed,
        transform: { translate: shore },
        params: { star: params.star, skySeed: shellSeed },
      }),
      place("neon", rest, { transform: { translate: seat }, params: { light: params.light } }),
      place("reprise", orbit, { transform: { translate: gallery }, params: { showSun: 0 } }),
      place("window", windowRoom),
      place("letter", letter, { transform: { translate: plate } }),
      place("probe", probe, { transform: { translate: probeSite } }),
    ]
  },
  cameras: [
    ...main,
    ...windowRoom.cameras!,
    ...translated([...travelerCameras, travelerSight], walker),
    ...translated(probe.cameras!, probeSite).filter((c) => c.id !== "drift"),
    ...flightCameras,
    ...repriseCameras(gallery),
    ...valley.cameras!,
    ...library.cameras!,
    ...ascent.cameras!,
    ...highstreet.cameras!,
    ...clouds.cameras!,
    ...sea.cameras!,
    ...ridge.cameras!,
    ...passage.cameras!,
    ...port.cameras!,
    ...press.cameras!,
    ...child
      .cameras!.filter((c) => c.id !== "throw")
      .map((c) => ({
        ...c,
        eye: inCast(c.eye),
        target: inCast(c.target),
        ...(c.ortho ? { ortho: 47 * childScale } : {}),
      })),
    ...translated(rest.cameras!, seat),
    ...translated(chamber.cameras!, shore),
  ].map(photo),
})
