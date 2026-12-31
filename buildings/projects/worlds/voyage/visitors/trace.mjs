import {expand,unit,frame} from "./bricks.mjs"

const sat=v=>Math.min(1,Math.max(0,v))
const integer=Math.floor
function hash(x,y,z){
  let n=Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791)
  n=Math.imul(n^(n>>>16),0x85ebca6b)
  return ((n^(n>>>13))>>>0)*2.3283064365386963e-10
}

// A small, self-contained voxel camera. Sky is an angular colour field.
// Every object, including the Sun, is read out of the same voxel table as walk().
export function painter(g,cache=expand(g)){
  const {data,index,nx,nz}=cache
  const {materials,origin:[ox,oy,oz],size:[W,H,D],targets:{sun}}=g.metadata
  const [sx,sy,sz]=sun.map((n,i)=>n-g.metadata.origin[i])
  const layers=nx*nz
  const rgba=new Float32Array((materials.length+1)*8)
  const slim=new Uint8Array(materials.length+1)
  for(let i=0;i<materials.length;i++){
    const {key,color,texture=0,glow=0,shape,opacity=1}=materials[i]
    const rgb=[1,3,5].map(a=>parseInt(color.slice(a,a+2),16))
    if(!rgb.every(Number.isFinite))throw Error("无色的方块 "+key)
    slim[i+1]=shape==="fence"?1:0
    rgba.set([...rgb,glow,texture,shape==="slab"?.5:1,opacity,
      +(key==="voyage-light::white"||key==="voyage-light::edge")],(i+1)*8)
  }
  let tx=0,way=0,hx=0,hy=0,hz=0
  const material=(x,y,z)=>{
    if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return 0
    const b=index[(y>>3)*layers+(z>>3)*nx+(x>>3)]
    return data[(b<<9)+((y&7)<<6)+((z&7)<<3)+(x&7)]
  }
  function march(x,y,z,a,b,c,shadow=false){
    const ia=1/(a||1e-13),ib=1/(b||1e-13),ic=1/(c||1e-13)
    const dx=ia>0?1:-1,dy=ib>0?1:-1,dz=ic>0?1:-1
    const rx=(dx>0?0:W),ry=(dy>0?0:H),rz=(dz>0?0:D)
    const fromX=(rx-x)*ia,fromY=(ry-y)*ib,fromZ=(rz-z)*ic
    let t=Math.max(0,fromX,fromY,fromZ)
    const far=Math.min((W-rx-x)*ia,(H-ry-y)*ib,(D-rz-z)*ic)
    if(far<=t)return 0
    let last=t===fromX?dx:t===fromY?dy*2:dz*3
    const ix=+(dx>0),iy=+(dy>0),iz=+(dz>0)
    for(let step=0;t<far-1e-7 && step<1900;step++){
      const u=t+1e-6
      const p=integer(x+a*u),q=integer(y+b*u),r=integer(z+c*u)
      const shelf=index[(q>>3)*layers+(r>>3)*nx+(p>>3)]
      const span=shelf?1:8,mask=-span
      const X=((p&mask)+ix*span-x)*ia,Y=((q&mask)+iy*span-y)*ib,Z=((r&mask)+iz*span-z)*ic
      const next=Math.min(X,Y,Z)
      if(shelf){
        const cell=data[(shelf<<9)+((q&7)<<6)+((r&7)<<3)+(p&7)]
        const slot=cell<<3
        if(cell && rgba[slot+6]>(shadow?.83:.56)){
          if(slim[cell]){
            // A short rail reaches another post or a solid neighbour. Boxes
            // use the same half-open convention as the dense grid.
            let start=Infinity,normal=0
            const piece=(x0,y0,z0,x1,y1,z1)=>{
              const A=(p+(dx>0?x0:x1)-x)*ia,B=(q+(dy>0?y0:y1)-y)*ib,C=(r+(dz>0?z0:z1)-z)*ic
              const end=Math.min((p+(dx>0?x1:x0)-x)*ia,(q+(dy>0?y1:y0)-y)*ib,(r+(dz>0?z1:z0)-z)*ic)
              const enter=Math.max(A,B,C,0)
              if(enter<end && enter<start){
                normal=enter===A?dx:enter===B?2*dy:3*dz
                start=enter
              }
            }
            piece(.375,0,.375,.625,1,.625)
            for(const y0 of [.375,.75]){
              for(const side of [-1,1]){
                const begin=side===-1?0:.5
                if(material(p+side,q,r))piece(begin,y0,.4375,begin+.5,y0+.1875,.5625)
                if(material(p,q,r+side))piece(.4375,y0,begin,.5625,y0+.1875,begin+.5)
              }
            }
            if(start<Infinity){tx=start;way=normal;hx=p;hy=q;hz=r;return cell}
          }else if(rgba[slot+5]===1||y+Math.min(u*b,next*b)<q+.5){
            if(b<0&&rgba[slot+5]<1 && y+b*u>q+.5){t=(q+.5-y)*ib;last=-2}
            tx=t;way=last;hx=p;hy=q;hz=r
            return cell
          }
        }
      }
      last=next===X?dx:next===Y?dy*2:dz*3
      t=next
    }
    return 0
  }

  function paint(cam,width,height,{shadows=true,ambient=true}={}){
    const pixels=new Uint8ClampedArray(width*height*4)
    const {f,r,u,scale}=frame(cam)
    const [x,y,z]=cam.eye.map((n,i)=>n-g.metadata.origin[i])
    const [vx,vy,vz]=unit([sx-x,sy-y,sz-z])
    const [sunX,sunY]=[dot3(r,sx-x,sy-y,sz-z),dot3(u,sx-x,sy-y,sz-z)]
    const solarDistance=Math.max(28,Math.hypot(sx-x,sy-y,sz-z))
    const t=cam.ortho?1:sat((y-315)/197),low=1-t*t*(3-2*t)
    function dot3(v,a,b,c){return v[0]*a+v[1]*b+v[2]*c}
    for(let j=0,o=0;j<height;j++) for(let i=0;i<width;i++,o+=4){
      const du=(2*i+1-width)*scale/height,dv=(height-2*j-1)*scale/height
      const A=du*r[0]+dv*u[0],B=du*r[1]+dv*u[1],C=du*r[2]+dv*u[2]
      const X=x+(cam.ortho?A:0),Y=y+(cam.ortho?B:0),Z=z+(cam.ortho?C:0)
      let a=f[0]+(cam.ortho?0:A),b=f[1]+(cam.ortho?0:B),c=f[2]+(cam.ortho?0:C)
      const len=1/Math.sqrt(a*a+b*b+c*c)
      a*=len;b*=len;c*=len
      const m=march(X,Y,Z,a,b,c)
      let R=0,G=0,L=0
      if(!m){
        const h=cam.ortho?(dv-sunY)/107:(b-vy)*2.83
        const d=cam.ortho?Math.hypot(du-sunX,dv-sunY)/95:Math.sqrt(Math.max(0,2*(1-(a*vx+b*vy+c*vz))))*solarDistance/95
        const haze=Math.exp(-Math.abs(h)*2.9),blue=Math.exp(-Math.abs(h)*1.18)
        const streak=Math.pow(Math.abs(Math.sin(Math.atan2(h,cam.ortho?(du-sunX)/107:dot3(r,a-vx,b-vy,c-vz)*2.83)*31)),20)
        const light=(1+.20*streak)*Math.exp(-d*1.21)*(cam.ortho?1:sat(2*(a*vx+b*vy+c*vz)+.2))
        R=5+55*blue+127*haze+152*light
        G=16+111*blue+57*haze+79*light
        L=39+139*blue+12*haze+3*light
        if(h<0){
          const dawn=cam.ortho?sat((dv+401)/240):sat(.98+b*1.4)
          const l=sat(-h)*dawn
          R+=97*l;G+=127*l;L+=133*l
        }
        if(low>0){
          const gold=Math.exp(-Math.abs(b)*5),haze=Math.exp(-Math.abs(b-.04)*10)
          const height=sat((b-.03)/.92),zenith=height*height*(3-2*height)
          const k=b<0?.19+.81*Math.exp(b*3):1
          const star=hash(integer(a*511),integer(b*511),integer(c*511))>.999?zenith:0
          R=(1-low)*R+low*(k*(38-25*zenith+79*gold+55*haze+90*star)+170*light)
          G=(1-low)*G+low*(k*(91-57*zenith+74*gold+33*haze+124*star)+80*light)
          L=(1-low)*L+low*(k*(148-67*zenith+48*gold+12*haze+203*star)+10*light)
        }
        if(h>.42&&hash(integer(du*(cam.ortho?1:500)),integer(dv*(cam.ortho?1:500)),0)>.9994){R+=152;G+=135;L+=123}
      }else {
        const m8=m<<3,qx=hx,qy=hy,qz=hz,dist=tx,axis=way
        const px=X+a*dist,py=Y+b*dist,pz=Z+c*dist
        const N=axis===1?-1:axis===-1?1:0,M=axis===2?-1:axis===-2?1:0,P=axis===3?-1:axis===-3?1:0
        const l0=sx-px,l1=sy-py,l2=sz-pz,sc=1/Math.sqrt(l0*l0+l1*l1+l2*l2+.0001)
        let direct=Math.max(0,(l0*N+l1*M+l2*P)*sc)
        const sunlit=rgba[m8+7],glow=rgba[m8+3]
        if(shadows&&direct>.001&&!sunlit){
          const hit=march(px+N*.003,py+M*.003,pz+P*.003,l0*sc,l1*sc,l2*sc,true)
          if(hit&&!rgba[(hit<<3)+7])direct*=.06
        }
        let ao=1
        if(ambient && glow<.5){
          const u=N?py-qy:px-qx, v=P?py-qy:pz-qz
          const xi=qx+N,yi=qy+M,zi=qz+P
          const q=+(N===0),e=1-q,k=+(P!==0)
          const mask=(material(xi-q,yi-e,zi)?(1-u)**3:0)+(material(xi+q,yi+e,zi)?u**3:0)
           +(material(xi,yi-k,zi-1+k)?(1-v)**3:0)+(material(xi,yi+k,zi+1-k)?v**3:0)
          ao=1-Math.min(.52,.29*mask)
        }
        const noise=(hash(qx,qy,qz)-.48)*rgba[m8+4]*.6
        const ambientTerm=(.69+.16*M+.075*P-.05*N+noise)*ao
        const strength=Math.max(glow*1.19,ambientTerm+.37*direct)
        R=rgba[m8]*strength+direct*16-5+glow*9
        G=rgba[m8+1]*strength+4.5*direct+glow*8
        L=rgba[m8+2]*(strength-.09*direct)+8*(1-direct)+glow*12
        if(sunlit){R=255;G=246+9*noise;L=174+38*rgba[m8+2]/255}
        if(!cam.ortho&&dist>110&&!sunlit){
          const fog=Math.min(.3,(dist-110)/1880)
          R+=(154-R)*fog;G+=(189-G)*fog;L+=(221-L)*fog
        }
      }
      pixels[o]=R;pixels[o+1]=G;pixels[o+2]=L;pixels[o+3]=255
    }
    return pixels
  }
  return paint
}
