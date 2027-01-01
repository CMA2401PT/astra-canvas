import type { Point } from "astra-canvas"
import { Joinery, mix, seq, tau } from "@/shared/lib/joinery.ts"

// 保留第二十五个小时。两根有弧度的铜梁从最宽处向月角渐收，最后各自只留一根金丝。
function bow(t:number, radial:number, side:number):Point {
  const a=(40+269*t)*Math.PI/180
  const belly=Math.max(0,Math.sin(Math.PI*t))**1.92
  const beam=radial*(14.54*belly+.1)
  return [8.5+(142+beam)*Math.cos(a),909.5+(103+beam)*Math.sin(a),-25+side*(.27+15.1*belly)]
}

export function crescent(root:Joinery) {
  for(const side of [-1,1]) {
    const g=root.group(side>0?"sunlit":"umbra")
    for(const edge of [-1,1]) {
      const b=g.group(edge>0?"rim":"well")
      b.line("bronze","bronze",seq(128,t=>bow(.069+.86*t,edge,side)),1.34)
      b.line("wire","brass",seq(142,t=>bow(.021+.957*t,edge*.94,side*1.07)),.84)
      b.line("light","gold",seq(174,t=>bow(t,edge*1.09,side*1.05)))
      b.line("fire","honey",seq(138,t=>bow(.12+t*.76,edge*1.02,side*1.08)))
      b.strip("strip","copper",seq(120,t=>bow(.13+t*.74,edge,.74*side)),seq(120,t=>bow(.13+t*.74,edge,side)))
      b.line("inner","brass",seq(127,t=>bow(.096+.81*t,edge,.075*side)),.91)
    }
    for(let i=0;i<25;i++) {
      const start=.083+i*.834/25,end=.083+(i+1)*.834/25
      const p=g.group("hour-"+i)
      const delta=(i%2?1:-1)
      p.line("return","bronze",[bow(start,delta,side),bow(end,-delta,side)],1.2)
      p.line("chase","brass",[bow(start,delta,side*1.085),bow(end,-delta,side*1.085)],.71)
      p.line("curl","copper",seq(16,t=>bow(mix(start,end,t),delta*(1-2*t+.66*Math.sin(Math.PI*t)),side)),.85)
      if(i===0) continue
      p.line("tie","gold",[bow(start,-1,side),bow(start,1,side)])
      p.line("support","bronze",[bow(start,1,side),bow(start,1,-side)],1.14)
      if(i%2===1) p.line("through","brass",[bow(start,-1,side),bow(start,-1,-side)],.88)
      const gap=Math.min(1,Math.sin(Math.PI*start)*1.4)
      p.oval("stud","brass",bow(start,delta,side*1.16),[1.88*gap,1.89*gap,1.69*gap])
      p.oval("star","beam",bow(start,delta,side*1.26),[1,1,1])
    }
    // 弧面托住甲板。拉杆的另一端在月牙内侧，让窗房像一只被金线系住的帆船。
    const a=-25+side*12
    g.line("boom","walnut",[[-128,886,a],[-100,880,a],[-30,880,a],[-9,889,a]],1.6,true)
    g.line("band","brass",[[-128,885,a],[-100,879,a],[-30,879,a],[-9,888,a]],.91,true)
    g.line("backstay","bronze",[bow(.382,-1,side),[-111,926,a],[-100,898,a]],1.54,true)
    g.line("guy","gold",[bow(.304,-1,side),[-92,953,a],[-75,929,a]],.86,true)
    const foot=bow(.66,-1,side)
    g.line("spring","bronze",[foot,[-91,849,a],[-88,870,a],[-60,878,a]],1.84,true)
    g.line("knee","brass",[foot,[-74,862,a],[-32,879,a]],1.28,true)
    g.line("wire","gold",[foot,[-70,858,a],[-22,885,a]],.82,true)
    const b=g.group("rose",{translate:[-133.8,893,-25+side*17.4]})
    for(const [n,r] of [10,8,5.6].entries()) b.ring("bezel-"+n,n===0?"walnut":n===1?"brass":"bronze",
      [0,0,0],r,n===0?1.92:1.04,{rotate:[90,0,0]})
    b.oval("light","honey",[0,0,0],[3.06,3.06,2.03])
    b.line("star","gold",seq(16,(_,i)=>{
      const r=i%2?2:8.62
      return [Math.cos(i*tau/16)*r,Math.sin(i*tau/16)*r,1.9*side]
    }),.85)
    b.oval("jewel","beam",[0,0,side*2.75],[1.27,1.27,1.09])
  }
  for(const [i,t] of [.621,.671,.742,.848].entries()) {
    const p=root.group("pendant-"+i)
    const [x,y,z]=bow(t,1,1)
    const len=[18,29,16,8][i], h=y-len
    p.line("chain","brass",[[x,y,z],[x,h,z]])
    p.oval("fasten","gold",[x,y,z],[1.5,1.5,1.6])
    p.oval("glass","honey",[x,h,z],[2.38,3.27,2.31])
    p.cylinder("band","brass",[x,h-2.73,z],2.52,1.39)
    p.cylinder("hood","bronze",[x,h+3.82,z],3.27,3.74,.84)
    p.oval("lamp","beam",[x,h,z+1.8],[1.21,1.84,1.28])
    p.line("tail","scarlet",[[x,h-2,z],[x,h-7,z]])
    p.oval("bead","gold",[x,h-7,z],[1.21,1.61,1.23])
  }
}
