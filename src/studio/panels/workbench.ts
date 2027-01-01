// Keep panel state local to this window, independent of scene edits and camera history.
const element = (id: string) => document.getElementById(id)!
const left = element("left")
const right = element("right")
const launcher = element("open-left")
const small = matchMedia("(max-width: 759px)")
const compact = matchMedia("(max-width: 560px)")

function scene(open: boolean) {
  left.hidden = !open
  if (open && small.matches) right.hidden = true
  launcher.setAttribute("aria-expanded", String(open))
  launcher.title = open ? "收起场景" : "展开场景"
}

// Opening properties is reserved for deliberate selection in the scene panel.
export function inspectSelection() {
  if (small.matches) scene(false)
  right.hidden = false
}

function positionMenu(menu: HTMLElement, anchor: HTMLElement, above: boolean) {
  const rect = anchor.getBoundingClientRect()
  const x = rect.right - menu.offsetWidth
  menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + "px"
  menu.style.top = above ? "auto" : rect.bottom + 6 + "px"
  menu.style.bottom = above ? innerHeight - rect.top + 8 + "px" : "auto"
}

export function placeMenus() {
  const options = element("options"),
    creation = element("creation")
  if (options.matches(":popover-open")) positionMenu(options, element("dock"), true)
  if (creation.matches(":popover-open")) positionMenu(creation, element("add"), false)
}

export function bindWorkbench(onToggle: () => void) {
  launcher.onclick = () => {
    scene(left.hidden)
    onToggle()
  }
  element("close-left").onclick = () => {
    scene(false)
    onToggle()
    launcher.focus({ preventScroll: true })
  }
  element("close-right").onclick = () => {
    right.hidden = true
    onToggle()
    launcher.focus({ preventScroll: true })
  }
  small.onchange = () => {
    if (small.matches && !right.hidden) scene(false)
  }
  // Move history into the menu on phones. Each action has a single button.
  function layout() {
    const actions = element("actions")
    if (compact.matches) element("options").prepend(actions)
    else element("more").before(actions)
    placeMenus()
  }
  compact.onchange = layout
  layout()
  window.addEventListener("resize", placeMenus)
  element("options").addEventListener("toggle", placeMenus)
  document.querySelectorAll("button[title]").forEach((el) => {
    if (!el.hasAttribute("aria-label") && !el.textContent?.trim())
      el.setAttribute("aria-label", el.getAttribute("title")!)
  })
}

// Reserve only the portion of this camera covered by the open panels.
// Very narrow strips are left alone until the user closes the panel.
export function clearSpace(frame: HTMLElement) {
  const box = frame.getBoundingClientRect()
  const bar = element("dock").getBoundingClientRect()
  const x = left.hidden ? 0 : Math.max(0, left.getBoundingClientRect().right + 8 - box.left)
  const end = right.hidden ? 0 : Math.max(0, box.right - right.getBoundingClientRect().left + 8)
  const bottom = bar.right > box.left && bar.left < box.right ? Math.max(0, box.bottom - bar.top + 8) : 0
  const width = frame.clientWidth - x - end,
    height = frame.clientHeight - bottom
  if ((x || end || bottom) && width >= 100 && height >= 100) return { x, width, height }
}
