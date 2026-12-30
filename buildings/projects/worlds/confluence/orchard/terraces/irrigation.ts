// 水槽只开在平垄或缓坡上。先沿田埂选位置，每次照顾尽量多的麦穗；
// 槽下及四邻须有实地，多余的孤零边角留给晾晒的干草。
export function irrigate(use: Uint8Array, height: Int16Array, width: number) {
  const wet = new Uint8Array(use.length)
  const beds = new Uint8Array(use.length)
  for (let i = 0; i < use.length; i++) {
    if (use[i] !== 3 && use[i] !== 4) continue
    const y = height[i]
    beds[i] = +(height[i - 1] >= y && height[i + 1] >= y && height[i - width] >= y && height[i + width] >= y)
  }
  function reach(j: number, fill: boolean) {
    let count = 0
    const y = height[j]
    for (let dz = -4; dz <= 4; dz++)
      for (let dx = -4; dx <= 4; dx++) {
        const k = j + dz * width + dx
        if (use[k] !== 4 || wet[k] || (height[k] !== y && height[k] !== y - 1)) continue
        if (fill) wet[k] = 1
        count++
      }
    return count
  }
  for (let i = 0; i < use.length; i++) {
    if (use[i] !== 4 || wet[i]) continue
    let best = -1,
      efficiency = 0
    const y = height[i]
    for (let dz = -4; dz <= 4; dz++)
      for (let dx = -4; dx <= 4; dx++) {
        const j = i + dz * width + dx
        if (!beds[j] || (height[j] !== y && height[j] !== y + 1)) continue
        const score = reach(j, false) + (use[j] === 3 ? 9 : 0)
        if (score > efficiency) {
          best = j
          efficiency = score
        }
      }
    if (best < 0) {
      use[i] = 8
      continue
    }
    reach(best, true)
    use[best] = 7
  }
}
