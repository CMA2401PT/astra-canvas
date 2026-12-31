// Bundle this module with esbuild for direct file: access without a server.
import {atlas,unpack} from "./grid.mjs"
export {readPlate,starView,camera,postcard,fromPostcard} from "./sight.mjs"
export {painter} from "./trace.mjs"
export {expand,frame,unit,cross} from "./bricks.mjs"

export async function load(){
  const binary=atob(globalThis.VOYAGE_DATA)
  delete globalThis.VOYAGE_DATA
  const packed=new Uint8Array(binary.length)
  for(let i=0;i<binary.length;i++)packed[i]=binary.charCodeAt(i)
  const decoded=new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))
  const buffer=await new Response(decoded).arrayBuffer()
  return atlas(unpack(new Uint8Array(buffer)))
}
