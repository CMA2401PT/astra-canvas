import * as T from "three"
import { JavaMesher } from "../../java/mesher.ts"
import type { JavaModels } from "../../java/models.ts"

// One offscreen context for the whole chooser. Keep only the small PNG when a
// model has been drawn, including for distinct block states sharing a model.
export function thumbnailer(models: JavaModels) {
  const cache = new Map<number, string>()
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20)
  const sun = new T.DirectionalLight(0xfff6e9, 2.25)
  sun.position.set(-0.5, 1, 0.68)
  scene.add(new T.HemisphereLight(0xf5f8ff, 0xe8e3df, 1.9), sun)
  const mesher = new JavaMesher(models)
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(80, 80, false)
  const direction = new T.Vector3(0.8, 0.88, 1.1).normalize()
  return {
    thumbnail({ model }: { model: number }) {
      const previous = cache.get(model)
      if (previous) return previous
      const group = mesher.mesh(Int32Array.of(0, 0, 0, model, 0), () => 0, [0, 0, 0])
      const box = new T.Box3().setFromObject(group)
      const center = box.getCenter(new T.Vector3())
      camera.position.copy(center).addScaledVector(direction, 6)
      camera.lookAt(center)
      camera.updateMatrixWorld()
      const size = box.applyMatrix4(camera.matrixWorldInverse).getSize(new T.Vector3())
      camera.zoom = 1.85 / Math.max(0.95, size.x, size.y)
      camera.updateProjectionMatrix()
      scene.add(group)
      try {
        renderer.render(scene, camera)
        const url = renderer.domElement.toDataURL()
        cache.set(model, url)
        return url
      } finally {
        scene.remove(group)
        for (const child of group.children) if (child instanceof T.Mesh) child.geometry.dispose()
      }
    },
    dispose() {
      cache.clear()
      mesher.dispose()
      renderer.dispose()
    },
  }
}
