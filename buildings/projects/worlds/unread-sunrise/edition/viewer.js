import * as T from "three"
import { OrbitControls } from "three/addons/controls/OrbitControls.js"
import { view } from "../../../../../src/studio/viewport/camera.ts"
import { VoxelMap } from "../../../../../src/studio/viewport/preview.ts"
import fragment from "./horizon.glsl"
import letter from "./letter.json"

const byId = id => document.getElementById(id)
const status = byId("status")
const canvas = document.querySelector("canvas")

function backdrop(sun) {
  const material = new T.ShaderMaterial({
    depthWrite: false,
    toneMapped: false,
    uniforms: { sunPoint: { value: new T.Vector3(...sun) } },
    vertexShader: `
      varying vec3 origin, dir, look;
      void main() {
        vec2 ndc = position.xy;
        vec4 point = inverse(projectionMatrix)*vec4(ndc,-1.,1.);
        vec3 plane = point.xyz / point.w;
        look = vec3(0.,0.,-1.) * mat3(viewMatrix);
        origin = cameraPosition;
        if (isOrthographic) {
          origin += vec3(plane.xy,0.)*mat3(viewMatrix);
          dir = look;
        } else {
          dir = (plane / -plane.z)*mat3(viewMatrix);
        }
        gl_Position = vec4(ndc,1.,1.);
      }`,
    fragmentShader: `
      varying vec3 origin, dir, look;
      uniform vec3 sunPoint;
      ${fragment}
      void main() {
        gl_FragColor = vec4(horizon(origin,dir,look,sunPoint),1.);
      }`,
  })
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  sky.frustumCulled = false
  sky.renderOrder = 100
  return sky
}

async function sample() {
  const url = URL.createObjectURL(new Blob([RASTER_WORKER], { type: "text/javascript" }))
  try {
    return await new Promise((resolve, reject) => {
      const worker = new Worker(url)
      worker.onmessage = ({ data }) => {
        worker.terminate()
        resolve(data)
      }
      worker.onerror = event => {
        worker.terminate()
        reject(Error(event.message))
      }
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function showLetter(id) {
  const nodes = letter[id].map((text, i) => {
    const el = document.createElement(i ? "p" : "h1")
    el.textContent = text
    return el
  })
  byId("letter").replaceChildren(...nodes)
  byId("letter").scrollTop = 0
}

function tour(renderer, world, cameras) {
  const menu = byId("cameras")
  for (const camera of cameras) menu.add(new Option(camera.name, camera.id))
  let current, controls, frame

  function draw() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      renderer.render(world, current)
    })
  }

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false)
    const aspect = innerWidth / innerHeight
    if (current.isPerspectiveCamera) {
      current.aspect = aspect
      current.zoom = Math.min(1, aspect / 1.6)
    } else {
      const preset = cameras[menu.selectedIndex]
      const h = preset.ortho * Math.max(1, preset.fitAspect / aspect) / 2
      Object.assign(current, { left: -h * aspect, right: h * aspect, top: h, bottom: -h })
    }
    current.updateProjectionMatrix()
    draw()
  }

  function select(index) {
    menu.selectedIndex = (index + cameras.length) % cameras.length
    const preset = cameras[menu.selectedIndex]
    controls?.dispose()
    current = view(preset, innerWidth / innerHeight)
    controls = new OrbitControls(current, canvas)
    controls.target.fromArray(preset.target)
    // At the end of the pier the camera looks up from just above the water.
    controls.maxPolarAngle = Math.PI * .6
    controls.maxDistance = 7500
    controls.minZoom = .12
    controls.zoomToCursor = true
    controls.addEventListener("change", draw)
    controls.update()
    showLetter(preset.id)
    resize()
  }

  menu.onchange = () => {
    select(menu.selectedIndex)
    menu.blur()
  }
  byId("previous").onclick = () => select(menu.selectedIndex - 1)
  byId("next").onclick = () => select(menu.selectedIndex + 1)
  byId("reset").onclick = () => select(menu.selectedIndex)
  byId("read").onclick = () => {
    const panel = byId("letter")
    panel.hidden = !panel.hidden
    byId("read").setAttribute("aria-expanded", String(!panel.hidden))
    byId("read").textContent = panel.hidden ? "读信" : "收起"
  }
  byId("save").onclick = () => {
    renderer.render(world, current)
    const link = document.createElement("a")
    link.download = cameras[menu.selectedIndex].name + ".png"
    link.href = canvas.toDataURL("image/png")
    link.click()
  }
  window.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === menu) return
    if (event.key === "ArrowLeft") byId("previous").click()
    if (event.key === "ArrowRight") byId("next").click()
    if (event.key === "Home") byId("reset").click()
    if (event.key === "Escape" && !byId("letter").hidden) byId("read").click()
  })
  window.addEventListener("resize", resize)
  canvas.addEventListener("webglcontextrestored", draw)
  select(0)
  document.querySelector("nav").hidden = false
  status.hidden = true
}

async function openMap() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const { scene, palette, patch, sun } = await sample()
  const frame = new VoxelMap().apply({ scene, palette, fills: {} }, patch)
  const world = frame.scene.scene
  world.add(backdrop(sun))
  tour(renderer, world, scene.cameras)
}

openMap().catch(error => {
  status.textContent = "无法打开三维地图 · " + error.message
})
