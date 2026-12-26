import type { Layer } from "../../scene/document.ts"

let dismiss = 0

/** Capture exactly the displayed instance and edit layer, including unsaved trials. */
export async function downloadSchem(
  title: string,
  snapshot: { code: string; layer: Layer; solo?: string },
  download: (href: string, name: string) => void,
) {
  const button = document.querySelector<HTMLButtonElement>('[data-action="export-schem"]')!
  const status = document.getElementById("schem-status")!
  if (button.disabled) return
  button.disabled = true
  clearTimeout(dismiss)
  status.classList.remove("error")
  status.textContent = "正在导出 Java 建筑…"
  status.hidden = false
  try {
    const response = await fetch("java/schem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshot),
    })
    if (!response.ok) throw Error((await response.json()).error ?? "请检查工程和 Java 绑定")
    const blocks = Number(response.headers.get("X-Astra-Blocks"))
    const unbound = Number(response.headers.get("X-Astra-Unbound"))
    const name = (title + (snapshot.solo ? "-" + snapshot.solo : "")).replace(/[<>:"/\\|?*\p{Cc}]/gu, "-").trim()
    const file =
      Array.from(name || "AstraCanvas")
        .slice(0, 60)
        .join("") + ".schem"
    const url = URL.createObjectURL(await response.blob())
    // Leave enough time for the browser to start reading this download.
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    download(url, file)
    status.textContent =
      "已导出 " +
      file +
      " · " +
      blocks.toLocaleString() +
      " 格" +
      (unbound ? " · " + unbound.toLocaleString() + " 格未绑定，已留空" : "")
  } catch (e) {
    status.classList.add("error")
    status.textContent = "导出失败 · " + (e instanceof Error ? e.message : String(e))
  } finally {
    button.disabled = false
    dismiss = window.setTimeout(() => (status.hidden = true), 6000)
  }
}
