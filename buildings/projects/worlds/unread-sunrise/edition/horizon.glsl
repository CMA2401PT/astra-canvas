// The offline viewer replaces the photographic backdrop with this environment.
// All colours in this pass are expressed in display sRGB.
float square(float x) { return x*x; }

// Same lattice and easing as the map's tide and terrain.
float seedAt(ivec2 cell, uint s) {
  uvec2 p = uvec2(cell);
  uint h = (p.x * 1597334677u) ^ (p.y * 3812015801u) ^ s;
  h = (h ^ (h >> 16u)) * 0x45d9f3bu;
  return float(h ^ (h >> 16u)) * (1.0 / 4294967296.0);
}
float fieldAt(vec2 p, uint s) {
  ivec2 cell = ivec2(floor(p));
  vec2 w = smoothstep(vec2(0.), vec2(1.), fract(p));
  return mix(mix(seedAt(cell,s), seedAt(cell+ivec2(1,0),s), w.x),
             mix(seedAt(cell+ivec2(0,1),s), seedAt(cell+ivec2(1),s), w.x), w.y);
}

vec3 stars(vec2 p, float cellSize, float brilliance, uint seed) {
  vec2 grid = p / cellSize;
  ivec2 cell = ivec2(floor(grid));
  float m = seedAt(cell,seed);
  if (m < .54) return vec3(0.);
  vec2 site = .16 + .68 * vec2(seedAt(cell,seed+1u),seedAt(cell,seed+2u));
  vec2 d = abs((fract(grid)-site)*cellSize);
  float r2 = dot(d,d);
  float rare = smoothstep(.966,1.,m);
  float point = exp(-r2/(.28 + rare*.72)) + .18*rare*exp(-r2*.075);
  if (rare > .07) point += rare*.47*exp(-3.9*min(d.x,d.y)-.25*max(d.x,d.y));
  vec3 tint = mix(vec3(.46,.75,1.),vec3(1.,.86,.52),seedAt(cell,seed+3u));
  return tint * point * brilliance * (.28+.62*m+.66*rare);
}

vec3 openWater(vec2 xy, float footprint, vec3 sun) {
  vec2 p = floor(xy)+.5;
  float x=p.x, z=p.y;
  float edge = max(abs(x)-640.,abs(z)-480.);
  float farSea = smoothstep(28.,750.,edge);
  float swell = fieldAt(vec2(x/54.+z*.005,z/15.),121u);
  float wave = fieldAt(vec2(x/13.,z/2.3+.15*sin(x/10.)),93u);
  float grain = seedAt(ivec2(floor(p)),10101u);
  float shore = max(0.,max(
    1.-abs(length(vec2(x+404.,(z+100.)*.72))-193.)/72.,
    1.-abs(length(vec2(x-401.,z+237.))-129.)/57.));
  float pattern = .4 + 1.2*fieldAt(p/vec2(117.,74.),71u)+.61*sin(z/41.+x/70.);
  float foam = 1.5*step(.83,wave);
  float s = pattern + 3.3*shore + 1.68*(swell-.5) + 1.3*wave + .14*grain + foam;
  s = clamp(floor(s+.5),0.,8.);
  vec3 sea = s < .5 ? vec3(10,16,47) : s < 1.5 ? vec3(16,34,71)
           : s < 2.5 ? vec3(22,55,98) : s < 3.5 ? vec3(23,78,123)
           : s < 4.5 ? vec3(16,105,143) : s < 5.5 ? vec3(16,136,152)
           : s < 6.5 ? vec3(33,174,171) : s < 7.5 ? vec3(33,195,196) : vec3(106,251,255);
  sea /= 255.;
  float alias = smoothstep(3.,18.,footprint);
  sea = mix(sea, vec3(.07,.19,.35) + (swell-.5)*vec3(.026,.11,.13), .81*alias);
  vec3 deep = vec3(.027,.072,.19) + vec3(.042,.128,.185)*fieldAt(p/vec2(250.,128.),353u);
  sea = mix(sea,deep,farSea*.72);
  // Continue the golden reflection through the front and far boundaries.
  float k = (z+480.)/960.;
  float axis = sun.x*(1550.-z)/(1550.-sun.z);
  float width = clamp(126.-68.*k,40.,145.);
  float a = abs(x-axis);
  float gold = (1.-a/(width*1.5))*4.8 + 7.*(wave-.5)+2.8*(swell-.5)+grain*.14-clamp(k,-.13,1.5)*2.3;
  if (a < width*2.25 && gold > .3) {
    float i = floor(gold+.91);
    vec3 spark = i < .5 ? vec3(22,55,98) : i < 1.5 ? vec3(84,54,94)
               : i < 2.5 ? vec3(168,72,95) : i < 3.5 ? vec3(246,109,74)
               : i < 4.5 ? vec3(255,132,46) : i < 5.5 ? vec3(255,185,81)
               : i < 6.5 ? vec3(255,244,145) : vec3(255,255,236);
    sea = mix(sea,spark/255.,1.-smoothstep(6.,440.,edge));
  }
  float glint = smoothstep(.86,.97,wave) * smoothstep(.57,.92,swell);
  sea += glint*vec3(.16,.32,.34)*(1.-alias)*smoothstep(3.,60.,edge);
  sea *= .985+.036*grain;
  return sea;
}

vec3 skyLayers(float a, float alt, float frontSide, float solar) {
  vec2 dome = vec2(a*880.,alt);
  float vapor = (fieldAt(dome/vec2(122.,85.),142u)-.5)*.67
              + (fieldAt(dome/vec2(51.,36.),319u)-.5)*.26
              + (fieldAt(dome/vec2(19.,16.),531u)-.5)*.14;
  float y = max(0.,alt + vapor*23.);
  float sunrise = min(1.,.14+.52*frontSide+.53*solar);
  vec3 horizon = mix(vec3(.25,.32,.53),vec3(1.,.57,.34),sunrise);
  vec3 sky = mix(horizon,mix(vec3(.19,.27,.50),vec3(.80,.34,.40),sunrise),smoothstep(0.,71.,y));
  sky = mix(sky,vec3(.23,.206,.416),smoothstep(40.,147.,y));
  sky = mix(sky,vec3(.073,.177,.351),smoothstep(117.,232.,y));
  sky = mix(sky,vec3(.029,.091,.215),smoothstep(202.,383.,y));
  sky = mix(sky,vec3(.023,.046,.134),smoothstep(327.,627.,y));
  // A softly mottled band of light sweeps up out of the orange twilight.
  float band = 405. + 139.*sin(a*1.35-.72) + 68.*vapor;
  float veil = exp(-square((y-band)/82.))*(.62+vapor);
  sky += vec3(.047,.074,.127)*veil + vec3(.043,.047,.065)*vapor;
  float haze = .54*fieldAt(dome/vec2(175.,10.),601u)+.46*fieldAt(dome/vec2(81.,4.),602u);
  float wisps = smoothstep(.60,.83,haze) * (1.-smoothstep(74.,241.,y));
  sky = mix(sky, mix(vec3(.53,.44,.68),vec3(1.,.66,.46),sunrise),wisps*.43);
  sky += (stars(dome,17.2,.91,27u) + stars(dome,8.2,.38,207u)) * smoothstep(84.,292.,y);
  // Distant islands sit behind the editable map, below its high ridgelines.
  if (alt>=0. && alt<68.) {
    float slope = 8. + 38.*fieldAt(vec2(dome.x/98.,4.),313u) + 16.*fieldAt(vec2(dome.x/23.,3.),19u)
                  + 4.*fieldAt(vec2(dome.x/6.,9.),100u);
    slope *= (.18+.82*smoothstep(120.,494.,abs(sin(a)*740.+94.)));
    float islands = (1.-smoothstep(slope-1.,slope+1.,alt)) * smoothstep(.6,6.,alt);
    sky = mix(sky, mix(vec3(.18,.205,.412),vec3(.54,.256,.415),sunrise),.59*islands);
  }
  return sky;
}

vec3 horizon(vec3 origin, vec3 dir, vec3 look, vec3 sun) {
  vec3 ray = normalize(dir);
  vec2 bearing = length(look.xz) > .0001 ? normalize(look.xz) : vec2(0.,-1.);
  float facing = dot(ray.xz,bearing);
  float reach = dot(abs(bearing),vec2(640.,480.)) + 148.;
  float range = max(260., reach-dot(origin.xz,bearing));
  float t = range / max(.045,facing);
  vec3 remote = origin + t*ray;
  float alt = remote.y;
  float distanceToPlane = -origin.y/min(-.00001,ray.y);
  vec2 waterAt = origin.xz + distanceToPlane*ray.xz;
  float footprint = max(length(dFdx(waterAt)),length(dFdy(waterAt)));
  float edge = max(abs(waterAt.x)-640.,abs(waterAt.y)-480.);
  float vertical = smoothstep(.67,.95,-look.y);
  float water = step(.0,origin.y)*step(.00001,-ray.y)*mix(1.-smoothstep(-1.6,1.6,alt),1.,vertical);
  vec3 sea = vec3(0.);
  if (water>0.) {
    sea = openWater(waterAt,footprint,sun);
    if (vertical>=1. || (water>=1. && (edge < .01 || alt < -148.))) return sea;
  }

  vec3 toSun = sun-origin;
  float toward = dot(toSun,ray);
  vec3 delta = ray*toward-toSun;
  float distanceFromSun = length(delta);
  float facingDisk = abs(ray.z);
  vec2 sunPlane = ray.xy*(toSun.z / (sign(ray.z + 1e-7)*max(facingDisk,.14))) - toSun.xy;
  float radial = mix(distanceFromSun, min(length(sunPlane),distanceFromSun*1.85),smoothstep(.14,.65,facingDisk));
  float diskGain = mix(.30,1.,smoothstep(.03,.48,facingDisk));
  float r = max(0.,radial/145.-1.);
  float lum = smoothstep(0.,135.,toward)*diskGain;
  float solar = lum*exp(-.59*r);
  float frontSide = smoothstep(-.48,.83,-bearing.y);
  float a = atan(remote.x,-remote.z);
  vec3 sky = skyLayers(a,alt,frontSide,solar);
  if (a < -2.5) {
    float joinWeight = 1.-smoothstep(-3.14,-2.5,a);
    sky = mix(sky,skyLayers(a+6.283185307,alt,frontSide,solar),joinWeight);
  }
  float rays = atan(delta.y,delta.x+.00001);
  float spokes = 1.+.047*sin(39.*rays)+.024*cos(97.*rays)+.032*sin(59.*rays+2.);
  float halo = lum*spokes*(exp(-3.28*r)+.103*exp(-1.18*r));
  sky = mix(sky,vec3(1.,.479,.185),solar*.477);
  sky += vec3(.845,.421,.127)*halo;
  if (water>0.) {
    float crest = dot(waterAt,bearing) - reach + 148.;
    float distanceFade = (1.-vertical)*smoothstep(0.,146.,crest);
    float reflection = exp(-square(distanceFromSun/204.))*lum;
    vec3 mist = mix(skyLayers(a,0.,frontSide,solar),vec3(1.,.718,.35),reflection);
    float ripple = fieldAt(waterAt/vec2(79.,4.5),939u);
    float fade = distanceFade;
    sea = mix(sea,mist,fade*(.72+.26*ripple));
    sea += vec3(.46,.196,.049)*reflection*fade;
    sky = mix(sky,sea,water);
  }
  float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  return clamp(sky + grain*.009,0.,1.);
}
