import { coast } from "./coast.ts"
import { faceTriangles, pathPoints } from "../../geometry/curves.ts"
import { roadMesh } from "../../geometry/road.ts"
import { terrainMeshes } from "../../geometry/terrain.ts"
import { junctionBox } from "../../scene/roads.ts"
import { poseElements } from "../../geometry/math.ts"
import * as T from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { indexParts } from "../../scene/document.ts"
import type { Leaf, Material, Point, Project, Shape, SchematicGrid, Voxels } from "../../scene/types.ts"
import { voxelGeometry } from "./voxel-geometry.ts"

export interface Pick {
  id: string
  cell?: Point
  material?: string
  point: T.Vector3
  normal: T.Vector3
}

export interface ViewScene {
  scene: T.Scene
  bounds: T.Box3
  pick(raycaster: T.Raycaster): Pick | undefined
  preview?(leaf: Leaf): void
  dispose(): void
}

const vector = (p: Point) => new T.Vector3(...p)
const up = new T.Vector3(0, 1, 0)

/** 按法向向两边各挤出一半。分片建模，非共面的三角形也能单独显示。 */
function faceGeometry(p: Shape & { kind: "face" }) {
  const vertices = p.points.map(vector)
  const triangles = faceTriangles(p)
  const xyz: number[] = []
  const tri = (a: T.Vector3, b: T.Vector3, c: T.Vector3) => {
    xyz.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
  }
  for (const indices of triangles) {
    const v = indices.map((i) => vertices[i])
    if (!p.thickness) {
      tri(v[0], v[1], v[2])
      continue
    }
    const normal = T.Triangle.getNormal(v[0], v[1], v[2], new T.Vector3())
    const high = v.map((q) => q.clone().addScaledVector(normal, p.thickness! / 2))
    const low = v.map((q) => q.clone().addScaledVector(normal, -p.thickness! / 2))
    tri(high[0], high[1], high[2])
    tri(low[0], low[2], low[1])
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3
      tri(low[i], low[j], high[j])
      tri(low[i], high[j], high[i])
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.Float32BufferAttribute(xyz, 3))
  g.computeVertexNormals()
  return g
}

function modelGeometry(p: Exclude<Shape, { kind: "terrain" }>): T.BufferGeometry {
  switch (p.kind) {
    case "junction":
      return modelGeometry(junctionBox(p))
    case "road":
      return faceGeometry(roadMesh(p))
    case "box":
      return new T.BoxGeometry(...p.size).translate(...p.center)
    case "ellipsoid":
      return new T.SphereGeometry(1, 40, 24).scale(...p.radii).translate(...p.center)
    case "cylinder":
      return new T.CylinderGeometry(p.topRadius ?? p.radius, p.radius, p.height, 64).translate(...p.center)
    case "ring":
      return new T.TorusGeometry(p.radius, p.tube, 16, 96).rotateX(Math.PI / 2).translate(...p.center)
    case "face":
      return faceGeometry(p)
    // 无厚度的点、线也要能被点选。仅预览有最小显示半径，体素碰撞仍用原几何。
    case "point":
      return new T.SphereGeometry(p.radius || 0.28, 20, 12).translate(...p.center)
    case "line": {
      const points = pathPoints(p)
      const segments = points.slice(1).map((point, i) => {
        const a = vector(points[i]),
          b = vector(point)
        const d = b.clone().sub(a)
        const g = new T.CapsuleGeometry(p.radius || 0.1, d.length(), 4, 16)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.normalize()))
        const mid = a.lerp(b, 0.5)
        return g.translate(mid.x, mid.y, mid.z)
      })
      return segments.length > 1 ? mergeGeometries(segments) : segments[0]
    }
  }
}

function clay(m: Material, doubleSided: boolean) {
  const transparent = (m.opacity ?? 1) < 1
  return new T.MeshLambertMaterial({
    color: m.color,
    emissive: m.color,
    emissiveIntensity: (m.glow ?? 0) * 0.6,
    opacity: m.opacity ?? 1,
    transparent,
    depthWrite: !transparent,
    side: doubleSided ? T.DoubleSide : T.FrontSide,
    polygonOffset: transparent,
    polygonOffsetUnits: -2,
    polygonOffsetFactor: -1,
  })
}

export function buildModel(project: Project): ViewScene {
  const objects = new T.Group()
  const cache = new Map<string, T.MeshLambertMaterial>()
  const models = new Map<SchematicGrid, T.Group>()
  const imports = new Map<string, (box: Extract<Leaf, { kind: "box" }>) => void>()
  for (const { part: p, hidden, pose, fill } of indexParts(project.scene.parts).values()) {
    if (hidden || p.kind === "group") continue
    if (p.kind === "line" && p.points.length < 2) continue
    const grid = fill && project.fills[fill]?.schematic
    if (p.kind === "box" && grid) {
      const {
        size: [w, h, l],
        positions,
        ids,
        keys,
      } = grid
      let model = models.get(grid)
      if (!model) {
        const cells = new Int32Array(positions.length * 5)
        for (let i = 0; i < positions.length; i++) {
          const pos = positions[i]
          cells[5 * i] = pos % w
          cells[5 * i + 1] = Math.floor(pos / (w * l))
          cells[5 * i + 2] = Math.floor(pos / w) % l
          cells[5 * i + 3] = ids[i]
        }
        model = voxelGeometry(project.palette, { cells, materials: keys, sources: [], warnings: [] })
        models.set(grid, model)
      }
      // Reuse the shell and material buffers across every placement.
      const group = new T.Group()
      for (const source of model.children) {
        if (!(source instanceof T.Mesh)) continue
        const mesh = new T.Mesh(source.geometry, source.material)
        mesh.userData = { id: p.id, grid, owners: source.userData.owners }
        mesh.receiveShadow = true
        mesh.castShadow = source.castShadow
        group.add(mesh)
      }
      group.matrixAutoUpdate = false
      imports.set(p.id, ({ center: [x, y, z], size: [a, b, c] }) => {
        group.matrix
          .set(...poseElements(pose))
          .multiply(new T.Matrix4().makeTranslation(x - a / 2, y - b / 2, z - c / 2))
          .scale(new T.Vector3(a / w, b / h, c / l))
        group.matrixWorldNeedsUpdate = true
      })
      imports.get(p.id)!(p)
      objects.add(group)
      continue
    }
    const key = p.kind === "road" && fill === "road" ? "asphalt" : fill && (project.fills[fill]?.preview ?? fill)
    const sheet = p.kind === "face" && !p.thickness
    const append = (geometry: T.BufferGeometry, material: string | undefined) => {
      const cacheKey = String(material) + "/" + sheet
      if (!cache.has(cacheKey)) {
        const style = (material && project.palette[material]) || {
          name: "默认",
          color: "#aeb9c3",
          opacity: material === "air" ? 0.2 : 1,
        }
        cache.set(cacheKey, clay(style, sheet))
      }
      const mesh = new T.Mesh(geometry, cache.get(cacheKey))
      mesh.userData.id = p.id
      mesh.userData.material = material
      mesh.castShadow = !mesh.material.transparent
      mesh.receiveShadow = true
      mesh.matrix.set(...poseElements(pose))
      mesh.matrixAutoUpdate = false
      mesh.matrixWorldNeedsUpdate = true
      objects.add(mesh)
    }
    if (p.kind === "terrain") {
      const { soil, water } = terrainMeshes(p)
      append(faceGeometry(soil), key)
      if (water) append(faceGeometry(water), fill === "landscape" ? "water" : key)
    } else append(modelGeometry(p), key)
  }
  const result = studio(objects, undefined, project.scene.environment)
  result.preview = (leaf) => {
    if (leaf.kind === "terrain") return
    if (leaf.kind === "box" && imports.has(leaf.id)) return imports.get(leaf.id)!(leaf)
    const mesh = objects.children.find((m) => m.userData.id === leaf.id)
    if (!(mesh instanceof T.Mesh)) return
    const next = modelGeometry(leaf)
    mesh.geometry.dispose()
    mesh.geometry = next
  }
  return result
}

export function buildVoxels(project: Project, voxels: Voxels): ViewScene {
  return studio(voxelGeometry(project.palette, voxels), voxels, project.scene.environment)
}

/** The chunk renderer owns the voxel meshes; the view owns lights and guides. */
export function buildVoxelView(project: Project, objects: T.Group): ViewScene {
  return studio(objects, "chunks", project.scene.environment)
}

/** 格网只在近处可见。根据投影后的像素宽度淡出，避免低角度视口出现摩尔纹。 */
function grid(span: number) {
  const step = 10 ** Math.floor(Math.log10(span / 8))
  const material = new T.ShaderMaterial({
    uniforms: { stepSize: { value: step } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 gridPosition;
      varying vec2 offset;
      void main() {
        gridPosition = (modelMatrix * vec4(position, 1.)).xz;
        offset = uv - .5;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 gridPosition;
      varying vec2 offset;
      uniform float stepSize;
      float lines(vec2 p) {
        vec2 width = max(fwidth(p), vec2(.00001));
        vec2 dist = abs(fract(p + .5) - .5) / width;
        vec2 line = (1. - smoothstep(.0, 1., dist)) * (1. - smoothstep(.065, .2, width));
        return max(line.x, line.y);
      }
      void main() {
        float fade = 1. - smoothstep(.08, .47, length(offset));
        float mask = .085 * lines(gridPosition / stepSize) + .045 * lines(gridPosition * 5. / stepSize);
        gl_FragColor = vec4(.12, .22, .3, mask * fade);
        #include <colorspace_fragment>
      }`,
  })
  return new T.Mesh(new T.PlaneGeometry(span * 3, span * 3), material)
}

function studio(
  objects: T.Group,
  voxels?: Voxels | "chunks",
  environment?: Project["scene"]["environment"],
): ViewScene {
  const scene = new T.Scene()
  const ink = environment === "ink"
  scene.background = new T.Color(ink ? 0x020d10 : 0xe4e9ed)
  scene.add(objects)
  const bounds = new T.Box3().setFromObject(objects, !voxels)
  if (bounds.isEmpty()) bounds.set(new T.Vector3(-5, 0, -5), new T.Vector3(5, 10, 5))
  const center = bounds.getCenter(new T.Vector3())
  const span = Math.max(4, bounds.getSize(new T.Vector3()).length())
  const sky = new T.HemisphereLight(0xf3f7ff, 0xe1dcd9, 1.78)
  const sun = new T.DirectionalLight(0xfff2df, 2.26)
  const rim = new T.DirectionalLight(0xd6e9ff, 0.6)
  rim.position.set(0.65, 0.25, -1)
  sun.position.set(-0.58, 1, 0.64).multiplyScalar(span).add(center)
  // 深色展台以柔和的顶光照亮纸面。缩短投影，避免悬在纸面上的细线出现第二重轮廓。
  if (ink) {
    sun.position.set(-0.32, 1, -0.24).multiplyScalar(span).add(center)
    sun.color.set(0xfffafa)
    sun.intensity = 1.61
    sky.intensity = 2.12
    rim.intensity = 0.48
  }
  sun.target.position.copy(center)
  sun.castShadow = true
  const shadow = sun.shadow,
    half = span * 0.52
  Object.assign(shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 0.01, far: span * 2.8 })
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.set(2048, 2048)
  shadow.normalBias = span * 0.00032
  shadow.bias = -0.00008
  shadow.radius = 2
  // 所有面板共用相同光照，几何修改时才重建场景。
  shadow.autoUpdate = false
  shadow.needsUpdate = true
  scene.add(sun, sun.target, sky, rim)

  const ground = new T.Mesh(
    new T.PlaneGeometry(span * 3, span * 3),
    new T.ShadowMaterial({ color: 0x52677c, opacity: 0.21, depthWrite: false }),
  )
  ground.receiveShadow = true
  const disposeSky = environment === "coast" ? coast(scene) : undefined
  const guides = grid(span)
  for (const plane of [ground, guides]) {
    plane.rotation.x = -Math.PI / 2
    plane.position.set(center.x, bounds.min.y - 0.001, center.z)
    plane.renderOrder = -1
    if (!disposeSky && !ink) scene.add(plane)
  }

  return {
    scene,
    bounds,
    pick(raycaster) {
      const hit = raycaster.intersectObject(objects)[0]
      if (!hit?.face || hit.faceIndex == null) return
      const normal = hit.face.normal
        .clone()
        .applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld))
      if (normal.dot(raycaster.ray.direction) > 0) normal.negate()
      const { id, material, owners, grid } = hit.object.userData
      if (grid)
        return { id, material: grid.keys[grid.ids[owners[hit.faceIndex >> 1] / 5]], point: hit.point, normal }
      if (!voxels) return { id, material, point: hit.point, normal }
      // 每两片三角形对应一个四边形，记录其来源，点击细栏杆也能准确回到所属格子。
      const data: Voxels = voxels === "chunks" ? hit.object.userData.voxels : voxels
      const i = owners[hit.faceIndex >> 1],
        c = data.cells
      return {
        id: data.sources[c[i + 4]],
        material: data.materials[c[i + 3]],
        cell: [c[i], c[i + 1], c[i + 2]],
        point: hit.point,
        normal,
      }
    },
    dispose() {
      const materials = new Set<T.Material>()
      const textures = new Set<T.Texture>()
      for (const obj of voxels === "chunks" ? [ground, guides] : [objects, ground, guides])
        obj.traverse((mesh) => {
          if (!(mesh instanceof T.Mesh)) return
          mesh.geometry.dispose()
          materials.add(mesh.material)
          if (mesh.material.map) textures.add(mesh.material.map)
        })
      for (const material of materials) material.dispose()
      for (const texture of textures) texture.dispose()
      disposeSky?.()
      shadow.dispose()
    },
  }
}
