/** 修改下方源稿后运行 node buildings/axiom/plates/design.ts 重建 art.ts。 */
import { fileURLToPath } from "node:url"
import { bank, cylinderHead, harmonic, otto, piston, terminal } from "./drawings.ts"
import { formulaPlane, imagePlane, savePlanes, textPlane } from "astra-canvas/plates"

const inks = {
  alpha: 0.13,
  sample: 4,
  matte: "#001616",
  palette: [
    "#263c3e",
    "#46595b",
    "#657475",
    "#879393",
    "#a6acac",
    "#c0c4c4",
    "#dedbdd",
    "#14564d",
    "#229783",
    "#1ad5af",
  ],
}
const plot = (source: string) => imagePlane({ ...inks, source })
const math = (latex: string, size = 25) => formulaPlane({ ...inks, latex, size, color: "#ebe7e7", stroke: 0.27 })
const tex = String.raw

const artwork = await savePlanes(
  fileURLToPath(new URL("art.ts", import.meta.url)),
  {
    power: math(tex`P=T\cdot\omega`, 26),
    efficiency: math(tex`\eta=1-11^{-0.4}\approx0.6168`, 24),
    heat: math(tex`\eta=1-\frac{Q_{\mathrm{out}}}{Q_{\mathrm{in}}}`, 20),
    pressure: math(tex`p+\frac{1}{2}\rho v^2=p_0`, 22),
    obliquity: math(tex`\lambda=\frac{r}{\ell}`, 22),
    mass: math(tex`\frac{dm}{dt}=\dot{m}_i-\dot{m}_o`, 18),
    force: math(tex`F=pA`, 24),
    gear: math(tex`d=mz`, 22),
    cam: math(tex`\omega_c=\omega/2`, 22),
    console: plot(terminal()),
    solver: textPlane({
      ...inks,
      font: "Menlo, monospace",
      size: 15,
      lineHeight: 1.3,
      stroke: 0.18,
      color: "#e7eae9",
      text: [
        "for _ in range(12):",
        "    Δ = (x(θ) - s) / dx(θ)",
        "    θ -= Δ",
        "    if abs(Δ) < 1e-9:",
        "        break",
      ].join("\n"),
    }),
    piston: plot(piston()),
    volume: math(tex`V=\pi R^2 S`, 22),
    area: math(tex`A=\pi R^2`, 22),
    slider: math(tex`x=r\cos\,\theta+\sqrt{\ell^2-r^2\sin^2\,\theta}`, 17),
    cycle: plot(otto()),
    work: math(tex`W=\oint p\,dV`, 22),
    energy: math(tex`W=Q_{\mathrm{in}}-Q_{\mathrm{out}}`, 24),

    transmission: math(tex`i=\frac{z_2}{z_1}=2`, 23),
    bore: math(tex`V=\frac{\pi}{4}D^2 S`, 21),
    projection: math(tex`x=r\cos\,\theta+\ell\cos\,\beta`, 19),
    conrod: math(tex`\sin\,\beta=\lambda\sin\,\theta`, 20),
    adiabatic: math(tex`pV^\gamma=C`, 23),
    density: math(tex`\rho=\frac{p}{RT}`, 21),
    valve: plot(cylinderHead()),
    wave: math(tex`x=A\sin\,\omega t`, 19),
    harmonic: plot(harmonic()),
    frequency: math(tex`\ddot{x}+\omega^2 x=0`, 18),
    stroke: math(tex`S=2r`, 23),
    ratio: math(tex`\lambda=\frac{43}{151}`, 20),
    bank: plot(bank()),
    torque: math(tex`T=Fr\sin\,\phi`, 20),
  },
  true,
)

for (const [id, data] of Object.entries(artwork)) console.log(id, data.width, data.height)
