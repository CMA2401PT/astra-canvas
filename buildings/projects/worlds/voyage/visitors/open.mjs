import {readFileSync} from "node:fs"
import {gunzipSync} from "node:zlib"
import {atlas,unpack} from "./grid.mjs"

export function open(file=new URL("./world.js",import.meta.url)){
  const packed=readFileSync(file,"utf8").trim()
  const prefix='globalThis.VOYAGE_DATA="'
  if(!packed.startsWith(prefix)||!packed.endsWith('";'))throw Error("不认识的地图版本")
  const bytes=gunzipSync(Buffer.from(packed.slice(prefix.length,-2),"base64"),{maxOutputLength:128*1024*1024})
  return atlas(unpack(bytes))
}
