"use strict"
// 以离线方块表为唯一几何来源。分块跳过空域，再在相交块里逐格求最近表面。
const vectorVertex = `#version 300 es
void main(){
  vec2 pos=gl_VertexID==0 ? vec2(-1.,-1.) : gl_VertexID==1 ? vec2(3.,-1.) : vec2(-1.,3.);
  gl_Position=vec4(pos,0.,1.);
}`
const dawnFragment = `#version 300 es
precision highp float;
precision highp int;
precision highp usampler2D;
precision highp sampler2D;
uniform usampler2D directory,blocks;
uniform sampler2D pigments;
uniform vec3 eye,forward,rightDir,upDir,sun,worldSize;
uniform ivec2 stride;
uniform ivec3 lamp;
uniform float focus,ortho,light;
uniform vec2 size, jitter, tile;
uniform vec3 origin;
uniform highp sampler3D lanterns;
uniform float weight;
uniform int detail;
out vec4 frag;

float sat(float x){return clamp(x,0.,1.);}
float grain(vec3 p){
  p=fract(p*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
int lookup(ivec3 c){
  int i=(c.y*stride.y+c.z)*stride.x+c.x;
  return int(texelFetch(directory,ivec2(i&1023,i>>10),0).r);
}
int substance(ivec3 c,int b){
  int i=(b<<9)+((c.y&7)<<6)+((c.z&7)<<3)+(c.x&7);
  return int(texelFetch(blocks,ivec2(i&8191,i>>13),0).r);
}
int block(ivec3 c){
  if(any(lessThan(c,ivec3(0))) || any(greaterThanEqual(c,ivec3(worldSize))))return 0;
  return substance(c,lookup(c>>3));
}
vec4 info(int m){return texelFetch(pigments,ivec2(m,1),0);}
vec4 hue(int m){return texelFetch(pigments,ivec2(m,0),0);}
vec3 whichFace(vec3 times,vec3 signRay,float t){
  return times.x==t ? vec3(-signRay.x,0.,0.) : times.y==t ? vec3(0.,-signRay.y,0.) : vec3(0.,0.,-signRay.z);
}
struct Surface { int m; float t; ivec3 c; vec3 n; };
void fragmentBox(vec3 lo,vec3 hi,vec3 o,vec3 inv,vec3 sig,inout float cut,inout vec3 normal){
  vec3 a=(lo-o)*inv,b=(hi-o)*inv,t=min(a,b),s=max(a,b);
  float edge=max(0.,max(t.x,max(t.y,t.z)));
  if(edge<cut && edge<min(s.x,min(s.y,s.z))){
    cut=edge;normal=whichFace(t,sig,edge);
  }
}

Surface trace(vec3 o,vec3 dir,bool shade){
  dir=vec3(abs(dir.x)<1.e-7?1.e-7:dir.x,abs(dir.y)<1.e-7?1.e-7:dir.y,abs(dir.z)<1.e-7?1.e-7:dir.z);
  vec3 inv=1./dir;
  vec3 a=-o*inv,b=(worldSize-o)*inv;
  vec3 nearCut=min(a,b),farCut=max(a,b);
  float t=max(0.,max(nearCut.x,max(nearCut.y,nearCut.z)));
  float endAt=min(farCut.x,min(farCut.y,farCut.z));
  vec3 sig=sign(dir),side=step(vec3(0.),dir);
  vec3 normal=whichFace(nearCut,sig,t);
  for(int k=0;k<2630;k++){
    if(t>=endAt-.0002)break;
    vec3 hit=o+dir*(t+.00045);
    ivec3 c=clamp(ivec3(floor(hit)),ivec3(0),ivec3(worldSize)-1);
    int brick=lookup(c>>3);
    vec3 edge=brick==0 ? vec3((c>>3)<<3)+8.*side : vec3(c)+side;
    vec3 ts=(edge-o)*inv;
    float next=min(ts.x,min(ts.y,ts.z));
    if(brick!=0){
      int m=substance(c,brick);
      if(m!=0){
        vec4 f=info(m);
        if(f.z>(shade?.82:.19)){
          if(f.y<.5 || f.y>2.5){
            return Surface(m,t,c,normal);
          }else if(f.y<1.5){
            if(hit.y<float(c.y)+.5)return Surface(m,t,c,normal);
            float cut=(float(c.y)+.5-o.y)*inv.y;
            if(dir.y<0. && cut>t && cut<next)return Surface(m,cut,c,vec3(0.,1.,0.));
          }else{
            vec3 base=o-vec3(c);
            float cut=1.e6;vec3 norm=vec3(0.);
            fragmentBox(vec3(.375,0.,.375),vec3(.625,1.,.625),base,inv,sig,cut,norm);
            for(int h=0;h<=1;h++){
              float y=h==0?.375:.75;
              for(int j=-1;j<=1;j+=2){
                float u=j==1?.5:0.;
                if(block(c+ivec3(j,0,0))>0)
                  fragmentBox(vec3(u,y,.4375),vec3(u+.5,y+.1875,.5625),base,inv,sig,cut,norm);
                if(block(c+ivec3(0,0,j))>0)
                  fragmentBox(vec3(.4375,y,u),vec3(.5625,y+.1875,u+.5),base,inv,sig,cut,norm);
              }
            }
            if(cut<1.e5)return Surface(m,cut,c,norm);
          }
        }
      }
    }
    normal=whichFace(ts,sig,next);
    t=max(t+.00045,next);
  }
  return Surface(0,0.,ivec3(-1),vec3(0.));
}
float nearby(ivec3 c,float k){
  return block(c)>0?k*k*k:0.;
}
float contact(Surface s,vec3 p){
  vec3 f=clamp(p-vec3(s.c),0.,1.);
  ivec3 c=s.c+ivec3(s.n);
  bool x=s.n.x!=0.,z=s.n.z!=0.;
  ivec3 u=x?ivec3(0,1,0):ivec3(1,0,0), v=z?ivec3(0,1,0):ivec3(0,0,1);
  float A=x?f.y:f.x,B=z?f.y:f.z;
  return 1.-min(.51,.29*(nearby(c-u,1.-A)+nearby(c+u,A)+nearby(c-v,1.-B)+nearby(c+v,B)));
}
float noise2(vec2 a){
  vec2 i=floor(a), f=fract(a);
  f=f*f*(3.-2.*f);
  return mix(mix(grain(vec3(i,1.)),grain(vec3(i+vec2(1.,0.),1.)),f.x),
             mix(grain(vec3(i+vec2(0.,1.),1.)),grain(vec3(i+1.,1.)),f.x),f.y);
}
float silk(vec2 p){
  return noise2(p)*.55+noise2(p*2.24)*.26+noise2(p*5.6)*.13+noise2(p*13.1)*.06;
}
float starfield(vec2 p,float cut){
  vec2 k=floor(p),v=fract(p)-.5;
  float t=grain(vec3(k,97.));
  v+=(vec2(grain(vec3(k,52.)),grain(vec3(k,71.)))-.5)*.45;
  float n=exp(-dot(v,v)*185.);
  float s=exp(-abs(v.x)*95.-abs(v.y)*12.)+exp(-abs(v.y)*95.-abs(v.x)*12.);
  return (n*.96+s*.64*smoothstep(.992,1.,t))*smoothstep(cut,1.,t);
}
// 天空随视线转动。正交总图中的曙光以日心投影为基准，透视镜头沿太阳的真实方向转动。
vec3 skyColor(vec3 ro,vec3 rd) {
  vec3 sd=normalize(sun-eye);
  vec2 d=vec2(dot(rd-sd,rightDir),dot(rd-sd,upDir));
  float a=length(sun-eye);
  float above=smoothstep(356.,791.,eye.y+origin.y);
  float facing=smoothstep(.28,.98,dot(rd,sd));
  float radius=length(d)*a/26.;
  float h=(rd.y-sd.y)*2.6;
  vec2 p=vec2(atan(rd.x,-rd.z),asin(clamp(rd.y,-1.,1.)))*368.;
  float depth=0.;
  if(ortho>.5){
    vec3 q=ro-sun;
    d=vec2(dot(q,rightDir),dot(q,upDir));
    h=d.y/142.+.15*pow(abs(d.x*.001),2.);
    p=d;
    radius=length(d)/26.;
    above=1.;
    facing=1.;
    depth=smoothstep(310.,602.,-h*142.);
  }
  // 天边的高空纤云只有低频的色差，前景云朵的形状和背光全部来自地图。
  float sunlit=exp(-radius*.231)*facing;
  float v=silk(p*vec2(.0036,.007));
  vec2 wind=vec2(p.x,p.y+32.*sin(1.3+p.x*.006)+97.*(v-.5));
  float moisture=silk(wind*vec2(.015,.054));
  float spray=silk(wind*vec2(.009,.024)+5.*moisture);
  float cirrus=smoothstep(.49,.83,moisture*.73+spray*.27+.17*(v-.5));
  float air=h+.47*(v-.47)+cirrus*.26;
  float night=smoothstep(-.65,1.12,air-.91*sunlit-.34*d.x*.001);
  vec3 indigo=mix(vec3(.024,.112,.26),vec3(.014,.038,.11),night);
  vec3 blue=mix(vec3(.071,.305,.52),vec3(.135,.496,.693),v);
  vec3 col=mix(blue,indigo,night);
  float down=ortho>.5?-h*142.:-h*165.;
  vec3 lower=mix(vec3(.075,.373,.571),vec3(.267,.547,.706),v);
  float cloudLight=smoothstep(174.,684.,down+98.*(v-.4));
  lower=mix(lower,vec3(.906,.815,.752),cloudLight*.91);
  lower=mix(lower,vec3(.134,.31,.515),smoothstep(555.,880.,down+53.*(v-.5)));
  lower=mix(lower,vec3(.026,.089,.206),smoothstep(854.,1011.,down));
  col=mix(col,lower,smoothstep(-24.,280.,down));
  vec3 morning=vec3(1.,.703,.486)+vec3(.108,.13,.073)*v;
  float amber=exp(-pow(abs(h+.14+.22*(v-.5))+.00001,1.45)*2.);
  col=mix(col,morning,facing*amber*(.21+.73*exp(-radius*.081)));
  col=mix(col,mix(vec3(1.,.83,.76),vec3(.43,.62,.77),night),cirrus*.34*smoothstep(-900.,-223.,-down));
  float theta=atan(d.y,d.x);
  float fan=pow(abs(sin(theta*17.+.76*sin(theta*49.))),36.)*.51+
    pow(abs(sin(theta*42.+1.3*sin(theta*81.))),11.)*.31+.12*pow(abs(sin(theta*4.)),6.);
  float aureole=.735*exp(-radius*.44)+.18*exp(-radius*.103)+1.08*fan*exp(-radius*.54);
  col+=vec3(1.,.6,.239)*aureole*facing;
  float belt=exp(-abs(p.y+.37*p.x-98.+47.*(spray-.5))*.016);
  float s=starfield(p*.078,.765)+.49*starfield(p*.185,.827);
  col+=night*(1.-sunlit)*(s*vec3(.85,.93,1.)+belt*pow(v,3.)*vec3(.245,.415,.68));
  if(above<1.){
    float zen=smoothstep(.015,.93,rd.y);
    float rim=exp(-abs(rd.y-.005)*5.3);
    vec3 low=mix(vec3(.08,.389,.612),vec3(.022,.11,.265),zen);
    low=mix(low,vec3(1.,.806,.684),rim);
    low=mix(low,vec3(.951,.84,.77),cirrus*.35+.096*v);
    low+=vec3(.91,.59,.3)*aureole*facing;
    low+=zen*s*.55;
    low=mix(low,vec3(.058,.19,.346),smoothstep(-.025,.22,-rd.y));
    col=mix(low,col,above);
  }
  return col;
}
vec3 glimmer(Surface s,vec3 hit) {
  vec4 dye=hue(s.m);
  vec4 cfg=info(s.m);
  float factor=.74+.22*s.n.y-.073*s.n.x+.09*s.n.z+.062*grain(hit*.8);
  return dye.rgb*max(factor,1.18*dye.a)+vec3(.044,.051,.074);
}
vec3 water(vec3 hit,vec3 rd,vec3 paint){
  vec2 uv=hit.xz;
  float t=noise2(uv*vec2(.08,.68))+noise2(uv*vec2(.143,.247))*.67;
  float j=noise2(uv*vec2(.153,.438)+13.);
  vec3 n=normalize(vec3(.024*(j-.5),1.,.066*(t-.82)));
  vec3 rev=reflect(rd,n);
  vec3 color=mix(paint*vec3(.72,.88,.94),vec3(.044,.266,.435),.12);
  if(detail>0&&rd.y<0.){
    Surface r=trace(hit+vec3(0.,.09,0.),rev,false);
    vec3 image=vec3(.332,.61,.75);
    if(r.m!=0&&info(r.m).w!=3.) {
      image=glimmer(r,hit+rev*r.t);
      image=mix(image,vec3(.26,.52,.65),smoothstep(160.,770.,r.t)*.4);
    }
    color=mix(color,image,(.135+.42*pow(1.-abs(rd.y),3.))*(.74+t*.26));
  }
  float shine=pow(sat(t-.49),5.)*.46;
  float lightPath=exp(-abs(hit.x-sun.x)*.007);
  color+=vec3(.72,.98,1.)*shine*max(.13,j);
  color+=vec3(1.,.65,.21)*lightPath*shine;
  return color;
}
vec3 radiance(vec3 ro,vec3 rd) {
  Surface s=trace(ro,rd,false);
  if(s.m==0)return skyColor(ro,rd);
  float glass=0.;
  vec3 tint=vec3(0.);
  if(info(s.m).z<.815){
    float ripple=pow(1.-abs(dot(s.n,rd)),3.);
    glass=.17+.28*ripple;
    tint=hue(s.m).rgb;
    s=trace(ro,rd,true);
    if(s.m==0)return mix(skyColor(ro,rd),tint,glass);
  }
  vec3 hit=ro+rd*s.t;
  vec3 loc=hit+origin;
  vec4 paint=hue(s.m), f=info(s.m);
  vec3 color;
  vec3 source=normalize(sun-hit);
  float dist=length(sun-hit);
  if(f.w==1.)return vec3(2.06,1.716,1.285);
  if(f.w==2.){
    float shine=sat(dot(s.n,source));
    float scatter=max(0.,(paint.r-.52))*2.;
    float volume=smoothstep(.31,.92,paint.r)*.13;
    color=paint.rgb*(.824+.049*s.n.y+.028*shine+.028*grain(vec3(s.c))+volume);
    color+=vec3(.268,.093,.021)*scatter*exp(-dist*.0046);
  }else if(f.w==3.){
    color=water(hit,rd,paint.rgb);
  }else{
    float sky=smoothstep(340.,800.,loc.y);
    vec3 key=normalize(mix(normalize(vec3(.75,.84,.24)),source,sky*.92));
    float direct=sat(dot(s.n,key));
    float ao=detail>0&&paint.a<.69?contact(s,hit):1.;
    float vis=1.;
    if(detail>0 && direct>.002 && paint.a<.65) {
      vec3 ray=normalize(key+.049*(rightDir*jitter.x+upDir*jitter.y));
      Surface cover=trace(hit+s.n*.013,ray,true);
      if(cover.m!=0&&info(cover.m).w!=1.)vis=.06+.23*smoothstep(25.,360.,cover.t);
    }
    vec3 lampUV=(hit+s.n*1.3).xzy/(vec3(textureSize(lanterns,0))*4.);
    float warmth=texture(lanterns,lampUV).r;
    float noise=(grain(vec3(s.c))-.5)*f.x*.39;
    float bounced=.569+.117*s.n.y+.046*s.n.z-.062*s.n.x+noise;
    // 在几格之内才读得到木纹、灰缝和锤打的铜。按投影尺寸收掉细纹，远处不出摩尔纹。
    float footprint=2.*focus*(ortho>.5?1.:s.t)/size.y;
    float sharp=1.-smoothstep(.041,.313,footprint);
    if(sharp>0. && detail>0){
      vec3 q=hit*vec3(1.,1.,-1.);
      vec2 uv=abs(s.n.x)>.5?q.zy:abs(s.n.y)>.5?q.xz:q.xy;
      vec2 edges=abs(fract(uv)-.5);
      float seam=smoothstep(.452,.50,max(edges.x,edges.y));
      float grit=noise2(floor(uv*16.)*.71)-.5;
      float line=sin(uv.y*2.9+noise2(uv*vec2(2.,7.))*1.3);
      float burnish=(.25+.76*noise2(floor(uv*8.)))*(.5+line*.5);
      float texture=grit*.5+(.5-burnish)*.21;
      if(f.y>2.5 && f.y<3.5){
        float grainy=noise2(uv*vec2(3.,44.)+.31*line);
        texture+=.65*(grainy-.5);
        seam+=.4*smoothstep(.434,.494,abs(fract(uv.y*3.)-.5));
      }
      if(f.y>3.5 && f.y<4.5){
        vec2 brick=vec2(uv.x+floor(uv.y*2.)*.5,uv.y*2.);
        vec2 joint=abs(fract(brick)-.5);
        seam+=.65*smoothstep(.439,.498,max(joint.x,joint.y));
      }
      bounced+=sharp*(f.x*texture-.072*seam)*min(1.,f.x*7.);
    }
    vec3 ambient=vec3(.779,.916,1.138)*bounced*ao;
    vec3 lit=vec3(.658,.458,.27)*direct*vis;
    float edge=sat(1.-abs(dot(rd,s.n)));
    float polished=f.w==5.?.16:.025;
    color=paint.rgb*(ambient+lit)+vec3(.015,.024,.044)*ao;
    color+=vec3(.15,.074,.027)*direct*vis*(edge+.19);
    color+=vis*polished*pow(max(0.,dot(reflect(rd,s.n),key)),9.)*vec3(1.,.86,.67);
    color+=vec3(.342,.155,.049)*warmth*(.25+.63*paint.r);
    color=mix(color,paint.rgb*(1.+paint.a*.24),paint.a);
    if(f.w==4.) {
      float snow=sat((paint.g-.5)*2.);
      color=mix(color,paint.rgb*vec3(.91,.987,1.08),.33);
      color+=vec3(.18,.14,.11)*snow;
    }
  }
  color=mix(color,tint,glass);
  float fog=ortho>.5?smoothstep(17.,508.,-loc.z):1.-exp(-max(0.,s.t-62.)/1240.);
  vec3 haze=mix(vec3(.541,.721,.849),vec3(.96,.767,.668),.63*exp(-dist/371.));
  color=mix(color,haze,fog*(f.w==4.?.56:f.w==2.?.225:.355));
  if(light>0.){
    float w=length(vec3(lamp)-vec3(s.c));
    color+=vec3(.1,.44,.54)*light*exp(-w*1.05);
    if(w<.2)color=vec3(.72,1.33,1.45);
  }
  return color;
}
void main(){
  ivec2 cell=ivec2(gl_FragCoord.xy)+ivec2(tile);
  vec2 st=(vec2(cell*2+1-ivec2(size))+2.*jitter)*(focus/size.y);
  vec3 spread=st.x*rightDir+st.y*upDir;
  vec3 ro=eye+ortho*spread,rd=normalize(forward+(1.-ortho)*spread);
  vec3 color=radiance(ro,rd);
  frag=vec4(color*weight,weight);
}`

// 先合并同一个像素里的多条光线，再缩小高光，给日面和窗灯留下柔和的光晕。
const finishFragment=`#version 300 es
precision highp float;
uniform highp sampler2D film;
uniform vec2 size, tile, paper;
out vec4 frag;
vec3 blur(vec2 p,float lod){
  vec2 k=exp2(lod)/size;
  vec3 v=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
    v+=max(textureLod(film,p+k*vec2(i,j),lod).rgb-.917,0.);
  }
  return v/9.;
}
void main(){
  vec2 p=gl_FragCoord.xy/size;
  vec3 c=texelFetch(film,ivec2(gl_FragCoord.xy),0).rgb;
  vec3 l=blur(p,1.)*.14+blur(p,2.5)*.235+blur(p,4.)*.32+blur(p,5.5)*.48;
  c+=l*vec3(1.,.75,.545);
  vec2 q=(vec2(ivec2(gl_FragCoord.xy)+ivec2(tile))+.5)/paper-.5;
  c*=1.016-.118*dot(q,q);
  float y=dot(c,vec3(.2126,.7152,.0722));
  c=mix(vec3(y),c,1.055);
  c=c*1.033-.011;
  c=min(c,.765)+.235*(1.-exp(-max(c-.765,0.)/.235));
  c+=vec3(.011,.012,.021)*pow(max(1.-y,0.),3.);
  frag=vec4(c,1.);
}`

function glowVolume(g){
  const {metadata:{size,materials},offsets,runs}=g
  const [w,,d]=size, [nx,ny,nz]=size.map(v=>Math.ceil(v/4))
  const data=new Uint8Array(nx*ny*nz)
  const lights=materials.map(({glow=0,key,color})=>
    glow>.48&&!/^(first-sea|voyage-light|first-cloud)::/.test(key)&&color.slice(1,3)>="bb"?glow:0)
  // 在四格一边的粗格上累积灯火，采样时做三线性插值，暖光便能绕过细窗棂。
  const kernel=[]
  for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++){
    const d=x*x+y*y+z*z
    if(d<11)kernel.push([x+nx*(z+nz*y),Math.exp(-d*.38)*114])
  }
  for(let z=0;z<d;z++)for(let x=0;x<w;x++){
    const k=z*w+x
    for(let j=offsets[k]*4;j<offsets[k+1]*4;j+=4){
      const m=lights[runs[j+2]]
      if(!m)continue
      for(let h=runs[j]>>2;h<=((runs[j+1]-1)>>2);h++){
        const p=(x>>2)+nx*((z>>2)+h*nz)
        for(const [i,a] of kernel){
          const b=data[p+i]
          data[p+i]=Math.min(255,b+(a*m)*(1-b/255))
        }
      }
    }
  }
  return {data,nx,ny,nz}
}
function makeScreen(canvas,g){
  const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,preserveDrawingBuffer:true,depth:false,stencil:false})
  if(!gl||gl.getParameter(gl.MAX_TEXTURE_SIZE)<8192||!gl.getExtension("EXT_color_buffer_float"))throw Error("当前设备不支持浮点画布")
  function program(source){
    const prg=gl.createProgram()
    for(const [type,src] of [[gl.VERTEX_SHADER,vectorVertex],[gl.FRAGMENT_SHADER,source]]){
      const s=gl.createShader(type)
      gl.shaderSource(s,src);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(prg,s)
    }
    gl.linkProgram(prg)
    if(!gl.getProgramParameter(prg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prg))
    return prg
  }
  const prog=program(dawnFragment),finish=program(finishFragment)
  gl.useProgram(prog)
  const loc=name=>gl.getUniformLocation(prog,name)
  const U={}
  for(const name of ["size","tile","forward","upDir","rightDir","eye","sun","worldSize","stride","focus","ortho","lamp","light","detail","origin","jitter","weight"])U[name]=loc(name)
  const {origin,targets,materials,size}=g.metadata
  const rel=p=>p.map((n,i)=>n-origin[i])
  const bricks=Voyage.expand(g)
  gl.uniform3fv(U.sun,rel(targets.sun))
  gl.uniform3fv(U.origin,origin)
  gl.uniform2i(U.stride,bricks.nx,bricks.nz)
  gl.uniform3fv(U.worldSize,size)
  function bitmap(slot,name,w,h,inner,format,type,source){
    gl.activeTexture(gl.TEXTURE0+slot)
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
    for(const prop of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,prop,gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D,0,inner,w,h,0,format,type,source)
    gl.uniform1i(loc(name),slot)
  }
  const directory=new Uint32Array(Math.ceil(bricks.index.length/1024)*1024)
  directory.set(bricks.index)
  bitmap(0,"directory",1024,directory.length/1024,gl.R32UI,gl.RED_INTEGER,gl.UNSIGNED_INT,directory)
  bitmap(1,"blocks",8192,bricks.data.length/8192,gl.R16UI,gl.RED_INTEGER,gl.UNSIGNED_SHORT,bricks.data)
  const N=materials.length+1,table=new Float32Array(N*8)
  for(const [i,{key,color,shape,texture=0,opacity=1,glow=0,pattern}] of materials.entries()){
    const rgb=[1,3,5].map(n=>parseInt(color.slice(n,n+2),16)/255)
    const kind=/^voyage-light::(white|edge)$/.test(key)?1:key.startsWith("first-cloud::")?2:
      key.startsWith("first-sea::t")?3:key.startsWith("first-ridge::")?4:pattern==="metal"?5:0
    table.set([...rgb,glow],(i+1)*4)
    table.set([texture,shape==="slab"?1:shape==="fence"?2:pattern==="plank"?3:pattern==="brick"?4:0,opacity,kind],(N+i+1)*4)
  }
  bitmap(2,"pigments",N,2,gl.RGBA32F,gl.RGBA,gl.FLOAT,table)
  const volume=glowVolume(g)
  gl.activeTexture(gl.TEXTURE3)
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture())
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,volume.nx,volume.nz,volume.ny,0,gl.RED,gl.UNSIGNED_BYTE,volume.data)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.uniform1i(loc("lanterns"),3)
  if(gl.getError()!==gl.NO_ERROR)throw Error("地图显存分配失败")
  const film=gl.createTexture(), frame=gl.createFramebuffer()
  gl.activeTexture(gl.TEXTURE4)
  gl.bindTexture(gl.TEXTURE_2D,film)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.useProgram(finish)
  gl.uniform1i(gl.getUniformLocation(finish,"film"),4)
  const dims=gl.getUniformLocation(finish,"size")
  const trim=gl.getUniformLocation(finish,"tile"),paper=gl.getUniformLocation(finish,"paper")
  const draw=(cam,active,level,fast,shot)=>{
    const distant=!!cam.ortho || cam.eye[1]>80
    const limit=fast?(distant?263000:388000):1570000
    const ratio=Math.min(devicePixelRatio||1,Math.sqrt(limit/(innerWidth*innerHeight)))
    const w=shot?.w??Math.round(innerWidth*ratio),h=shot?.h??Math.round(innerHeight*ratio)
    gl.useProgram(prog)
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame)
    if(canvas.width!==w || canvas.height!==h){
      canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,film,0)
    }
    const {f,u,r,scale}=Voyage.frame(cam)
    // 大幅照片只缩小显存里的画布，光线与暗角都依据完整底片的位置计算。
    const span=shot?.paper??[w,h],origin=shot?.tile??[0,0]
    gl.uniform2fv(U.size,span)
    gl.uniform2fv(U.tile,origin)
    gl.uniform3fv(U.eye,rel(cam.eye))
    gl.uniform3fv(U.forward,f)
    gl.uniform3fv(U.rightDir,r)
    gl.uniform3fv(U.upDir,u)
    gl.uniform1f(U.focus,scale)
    gl.uniform1f(U.ortho,+!!cam.ortho)
    gl.uniform1i(U.detail,fast?0:1)
    gl.uniform3iv(U.lamp,active?rel(active):[-1,-1,-1])
    gl.uniform1f(U.light,level)
    gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
    const n=shot?.samples??(fast?1:3)
    gl.uniform1f(U.weight,1/n)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE,gl.ONE)
    for(let i=0;i<n;i++){
      gl.uniform2f(U.jitter,(i+.5)/n-.5,n===1?0:((i*.618033989+.25)%1)-.5)
      gl.drawArrays(gl.TRIANGLES,0,3)
    }
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER,null)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.useProgram(finish)
    gl.uniform2f(dims,w,h)
    gl.uniform2fv(trim,origin)
    gl.uniform2fv(paper,span)
    gl.drawArrays(gl.TRIANGLES,0,3)
  }
  return draw
}

function fallbackScreen(canvas,g){
  const cache=Voyage.expand(g)
  const light=g.metadata.materials.findIndex(m=>m.key==="voyage-neon::after")+1
  const paint=Voyage.painter(g,cache)
  const gl=canvas.getContext("2d")
  return (cam,p,glow,fast)=>{
    const factor=Math.min(1,Math.sqrt((fast?49500:690000)/(innerWidth*innerHeight)))
    const w=Math.round(innerWidth*factor),h=Math.round(innerHeight*factor)
    let at=-1,old
    if(p && glow>0){
      const [x,y,z]=p.map((v,i)=>v-g.metadata.origin[i])
      const b=cache.index[(y>>3)*cache.nx*cache.nz+(z>>3)*cache.nx+(x>>3)]
      at=(b<<9)+((y&7)<<6)+((z&7)<<3)+(x&7)
      old=cache.data[at];cache.data[at]=light
    }
    const px=paint(cam,w,h,{shadows:!fast,ambient:!fast})
    if(at>=0)cache.data[at]=old
    canvas.width=w;canvas.height=h
    gl.putImageData(new ImageData(px,w,h),0,0)
  }
}
