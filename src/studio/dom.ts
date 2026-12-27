export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

export function downloadUrl(href: string, name: string): void {
  const el = document.createElement("a")
  el.href = href
  el.download = name
  el.click()
}
