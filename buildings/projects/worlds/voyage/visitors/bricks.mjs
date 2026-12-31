// Shared CPU/GPU layout. One directory per 8-cube, 0 reserved for empty space.
// Inside a brick X varies fastest, then Z, then Y. Material 0 represents air.
export function expand(g){
  const {metadata:{size:[w,h,d]},offsets,runs}=g
  const nx=(w+7)>>3,nz=(d+7)>>3,ny=(h+7)>>3
  const index=new Uint32Array(nx*ny*nz)
  let count=0
  for(let z=0;z<d;z++)for(let x=0;x<w;x++){
    const k=z*w+x,base=(z>>3)*nx+(x>>3)
    for(let j=offsets[k]*4;j<offsets[k+1]*4;j+=4){
      for(let b=runs[j]>>3;b<=(runs[j+1]-1)>>3;b++){
        const i=b*nx*nz+base
        if(!index[i])index[i]=++count
      }
    }
  }
  // 32 by 32 bricks per slice, padded to one complete slice.
  const layers=Math.ceil((count+1)/1024)
  const data=new Uint16Array(layers*1024*512)
  for(let z=0;z<d;z++)for(let x=0;x<w;x++){
    const k=z*w+x,base=(z>>3)*nx+(x>>3),o=(z&7)*8+(x&7)
    for(let j=offsets[k]*4;j<offsets[k+1]*4;j+=4){
      for(let y=runs[j];y<runs[j+1];y++){
        const b=index[(y>>3)*nx*nz+base]
        data[(b<<9)+(y&7)*64+o]=runs[j+2]+1
      }
    }
  }
  return {data,index,count,nx,ny,nz,layers}
}
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const unit=a=>{const n=Math.hypot(...a);return a.map(v=>v/n)}
export const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
export function frame(cam){
  const {eye,target,fov}=cam
  const f=unit(target.map((v,i)=>v-eye[i]))
  const r=unit(cross(f,Math.abs(f[1])>.9999?[0,0,-1]:[0,1,0]))
  const u=cross(r,f)
  return {f,r,u,scale:cam.ortho?cam.ortho/2:Math.tan(fov*Math.PI/360)}
}
