// 最多每格半径一舱，让相邻舱中心至少相隔约六格，容得下 3×4 格的轿厢和顶灯。
export function wheelPlan(p: Readonly<Record<string, number>>) {
  const radius = Math.max(12, Math.min(36, Math.round(p.radius)))
  return { radius, cabins: Math.max(6, Math.min(radius, Math.round(p.cabins))) }
}
