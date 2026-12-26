import { existsSync } from "node:fs"
import { basename, dirname, extname, join, resolve } from "node:path"
import { build, type Plugin } from "esbuild"
import { address, app, shared, type Workspace } from "./paths.ts"

// Keep the mapping by object identity, independent of human-readable names,
// minification, repeated imports and how many instances happen to be visible.
function unitsPlugin(w: Workspace): Plugin {
  return {
    name: "building-directories",
    setup(ctx) {
      ctx.onResolve({ filter: /^astra:registry$/ }, () => ({ path: "registry", namespace: "astra" }))
      ctx.onLoad({ filter: /^registry$/, namespace: "astra" }, () => ({
        contents: "export const units=new Map()",
      }))
      ctx.onResolve({ filter: /^astra:implementation$/ }, (args) => ({ path: args.importer }))
      ctx.onResolve({ filter: /^(?:@\/|\.|\/|[a-zA-Z]:[\\/])/ }, (args) => {
        const alias = args.path.startsWith("@/")
        let file = alias ? shared(w.library, args.path) : resolve(args.resolveDir, args.path)
        if (!extname(file) && existsSync(join(file, "scene.ts"))) file = join(file, "scene.ts")
        if (file === w.entry || basename(file) === "scene.ts") return { path: file, namespace: "building" }
        if (alias) return { path: file }
      })
      ctx.onLoad({ filter: /.*/, namespace: "building" }, (args) => {
        const label = address(w, args.path)
        const contents = [
          'import definition from "astra:implementation"',
          'import { units } from "astra:registry"',
          'export * from "astra:implementation"',
          "export default definition",
          "if (definition && !units.has(definition)) units.set(definition," + JSON.stringify(label) + ")",
          args.path === w.entry ? "export {units as __astraUnits}" : "",
        ].join("\n")
        return { contents, resolveDir: dirname(args.path) }
      })
    },
  }
}

export const threeModule = import.meta.resolve("three")
export async function bundle(entry: string, three = "/three.js", workspace?: Workspace) {
  const result = await build({
    entryPoints: [entry],
    // The editor and hot-reloaded designs must share the same Three.js classes.
    plugins: [
      ...(workspace ? [unitsPlugin(workspace)] : []),
      {
        name: "shared-three",
        setup(ctx) {
          ctx.onResolve({ filter: /^three$/ }, () => ({ path: three, external: true }))
        },
      },
    ],
    bundle: true,
    write: false,
    platform: "browser",
    loader: { ".obj": "text", ".mtl": "text" },
    target: "es2023",
    format: "esm",
    metafile: true,
    logLevel: "silent",
    alias: { "astra-canvas/studio": join(app, "src/index.ts"), "astra-canvas": join(app, "src/index.ts") },
  })
  return {
    text: result.outputFiles[0].text,
    files: Object.keys(result.metafile.inputs)
      .filter((f) => !f.startsWith("astra:") && !f.startsWith("building:"))
      .map((f) => resolve(f)),
  }
}
