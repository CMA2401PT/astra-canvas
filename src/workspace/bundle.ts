import { existsSync } from "node:fs"
import { basename, dirname, extname, join, resolve } from "node:path"
import { build, type Plugin } from "esbuild"
import { address, app, shared, type Workspace } from "./paths.ts"
import { BundleInputs } from "./unit-versions.ts"

// Keep the mapping by object identity, independent of human-readable names,
// minification, repeated imports and how many instances happen to be visible.
function unitsPlugin(w: Workspace, inputs: BundleInputs, imports: string[]): Plugin {
  return {
    name: "building-directories",
    setup(ctx) {
      ctx.onResolve({ filter: /^astra:registry$/, namespace: "building" }, () => ({
        path: join(app, "src/workspace/unit-registry.ts"),
      }))
      ctx.onLoad({ filter: /.*/, namespace: "file" }, async ({ path }) => ({
        contents: await inputs.read(path),
        resolveDir: dirname(path),
        loader: "default",
      }))
      ctx.onResolve({ filter: /^astra:implementation$/, namespace: "building" }, (args) => ({
        path: args.importer,
      }))
      ctx.onResolve({ filter: /^(?:@\/|\.|\/|[a-zA-Z]:[\\/])/ }, (args) => {
        const alias = args.path.startsWith("@/")
        let file = alias ? shared(w.library, args.path) : resolve(args.resolveDir, args.path)
        if (!extname(file) && existsSync(join(file, "scene.ts"))) file = join(file, "scene.ts")
        if (file === w.entry || basename(file) === "scene.ts") return { path: file, namespace: "building" }
        if (alias) return { path: file }
      })
      ctx.onLoad({ filter: /.*/, namespace: "building" }, (args) => {
        const label = address(w, args.path)
        const selected = args.path === w.entry ? [...new Set(imports)] : []
        const contents = [
          'import definition from "astra:implementation"',
          'import { register, units, unitVersion } from "astra:registry"',
          ...selected.map((path, i) => "import asset" + i + " from " + JSON.stringify(path + "/scene.ts")),
          'export * from "astra:implementation"',
          "export default definition",
          "register(definition," + JSON.stringify(label) + ")",
          ...(selected.length
            ? [
                "definition.catalog = { ...definition.catalog, " +
                  selected.map((path, i) => JSON.stringify(path) + ": asset" + i).join(", ") +
                  " }",
              ]
            : []),
          args.path === w.entry ? "export {units as __astraUnits, unitVersion as __astraVersion}" : "",
        ].join("\n")
        inputs.wrapper(args.path, label, contents)
        return { contents, resolveDir: dirname(args.path) }
      })
    },
  }
}

export const threeModule = import.meta.resolve("three")
export async function bundle(
  entry: string,
  three = "/three.js",
  workspace?: Workspace,
  inputs = new BundleInputs(),
  imports: string[] = [],
) {
  const result = await build({
    entryPoints: [entry],
    // The editor and hot-reloaded designs must share the same Three.js classes.
    plugins: [
      ...(workspace ? [unitsPlugin(workspace, inputs, imports)] : []),
      {
        name: "shared-three",
        setup(ctx) {
          ctx.onResolve({ filter: /^three$/ }, () => ({ path: three, external: true }))
        },
      },
    ],
    bundle: true,
    write: false,
    preserveSymlinks: true,
    platform: "browser",
    loader: { ".obj": "text", ".mtl": "text", ".schem": "binary" },
    target: "es2023",
    format: "esm",
    metafile: true,
    logLevel: "silent",
    alias: {
      "astra-canvas/engine": join(app, "src/engine.ts"),
      "astra-canvas": join(app, "src/index.ts"),
    },
  })
  let text = result.outputFiles[0].text
  if (workspace) {
    const versions = inputs.versions(result.metafile.inputs, entry, three)
    text += "\nconst __astraUnitHashes = new Map(" + JSON.stringify(versions) + ");\n"
  }
  return {
    text,
    files: Object.keys(result.metafile.inputs)
      .filter((f) => !f.startsWith("astra:") && !f.startsWith("building:"))
      .map((f) => resolve(f)),
  }
}
