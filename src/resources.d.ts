// The project loader bundles Wavefront source text so it is available in
// headless builds, browser previews and workers without file-system access.
declare module "*.obj" {
  const obj: string
  export default obj
}
declare module "*.mtl" {
  const mtl: string
  export default mtl
}
declare module "*.schem" {
  const bytes: Uint8Array
  export default bytes
}
