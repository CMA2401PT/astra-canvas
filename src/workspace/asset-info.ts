/** Small, optional notes beside a scene. Paths and ownership always come from the workspace. */
export interface AssetInfo {
  category: string
  tags?: string[]
  source?: string
  use?: string
  share?: boolean
  /** Measured default example, never a limit on other variants. */
  sample?: { size: number[]; controls: string[] }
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

export function isShared(item: CatalogItem) {
  return item.group === "library" || item.info?.share === true
}

// Every word must occur somewhere. A named match outranks a passing mention in a usage note.
export function searchCatalog<T extends CatalogItem>(items: T[], input: string) {
  const terms = input.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!terms.length) return items
  const scored: { score: number; item: T }[] = []
  for (const item of items) {
    const { title, path, info } = item
    const names = [title, path].map((s) => s.toLowerCase())
    const tags = [
      ...(info?.tags ?? []),
      info?.source,
      info?.category,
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
