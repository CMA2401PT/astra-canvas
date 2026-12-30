import { defineBuilding } from "astra-canvas"
import city from "./scouting.ts"

// 完整取景表供命令行 render ./scouting.ts --camera ... 使用。
// 工作台仅开主镜头，避免大体量世界同时重绘多个视角。
export default defineBuilding({ ...city, cameras: city.cameras?.slice(0, 1) })
