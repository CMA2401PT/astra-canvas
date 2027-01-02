import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const [source, ...extra] = process.argv.slice(2)
if (!source || extra.length || !process.env.npm_execpath)
  throw Error("用法：npm run update:r2 -- <已构建的 R2 工作区目录>")

const root = fileURLToPath(new URL("../", import.meta.url))
const vendor = join(root, "vendor")
const modules = ["r2-core", "r2-color"]
const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"))

function npm(args) {
  return execFileSync(process.execPath, [process.env.npm_execpath, ...args], { cwd: root, encoding: "utf8" })
}

// 仅打包上游声明的发布文件。先检查所有公开入口，防止忘记构建时生成空包。
function pack(module, temp) {
  const dir = resolve(source, module)
  const meta = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"))
  if (meta.name !== "neomega-" + module) throw Error("R2 包名不符 " + dir)
  const [archive] = JSON.parse(npm(["pack", dir, "--json", "--ignore-scripts", "--pack-destination", temp]))
  const files = new Set(archive.files.map(file => file.path))
  for (const entry of Object.values(meta.exports)) {
    for (const path of Object.values(entry)) {
      if (!files.has(path.replace(/^\.\//, ""))) throw Error(module + " 缺少构建产物 " + path)
    }
  }
  // 同版本也可能重新构建。用摘要区分归档，让 npm 重新校验 lock 中的完整性。
  const file = archive.name + "-" + archive.version + "-" + archive.shasum.slice(0, 12) + ".tgz"
  return { name: archive.name, path: join(temp, archive.filename), file }
}

mkdirSync(vendor, { recursive: true })
const temp = mkdtempSync(join(vendor, ".pack-"))
try {
  const packages = modules.map(module => pack(module, temp))
  for (const pkg of packages) copyFileSync(pkg.path, join(vendor, pkg.file))
  npm(["install", "--package-lock-only", "--ignore-scripts", "--no-audit", "--no-fund",
    ...packages.map(pkg => "file:vendor/" + pkg.file)])
  for (const pkg of packages) {
    const prev = manifest.dependencies[pkg.name]
    if (/^file:vendor\/neomega-r2-(core|color)-[\w.-]+\.tgz$/.test(prev) && prev !== "file:vendor/" + pkg.file)
      rmSync(join(root, prev.slice(5)), { force: true })
    console.log(pkg.file)
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}
