import { defineBuilding, type Sample, type Point } from "astra-canvas"
import { Workshop,camera,pi,steps } from "../../joinery.ts"
import { enamels } from "../../lacquer.ts"
const digits: Record<string,string[]> = {
  "2": ["..#####..",".#######.","##.....##","##.....##",".......##","......##.",".....##..","....##...","..###....",".###.....","###....##","#########","#########"],
  "0": ["..#####..",".#######.","###...###","##.....##","##.....##","##.....##","##.....##","##.....##","##.....##","##.....##","###...###",".#######.","..#####.."],
  "7": ["#########","#########","##.....##","......###","......##.",".....###.",".....##..","....###..","....##...","...###...","...##....","..###....","..##....."],
}
function stamp(x:number,y:number){
  const i=Math.floor((x+22)/12)
  return digits["2027"[i]]?.[6-y]?.[x+22-12*i]==="#"
}
// 中间两面均有鎏金数字，背面反向雕刻，尾端随红绸向后卷。
function brocade({local:[X,Y,Z]}:Sample){
  const x=Math.floor(X),w=Math.abs(x),y=Math.floor(Y),z=Math.floor(Z)
  const t=(w/32)**2
  const line=Math.round(3*t),v=y-line
  const edge=Math.abs(v),th=Math.round(3*t)
  if(w>31||edge>10)return
  if(z===2-th&&stamp(x,v) || z===-2-th&&stamp(-x,v))return Math.abs(v)===6?"brass":"candle"
  if(Math.abs(z+th)>1)return
  if(edge===10)return "ochre"
  if(edge===9)return Math.abs(w-26)<2?"candle":"brass"
  if(w===31||edge===8)return "wine"
  if(w>=24){
    const diamond=Math.abs(w-27)+Math.abs(v)
    if(diamond<=1)return "lamp"
    if(diamond===3||diamond===5&&Math.abs(v)>2)return "brass"
  }
  if(stamp(x-1,v+1)||stamp(x,v))return "wine"
  return v< -6 || Math.abs(z+th)===0?"berry":"red"
}
function tail({local:[X,Y,Z]}:Sample){
  const t=Math.abs(Math.floor(X))-25
  const a=t/24
  const z=Math.floor(Z)+8+Math.round(3.9*Math.sin(a*pi*1.4))
  const y=Math.floor(Y)+6-Math.round(5*Math.sin(a*pi*1.74)-1.1*a)
  if(Math.abs(z)>1||Math.abs(y)>7||t<6-Math.abs(y)||t>17+Math.abs(y))return
  if(t<8)return z<0?"ink":"wine"
  if(Math.abs(y)===7)return "brass"
  return y< -4||z===-1?"berry":"red"
}
export default defineBuilding({
  name:"题年 · 流金锦带",namespace:"gilded-year",environment:"ink",
  palette:enamels("brass ochre candle lamp wine berry red ink knot rail"),
  fills:{brocade:{name:"双面织金",preview:"red",apply:brocade},sash:{name:"燕尾",preview:"berry",apply:tail}},
  build(){
    const s=new Workshop()
    for(const side of [-1,1]){
      s.box("tail"+side,"sash",[side*24,-23,-14],[side*50,8,-1])
      s.box("hem"+side,"wine",[side*30,-8,-9],[side*31,12,-4])
      s.box("tie"+side,"brass",[side*29,-8,-6],[side*30,11,-5])
      s.box("bell"+side,"knot",[side*29,-14,-2],[side*29,-8,-2])
      s.bulb("gem"+side,"lamp",[side*29,-14,-2],[1.9,1.6,1.9])
      for(const q of [-1,0,1])s.wire("tassel"+side+"."+q,"rail",steps(4).map((t):Point=>
        [side*29+q*(1+.45*t)+1.45*side*t*t,-15-(5-Math.abs(q))*t,-2-t]))
    }
    s.box("year","brocade",[-31,-11,-6],[31,13,2])
    return s.parts
  },
  cameras:[camera("ribbon","题年",[0,2,112],[0,-2,0],35)],
})
