/** 只改这里的文案和线稿，再运行 node buildings/axiom/plates/example/design.ts。 */
import { fileURLToPath } from "node:url"
import { imagePlane, savePlanes, textPlane } from "astra-canvas/plates"

const border = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="60" fill="none"
    stroke="white" stroke-width="1.4" stroke-linejoin="round">
  <path d="M3 11L11 3H329L337 11V49L329 57H11L3 49ZM11 21V12L15 8H43M329 39V48L325 52H297"/>
  <path d="M149 20V40M256 20V40M164 3L170 9L176 3M164 57L170 51L176 57"/>
  <path d="M34 10L39 25L53 30L39 35L34 50L29 35L15 30L29 25Z" fill="white"/>
  <circle cx="34" cy="30" r="13"/>
  <path d="M303 4V8M308 4V8M313 4V8M27 52V56M32 52V56M37 52V56"/>
</svg>`

await savePlanes(
  fileURLToPath(new URL("art.ts", import.meta.url)),
  {
    frame: imagePlane({ source: border, material: "jade", alpha: 0.33 }),
    author: textPlane({
      text: "ASTRA",
      font: "STIX Two Text, serif",
      height: 16,
      material: "pearl",
      weight: 500,
      alpha: 0.38,
    }),
    caption: textPlane({
      text: "引擎手稿",
      font: "Songti SC, serif",
      weight: 500,
      alpha: 0.4,
      height: 20,
      material: "pearl",
    }),
    index: textPlane({ text: "V8/08", font: "Menlo, monospace", height: 11, alpha: 0.42, material: "jade" }),
  },
  true,
)
