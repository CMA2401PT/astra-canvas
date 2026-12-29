import {
  type IconNode,
  Box,
  Boxes,
  Blocks,
  View,
  Cylinder,
  Circle,
  Pentagon,
  Spline,
  Route,
  Mountain,
  Signpost,
  Dot,
  Folder,
  FolderOpen,
  Files,
  GalleryVerticalEnd,
  Orbit as Ring,
  ChevronDown,
  ChevronRight,
  Undo2,
  Redo2,
  Plus,
  Minus,
  Download,
  Maximize,
  Scan,
  Eye,
  EyeOff,
  Camera,
  Move,
  Layers,
  Settings2,
  Search,
  Brush,
  Eraser,
  MousePointer2,
  PenTool,
  RotateCcw,
  Trash2,
  Check,
  X,
  Grid2X2,
  Focus,
  CircleHelp,
  Pipette,
  TriangleAlert,
  Crosshair,
  Braces,
  Copy,
  SwatchBook,
  Sparkles,
  ArrowUpRight,
  PanelLeft,
  PanelLeftClose,
  PanelRightClose,
  SquarePlus,
  Ellipsis,
} from "lucide"
export const symbols = {
  box: Box,
  voxel: Boxes,
  blocks: Blocks,
  view: View,
  cylinder: Cylinder,
  ellipsoid: Circle,
  face: Pentagon,
  line: Spline,
  road: Route,
  terrain: Mountain,
  junction: Signpost,
  point: Dot,
  group: Folder,
  open: FolderOpen,
  files: Files,
  stack: GalleryVerticalEnd,
  ring: Ring,
  down: ChevronDown,
  right: ChevronRight,
  undo: Undo2,
  redo: Redo2,
  plus: Plus,
  minus: Minus,
  download: Download,
  expand: Maximize,
  scan: Scan,
  eye: Eye,
  hidden: EyeOff,
  camera: Camera,
  move: Move,
  layers: Layers,
  sliders: Settings2,
  search: Search,
  brush: Brush,
  erase: Eraser,
  select: MousePointer2,
  pointTool: PenTool,
  reset: RotateCcw,
  trash: Trash2,
  check: Check,
  x: X,
  grid: Grid2X2,
  focus: Focus,
  help: CircleHelp,
  pick: Pipette,
  warn: TriangleAlert,
  target: Crosshair,
  code: Braces,
  copy: Copy,
  swatch: SwatchBook,
  spark: Sparkles,
  go: ArrowUpRight,
  sidebar: PanelLeft,
  closeLeft: PanelLeftClose,
  closeRight: PanelRightClose,
  addView: SquarePlus,
  more: Ellipsis,
}
export type SymbolName = keyof typeof symbols
export function escapeText(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")
}
export function icon(symbol: IconNode, size = 16) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    symbol
      .map(
        ([tag, attrs]) =>
          "<" +
          tag +
          " " +
          Object.entries(attrs)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>"
  )
}
