import { type Fill, type Point } from "astra-canvas"
import { Joinery, clamp, grain, wave, seq, tau, beacon } from "../craft.ts"

export const bank:Fill = {
  name:"等高线与第一朵花",preview:"fern",
  apply({local:[x,y,z],seed,random}){
    const r=Math.hypot((x+108)/48,(z-147)/33)
    const noise=wave(x/6,z/6,seed)
    const grade=1-clamp((r-.46)/.55)
    const h=Math.min(16,Math.floor(1+20*grade+5*noise*grade))
    if(r>1+.03*noise) return
    if(h-y>4 && r<.89 && y>=0) return
    if(y>h){
      if(y>h+1||r<.57||random(3)<.68)return
      return random(8)>.93?"flame":random(4)<.22?"petal":"bud"
    }
    if(h-y<1 && r<.84) return r<.42?"bud":random()>.56?"fern":"darkLeaf"
    return y<1?"foam":noise>.72?"stone":random(1)>.46?"ash":"shade"
  }
}

export function port(p:Joinery,id:string,x:number,z:number,w:number,d:number,h=7,open=false) {
  const j=p.group(id,{translate:[x,h,z]})
  j.box("underside","iron",[0,-2.1,0],[w,2.2,d])
  j.box("pier",open?"ashwood":"stone",[0,-.54,0],[w,1.14,d])
  for(const sign of [-1,1]){
    j.box("face-"+sign,"shade",[0,-h*.5-1,sign*(d/2-1)],[w,h+2,2.3])
    j.box("rim-"+sign,"edge",[0,-.51,sign*(d/2-1)],[w,1.1,2.3])
    j.box("tall-"+sign,"ash",[sign*(w/2-1),-h*.5-1,0],[2,h+2,d])
    for(let i=0;i<=Math.floor(w/9);i++){
      const x=(i/Math.floor(w/9)-.5)*(w-2)
      j.box("pylon-"+sign+"-"+i,open?"keel":"stone",[x,-h*.5-1,sign*d/2],[2.4,h+2,3.4])
      if(i%4===1 && sign>0 && d>20)
        beacon(j,"mooring-"+i,[Math.floor(x)+.5,0,Math.floor(d/2)+.5],true)
      else j.box("bit-"+i+"-"+sign,"gold",[x,-1,sign*d/2],[2.2,1.6,3.6])
    }
  }
}

export function boat(p:Joinery,id:string,point:Point,k:number,yaw:number,lateen:boolean){
 const j=p.group(id,{translate:point,rotate:yaw})
 const size=seq(20,t=>t)
 function side(s:number,d:number,h:number){
   return size.map((t):Point=>[(t-.5)*k,.3+h+1.9*(2*t-1)**4,s*d*Math.max(.06,Math.sin(Math.PI*t)**.74)])
 }
 j.strip("deck","ashwood",side(-1,k*.184,.35),side(1,k*.184,.35))
 for(const s of [-1,1]){
   j.strip("flank"+s,"keel",side(s,k*.128,-2),side(s,k*.19,1.6),1.35)
   j.line("gunwale"+s,"copper",side(s,k*.19,1.75),.9)
   j.line("gilded"+s,"gold",side(s,k*.185,1.15),0)
 }
 const h=k*(lateen?.94:.59)
 j.line("mast","umber",[[0,0,0],[0,h,0]],.94)
 j.line("stay","edge",[[-.49*k,3,0],[0,h-2,0],[.49*k,3,0]])
 j.line("boom","copper",[[0,4,0],[-k*.41,5,0]],.78)
 if(lateen){
   j.strip("sail","paper",seq(10,t=>[-k*.4*(1-t),4+(h-7)*t,1]),
     seq(10,t=>[-1,4+(h-7)*t,1+Math.sin(Math.PI*t)*2.7]))
   j.face("jib","vellum",[[1,4,.5],[.4*k,4,.5],[1,h-3,.5]])
 }else{
   j.box("cabin","stone",[-4,3,0],[7.5,4,5.7])
   j.box("lights","amber",[-4,3,0],[7.6,1,5.9])
   j.box("hatch","green",[-4,5,0],[9,1.3,7])
 }
 j.line("pennant","heart",[[0,h-1,0],[-4,h-.8,1],[-7,h-2,0]],.92)
 j.box("lamp","flame",[.38*k,3,0],[1.52,2.8,1.48])
}

export function crane(j:Joinery,x:number,z:number,scale:number,angle:number){
 const g=j.group("derrick-"+x,{translate:[x,7,z],rotate:angle,scale})
 g.cylinder("shoe","iron",[0,2,0],5.4,4,4)
 for(const sign of [-1,1]){
   const d=2.5*sign
   g.line("stack-"+sign,"copper",[[0,4,d],[0,27,d]],1.3)
   g.line("arm-"+sign,"gold",[[-12,15,d],[0,16,d],[25,26,d]],1.1)
   g.line("strut-"+sign,"iron",[[0,5,d],[17,22,d]],.8)
   g.line("cable-"+sign,"ink",[[-12,14,d],[0,29,d],[25,26,d],[25,12,d]],0)
 }
 g.box("cab","green",[-6,13,0],[8,6,8])
 g.box("view","amber",[-6,14,0],[9,2,8.1])
 g.box("lid","bronze",[-6,16,0],[10,1,9])
 g.box("crate","umber",[25,10,0],[6,5,6])
 g.box("band","copper",[25,10,0],[6.2,1.7,6.2])
}

export function chimney(g:Joinery,x:number,z:number,h:number,id:string){
 const j=g.group(id,{translate:[x,7,z]})
 j.cylinder("kiln","wine",[0,h/2,0],7.5,h,4.7)
 j.cylinder("foot","iron",[0,12,0],9,24)
 for(let k=0;k<7;k++){
   const t=k/7
   j.cylinder("hoop-"+k,k%3?"bronze":"gold",[0,t*h+4,0],8.2-2.7*t,1.6)
 }
 j.cylinder("crown","copper",[0,h,0],6.7,2)
 j.cylinder("fire","ink",[0,h+1,0],4.7,1.5)
 for(let i=0;i<21;i++){
   const t=i/20
   const p:Point=[t*t*47+grain(i,5,12)*3,h+4+t*25+Math.sin(tau*t)*1.5,-14*t]
   const r=1.9+t*3.4*grain(6,i,351)
   j.oval("steam-"+i,i%4===0?"vapor":"steam",p,[r+t,r*1.3,r])
 }
}
