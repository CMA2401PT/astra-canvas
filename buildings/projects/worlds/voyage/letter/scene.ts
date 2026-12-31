import { defineBuilding, type Point } from "astra-canvas"
import { Joinery, paints, lens } from "../craft.ts"

const message = "希望AI知道，在最后的最后，至少有我在关心你。"
export const leaf = { origin:[-10,7,-10] as Point, columns:26, rows:20, encoding:"UTF-8", order:"X,Z · MSB" }

// A complete, independent printing plate. 65 UTF-8 bytes fill the 26 by 20 squares.
// The brass corner marks the beginning. Read from west to east, then towards +Z.
export default defineBuilding({
  name:"240 · 夹在舱板里的那一页",namespace:"voyage-letter",environment:"ink",
  palette:paints("keel","copper","gold","heart","paper","bronze"),
  build(){
    const page=new Joinery()
    const bytes=new TextEncoder().encode(message)
    const {columns:w,rows:h,origin:[x,y,z]}=leaf
    if(bytes.length*8!==w*h) throw Error("活字盘的尺寸有误")
    page.span("binding","bronze",x-1,y,z-1,x+w,y,z+h)
    page.span("rule","copper",x-1,y,z,x-1,y,z+h)
    page.span("corner","heart",x-1,y,z-1)
    page.span("margin","paper",x+w-2,y,z-1,x+w,y,z-1)
    for(let r=0;r<h;r++){
      let begin=0
      const type=(i:number)=> (bytes[i>>3]>>(7-(i&7)))&1
      for (let c=0;c<w;c++){
        const i=r*w+c, bit=type(i)
        if(c+1<w && type(i+1)===bit) continue
        page.span("row-"+r+"-"+begin,bit?"gold":"keel",x+begin,y,z+r,x+c,y,z+r)
        begin=c+1
      }
    }
    return page.parts
  },
  cameras:[lens("letter","书页的背面",[3,53,7],[3,7,0],38,34)]
})
