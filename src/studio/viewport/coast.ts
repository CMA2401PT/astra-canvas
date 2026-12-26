import * as T from "three"

/** The distant sky and open water are visual background only. */
export function coast(scene: T.Scene) {
  const fog = new T.Fog(0xc6dfef, 230, 745)
  scene.fog = fog
  scene.onBeforeRender = (_renderer, _scene, camera) => {
    const map = camera instanceof T.OrthographicCamera
    const scale = Math.max(1, (camera.userData.focusDistance ?? 0) / 300)
    fog.near = map ? 1e6 : 230 * scale
    fog.far = map ? 2e6 : 745 * scale
  }
  const material = new T.ShaderMaterial({
    depthWrite: false,
    vertexShader: `
      varying vec3 dir;
      void main(){
        vec2 ndc=position.xy;
        vec2 film=ndc+projectionMatrix[2].xy;
        vec3 ray=vec3(film.x/projectionMatrix[0][0],film.y/projectionMatrix[1][1],-1.);
        if(isOrthographic)ray=vec3(0.,0.,-1.);
        dir=ray*mat3(viewMatrix);
        gl_Position=vec4(ndc,1.,1.);
      }`,
    fragmentShader: `
      varying vec3 dir;
      float hash(vec2 p) {
        vec3 v=fract(p.xyx*.1031);
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec2 p) {
        vec2 q=floor(p),f=smoothstep(vec2(0.),vec2(1.),fract(p));
        return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),
                   mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);
      }
      void main(){
        vec3 d=normalize(dir);
        vec3 horizon=vec3(.565,.738,.864);
        vec3 col=mix(horizon,vec3(.074,.33,.71),sqrt(clamp(d.y*1.95,0.,1.)));
        if(d.y>0.006){
          vec2 p=floor(d.xz/d.y*25.)/25.;
          float t=noise(p*.44)*.68+noise(p*1.7)*.23+noise(p*4.)*.09;
          col=mix(col,vec3(1.,.988,.95),smoothstep(.55,.73,t)*smoothstep(.02,.18,d.y)*.72);
        } else if(d.y<0.){
          float v=clamp(-d.y,0.,1.);
          vec3 sea=mix(vec3(.043,.235,.44),vec3(.026,.151,.354),smoothstep(.06,.7,v));
          col=mix(horizon,sea,smoothstep(.0,.155,v));
        }
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  const backdrop = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  backdrop.frustumCulled = false
  backdrop.renderOrder = -100
  scene.add(backdrop)
  return () => {
    material.dispose()
    backdrop.geometry.dispose()
  }
}
