import type { Point } from "astra-canvas"
import { mix } from "../craft.ts"

// Foot level. Keep the three level junctions square to the neighboring floor.
export const up:Point[]=[
  [-83,7,62],[-99,8,55],[-138,24,31],[-161,43,-8],[-158,58,-48],
  [-129,78,-93],[-79,100,-119],[-32,122,-116],[19,143,-102],
  [75,168,-95],[116,190,-67],[137,210,-26],[129,227,24],[99,244,57],
  [44,263,73],[-23,285,63],[-83,307,38],[-128,332,5],[-140,349,-36],
  [-119,367,-71],[-65,387,-91],[-27,408,-65],[-36,431,-15],[-78,455,29],
  [-110,476,66],[-117,481,79],[-121,481,83],[-130,481,84],[-147,493,79],[-180,517,61],
  [-206,541,31],[-214,566,-7],[-201,582,-34],[-171,600,-35],
  [-152,610,-25],[-141,610,-25],
]
export const cloudFork:Point[]=[[-119,481,84],[-106,481,89],[-92,487,96],[-65,499,94],[-43,504,84.5],[-28.6,504,84.5]]
export const herFork:Point[]=[[-119,481,84],[-129,481,96],[-144,481,104],[-164,481,104]]
export const midway:Point = [-163,481,104]
export const initial:Point[]=[[-142,7,108.5],[-103,7,108.5],[-87,7,90],[-83,7,62],[-54,7,50],[12,7,52],[61,7,61],[111,7,67],[111.5,7,97.5]]
export const firstBall:Point[]=[[-127,7,108.5],[-115,10,114],[-108,16,133],[-108,16,147]]

export function span(a:Point,b:Point){return Math.hypot(a[0]-b[0],a[2]-b[2])}

// Chord-length cubic Hermite. Altitude uses harmonic slopes to avoid overshoot
// at a level landing. One table supplies masonry, the walkable road and the rails.
export function survey(path:Point[]){
  const distance=path.slice(1).map((b,i)=>span(path[i],b))
  const grade=distance.map((d,i)=>(path[i+1][1]-path[i][1])/d)
  const vectors=path.map((p,i)=>{
    const before=path[i-1]||p,after=path[i+1]||p
    const a=grade[i-1]??grade[i],b=grade[i]??a
    const length=(distance[i-1]||0)+(distance[i]||0)
    return [(after[0]-before[0])/length,a*b>0?2*a*b/(a+b):0,(after[2]-before[2])/length]
  })
  const samples:Point[]=[path[0]], metres=[0]
  for(let i=0;i<path.length-1;i++){
    const n=Math.ceil(distance[i]/2.65)
    for(let k=1;k<=n;k++){
      const t=k/n,u=1-t
      const v=(axis:number)=>mix(path[i][axis],path[i+1][axis],t*t*(3-2*t))+
        t*u*distance[i]*(u*vectors[i][axis]-t*vectors[i+1][axis])
      const pos:Point=[v(0),v(1),v(2)]
      metres.push(metres.at(-1)!+span(pos,samples.at(-1)!))
      samples.push(pos)
    }
  }
  const length=metres.at(-1)!
  const at=(s:number,lateral=0,h=0):Point=>{
    let a=0,b=metres.length-1
    while (b-a>1) { const m=(a+b)>>1; if(metres[m]<s) a=m; else b=m }
    const A=samples[a],B=samples[b],d=metres[b]-metres[a],t=(s-metres[a])/d
    return [mix(A[0],B[0],t)+lateral*(B[2]-A[2])/d,mix(A[1],B[1],t)+h,
      mix(A[2],B[2],t)-lateral*(B[0]-A[0])/d]
  }
  return {length,metres,samples,at}
}
