/** Small, optional notes beside a scene. Paths and ownership always come from the workspace. */
export interface AssetInfo {
  category: string
  generator?: boolean
  tags?: string[]
  source?: string
  use?: string
  share?: boolean
  /** Measured default example, never a limit on other variants. */
  sample?: { size: number[]; controls: string[] }
}

/** Optional folder metadata stored in folder.json beside subdirectories. */
export interface FolderInfo {
  title: string
  summary?: string
}

export type ProjectGroup = "project" | "child" | "library" | "recent"
export interface CatalogItem {
  entry: string
  title: string
  path: string
  group: ProjectGroup
  info?: AssetInfo
  owner?: string
  ownerTitle?: string
  preview?: string
}

export interface TreeFolder {
  path: string
  name: string
  title: string
  summary?: string
  count: number
  generatorCount: number
  previews: string[]
  item?: CatalogItem
}

export interface Breadcrumb {
  path: string
  title: string
}

export interface FolderListing {
  root: "project" | "library" | "recent"
  dir: string
  breadcrumbs: Breadcrumb[]
  folders: TreeFolder[]
  items: CatalogItem[]
  parentItem?: CatalogItem
}

export function isShared(item: CatalogItem) {
  return item.group === "library" || item.info?.share === true
}

export function isGenerator(item: CatalogItem) {
  return item.info?.generator === true
}

function splitPath(path: string): string[] {
  if (path.startsWith("@/")) return path.slice(2).split("/").filter(Boolean)
  return path.split("/").filter(Boolean)
}

function joinLibraryPath(segments: string[]): string {
  return segments.length ? "@/" + segments.join("/") : "@"
}

function isDescendantPath(path: string, prefix: string): boolean {
  return path === prefix || path.startsWith(prefix + "/")
}

/**
 * Resolve one directory level of the asset catalog without flattening the whole library.
 * - "library": browses `@/shared/...` by category/theme/name, plus a virtual `@/projects` folder
 *   for in-place shared assets (`share: true`) grouped by project.
 * - "project": browses `@/projects/...` (or external projects), stepping down one level at a time
 *   into child buildings (`atlas` -> `islands` -> `wheel`).
 */
export function browseCatalog(
  allItems: CatalogItem[],
  foldersMeta: Record<string, FolderInfo>,
  root: "project" | "library" | "recent",
  dir = "",
  generatorsOnly = false,
): FolderListing {
  const matchesFilter = (item: CatalogItem) => !generatorsOnly || isGenerator(item)
  if (root === "recent") {
    const items = allItems.filter((i) => i.group === "recent" && matchesFilter(i))
    return {
      root,
      dir: "",
      breadcrumbs: [{ path: "", title: "最近打开" }],
      folders: [],
      items,
    }
  }

  const byPath = new Map(allItems.map((item) => [item.path, item]))
  const hasProjectsPrefix = allItems.some((i) => i.path.startsWith("@/projects/"))
  const hasSharedPrefix = allItems.some((i) => i.path.startsWith("@/shared/"))

  const folderTitle = (path: string, fallback: string) => {
    if (path === "@/projects" && root === "library") return "作品内共享件"
    return foldersMeta[path]?.title ?? byPath.get(path)?.title ?? fallback
  }
  const folderSummary = (path: string) => {
    if (path === "@/projects" && root === "library") return "保留在作品目录中、标记为可共享复用的部件"
    return foldersMeta[path]?.summary
  }

  if (root === "library") {
    const scoped = allItems.filter((i) => isShared(i) && matchesFilter(i))
    const rootDir = hasSharedPrefix ? "@/shared" : "@"
    const currentDir = dir || rootDir
    const inSharedRoot = currentDir === rootDir
    const baseSegments = currentDir === "@" ? [] : splitPath(currentDir)

    const breadcrumbs: Breadcrumb[] = [{ path: rootDir, title: foldersMeta[rootDir]?.title ?? "共享素材" }]
    if (currentDir !== rootDir) {
      if (currentDir.startsWith("@/projects")) {
        const segs = splitPath(currentDir)
        for (let i = 0; i < segs.length; i++) {
          const p = joinLibraryPath(segs.slice(0, i + 1))
          breadcrumbs.push({ path: p, title: folderTitle(p, segs[i]) })
        }
      } else {
        const startIdx = hasSharedPrefix ? 1 : 0
        for (let i = startIdx; i < baseSegments.length; i++) {
          const p = joinLibraryPath(baseSegments.slice(0, i + 1))
          breadcrumbs.push({ path: p, title: folderTitle(p, baseSegments[i]) })
        }
      }
    }

    const folderBuckets = new Map<string, CatalogItem[]>()
    const directItems: CatalogItem[] = []

    for (const item of scoped) {
      if (inSharedRoot && hasSharedPrefix && !item.path.startsWith("@/shared/")) {
        // Group in-place shared project parts under virtual "@/projects" folder
        const bucketKey = item.path.startsWith("@/projects/") ? "@/projects" : "@/external"
        const list = folderBuckets.get(bucketKey) ?? []
        list.push(item)
        folderBuckets.set(bucketKey, list)
        continue
      }
      if (currentDir !== "@" && !isDescendantPath(item.path, currentDir)) continue
      if (item.path === currentDir) {
        directItems.push(item)
        continue
      }
      const segs = splitPath(item.path)
      const relDepth = segs.length - baseSegments.length
      if (relDepth <= 0) continue
      if (relDepth === 1) {
        // Direct child scene inside currentDir
        const hasChildren = scoped.some((other) => other.path !== item.path && other.path.startsWith(item.path + "/"))
        if (hasChildren) {
          const list = folderBuckets.get(item.path) ?? []
          list.push(item)
          folderBuckets.set(item.path, list)
        } else {
          directItems.push(item)
        }
      } else {
        const childFolder = joinLibraryPath(segs.slice(0, baseSegments.length + 1))
        const list = folderBuckets.get(childFolder) ?? []
        list.push(item)
        folderBuckets.set(childFolder, list)
      }
    }

    const folders: TreeFolder[] = [...folderBuckets.entries()]
      .map(([path, list]) => {
        const name = splitPath(path).at(-1) ?? path
        const previews = list.map((i) => i.preview).filter((p): p is string => !!p).slice(0, 4)
        const selfItem = byPath.get(path)
        return {
          path,
          name,
          title: path === "@/external" ? "其他共享素材" : folderTitle(path, name),
          summary: folderSummary(path),
          count: list.length,
          generatorCount: list.filter(isGenerator).length,
          previews,
          item: selfItem && isShared(selfItem) ? selfItem : undefined,
        }
      })
      .sort((a, b) => {
        // Keep virtual project-shared folder at the end of shared root
        const aVirt = a.path === "@/projects" || a.path === "@/external" ? 1 : 0
        const bVirt = b.path === "@/projects" || b.path === "@/external" ? 1 : 0
        if (aVirt !== bVirt) return aVirt - bVirt
        return a.name.localeCompare(b.name)
      })

    directItems.sort(
      (a, b) => Number(isGenerator(b)) - Number(isGenerator(a)) || a.title.localeCompare(b.title, "zh-Hans"),
    )

    return {
      root,
      dir: currentDir,
      breadcrumbs,
      folders,
      items: directItems,
      parentItem: byPath.get(currentDir),
    }
  }

  // root === "project"
  const projectItems = allItems.filter((i) => i.group === "project" || i.group === "child")
  const rootDir = hasProjectsPrefix ? "@/projects" : ""
  const currentDir = dir || rootDir
  const breadcrumbs: Breadcrumb[] = [{ path: rootDir, title: foldersMeta["@/projects"]?.title ?? "作品项目" }]

  if (currentDir && currentDir !== rootDir) {
    if (currentDir.startsWith("@/")) {
      const segs = splitPath(currentDir)
      const startIdx = hasProjectsPrefix ? 1 : 0
      for (let i = startIdx; i < segs.length; i++) {
        const p = joinLibraryPath(segs.slice(0, i + 1))
        breadcrumbs.push({ path: p, title: folderTitle(p, segs[i]) })
      }
    } else {
      breadcrumbs.push({ path: currentDir, title: byPath.get(currentDir)?.title ?? currentDir })
    }
  }

  // External flat workspace root (without @/projects/ hierarchy)
  if (!hasProjectsPrefix && currentDir === rootDir) {
    const tops = projectItems.filter((i) => i.group === "project")
    const visibleTops = generatorsOnly
      ? tops.filter(
          (p) =>
            isGenerator(p) ||
            projectItems.some((c) => c.owner === p.path && isGenerator(c)),
        )
      : tops
    visibleTops.sort((a, b) => a.title.localeCompare(b.title, "zh-Hans"))
    return {
      root,
      dir: currentDir,
      breadcrumbs,
      folders: [],
      items: visibleTops,
    }
  }

  // Inside "@/projects" or any nested tier/project/sub-folder (e.g. "@/projects/worlds", "@/projects/worlds/atlas/islands")
  const basePrefix = currentDir.endsWith("/") ? currentDir.slice(0, -1) : currentDir
  const descendants = projectItems.filter(
    (i) => i.path !== basePrefix && i.path.startsWith(basePrefix + "/") && matchesFilter(i),
  )

  const folderBuckets = new Map<string, CatalogItem[]>()
  const directItems: CatalogItem[] = []
  const baseSegCount = basePrefix.split("/").length

  for (const item of descendants) {
    const parts = item.path.split("/")
    const depth = parts.length - baseSegCount
    if (depth === 1) {
      const subChildren = descendants.filter(
        (other) => other.path !== item.path && other.path.startsWith(item.path + "/"),
      )
      if (subChildren.length) {
        const list = folderBuckets.get(item.path) ?? []
        list.push(item, ...subChildren)
        folderBuckets.set(item.path, list)
      } else {
        directItems.push(item)
      }
    } else if (depth > 1) {
      const childPath = parts.slice(0, baseSegCount + 1).join("/")
      const list = folderBuckets.get(childPath) ?? []
      list.push(item)
      folderBuckets.set(childPath, list)
    }
  }

  // Include external standalone projects (e.g. opened outside buildings/projects/) at root level
  if (currentDir === rootDir) {
    for (const item of projectItems) {
      if (item.group === "project" && !item.path.startsWith("@/projects/") && matchesFilter(item)) {
        directItems.push(item)
      }
    }
  }

  // Deduplicate items inside folderBuckets; keep worlds -> towns -> showcase order at projects root
  const tierOrder: Record<string, number> = { worlds: 0, towns: 1, showcase: 2 }
  const folders: TreeFolder[] = [...folderBuckets.entries()]
    .map(([path, rawList]) => {
      const unique = [...new Map(rawList.map((i) => [i.path, i])).values()]
      const name = path.split("/").at(-1) ?? path
      const selfItem = byPath.get(path)
      const topList = selfItem ? unique.filter((i) => i.path !== path) : unique.filter((i) => i.group === "project")
      const previews = (topList.length ? topList : unique)
        .map((i) => i.preview)
        .filter((p): p is string => !!p)
        .slice(0, 4)
      return {
        path,
        name,
        title: folderTitle(path, name),
        summary: folderSummary(path),
        count: topList.length || unique.length,
        generatorCount: unique.filter(isGenerator).length,
        previews,
        item: selfItem,
      }
    })
    .sort((a, b) => {
      const ao = tierOrder[a.name] ?? 99
      const bo = tierOrder[b.name] ?? 99
      if (ao !== bo) return ao - bo
      return a.title.localeCompare(b.title, "zh-Hans")
    })

  directItems.sort(
    (a, b) =>
      Number(isGenerator(b)) - Number(isGenerator(a)) ||
      Number(!!b.info) - Number(!!a.info) ||
      a.title.localeCompare(b.title, "zh-Hans"),
  )

  return {
    root,
    dir: currentDir,
    breadcrumbs,
    folders,
    items: directItems,
    parentItem: byPath.get(basePrefix),
  }
}

/** Count all descendants of a project/scene path in the catalog. */
export function childCountOf(items: CatalogItem[], path: string) {
  const prefix = path + "/"
  return items.filter((item) => item.path.startsWith(prefix)).length
}

/** Count procedural generators under a project/scene path (including itself). */
export function generatorCountUnder(items: CatalogItem[], path: string) {
  const prefix = path + "/"
  return items.filter((item) => (item.path === path || item.path.startsWith(prefix)) && isGenerator(item))
    .length
}

// Every word must occur somewhere. A named match outranks a passing mention in a usage note.
export function searchCatalog<T extends CatalogItem>(
  items: T[],
  input: string,
  foldersMeta: Record<string, FolderInfo> = {},
) {
  const terms = input.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return items
  const scored: { score: number; item: T }[] = []
  for (const item of items) {
    const { title, path, info } = item
    const names = [title, path].map((s) => s.toLowerCase())
    const folderTitles: string[] = []
    if (path.startsWith("@/")) {
      const segs = splitPath(path)
      for (let i = 1; i < segs.length; i++) {
        const fp = joinLibraryPath(segs.slice(0, i))
        if (foldersMeta[fp]?.title) folderTitles.push(foldersMeta[fp].title)
      }
    }
    const tags = [
      ...(info?.tags ?? []),
      info?.source,
      info?.category,
      info?.generator ? "可编程 生成器 generator procedural" : "",
      ...folderTitles,
      item.ownerTitle,
      ...(info?.sample?.controls ?? []),
    ]
      .join(" ")
      .toLowerCase()
    const notes = (info?.use ?? "").toLowerCase()
    let score = 0
    for (const term of terms) {
      if (names.includes(term)) score += 12
      else if (names.some((s) => s.includes(term))) score += 6
      else if (tags.includes(term)) score += 4
      else if (notes.includes(term) || item.entry === input) score++
      else {
        score = 0
        break
      }
    }
    if (score) scored.push({ item, score })
  }
  return scored.sort((a, b) => b.score - a.score).map((s) => s.item)
}

export function placementExample(path: string, options: object = {}) {
  const spec = path.endsWith(".ts") ? path : path.replace(/\/$/, "") + "/scene.ts"
  const args = Object.keys(options).length ? ", " + JSON.stringify(options) : ""
  return {
    import: "import asset from " + JSON.stringify(spec),
    place: 'place("asset", asset' + args + ")",
  }
}
