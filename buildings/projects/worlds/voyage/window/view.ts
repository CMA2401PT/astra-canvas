import type { Camera, Point } from "astra-canvas"

// 全部为屋内局部坐标。来时由西往东，向右侧挪一步是 +Z。
export const windowDoor: Point = [-32, 6, 0]
export const windowFeet: [Point, Point] = [[15.5, 14, 0.5], [15.5, 14, 1.58]]
export const windowEyes: [Point, Point] = [eyeAt(windowFeet[0]), eyeAt(windowFeet[1])]
export const homeSun: Point = [242, 11, -45]
export const blueStar: Point = [74.5, 22.5, 20.5]
export const chimeCell: Point = [24, 16, 3]

function eyeAt([x, y, z]: Point): Point {
  return [x, y + 1.62, z]
}

// 同一个注视点、同一副镜头、不移动任何景物。太阳落在窗外的左上三分之一。
export const windowCameras: Camera[] = windowEyes.map((eye, i) => ({
  id: i ? "window-right" : "window-left",
  name: i ? "往右 1.08 格" : "一起看",
  eye,
  target: [242, -18, 7],
  fov: 56,
  rect: [0, 0, 1, 1],
}))
