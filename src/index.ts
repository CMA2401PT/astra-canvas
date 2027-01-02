// ============================================================================
// AstraCanvas 创作者公开 SDK ("astra-canvas")
// 内部编辑层、分块缓存与工作台合成管线请从 "astra-canvas/engine" 导入；
// 离线文字/公式/矢量图版编译器请从 "astra-canvas/plates" 导入。
// ============================================================================

// 1. 建筑定义、组合与地块排布
export {
  defineBuilding,
  place,
  seedFor,
  type BuildContext,
  type Building,
  type Instance,
  type Node,
  type Options,
  type Parameters,
  type Source,
} from "./scene/building.ts"
export { measure } from "./scene/assembly.ts"
export { lots, type Lot, type Plan } from "./scene/lots.ts"

// 2. 确定性数学、插值与程序化噪声
export {
  add,
  clamp,
  clamp01,
  cross,
  DEG,
  dot,
  length3,
  lerp,
  mixHash,
  normalize3,
  ORIGIN,
  scale3,
  smoothstep,
  sub,
  TAU,
  type Point,
  type Point2,
  type Transform,
} from "./geometry/math.ts"
export {
  fbm2,
  hash2,
  hash3,
  noise2,
  noise3,
  ridged2,
  voronoiEdge2,
  warp2,
  type NoiseOptions,
} from "./geometry/noise.ts"
export { boundsOf, type Bounds } from "./geometry/bounds.ts"

// 3. 地形、地质剖面、水系与路网
export {
  heightfield,
  lake,
  mountain,
  plain,
  ridge,
  river,
  terrain,
  terrainField,
  type TerrainColumn,
  type TerrainFeature,
  type TerrainField,
  type TerrainHeightSample,
  type TerrainShape,
} from "./geometry/terrain.ts"
export { junction, road, type RoadPort } from "./scene/roads.ts"

// 4. 放样、三维扫掠、曲面、布尔运算与建筑体量切片
export {
  difference,
  intersection,
  loft,
  patch,
  rectangle,
  regular,
  sweep,
  union,
  type MeshForm,
  type Profile,
  type Section,
  type SweepOptions,
} from "./geometry/forms.ts"
export { envelope, type Envelope, type EnvelopeOptions, type EnvelopePlane } from "./geometry/envelope.ts"
export { floorPlate, type FloorPlate } from "./geometry/floor-plate.ts"

// 5. 材质、内置填充、声明式地层着色与外部资产接入
export {
  fills,
  palette,
  strataFill,
  terrainHeight,
  type StrataFillOptions,
} from "./scene/builtins.ts"
export { planeLibrary, type PlaneData, type PlanePlacement } from "./plates/plane.ts"
export { importOBJ, type ObjOptions } from "./scene/obj.ts"
export { defineSchematic, type SchematicOptions } from "./java/structure.ts"

// 6. 场景节点与材质类型
export type {
  Camera,
  Common,
  Environment,
  Fill,
  Fills,
  Group,
  JunctionShape,
  Leaf,
  Material,
  Palette,
  Part,
  Project,
  RoadLink,
  RoadShape,
  RoadSide,
  Sample,
  Sampling,
  Scene,
  SchematicGrid,
  Shape,
  Voxels,
} from "./scene/types.ts"

// 7. 场景验证与兼容重导出（新引擎工具与测试建议改从 "astra-canvas/engine" 导入）
export {
  changesAt,
  changeTable,
  composeProject,
  isolate,
  makeMark,
  rasterize,
  ROOT,
  subtree,
  type Layer,
} from "./engine.ts"

// 8. 作品调色滤镜（纯文档定义与校验，零 GPU/DOM 依赖；修改层 edits.json 优先于源码）
export { defineFilter, FILTER_PRESETS, readFilter, type ColorFilter, type FilterOptions } from "./scene/filter.ts"
