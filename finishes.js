import * as T from "three";

// Sun azimuth, elevation, direct light, sky fill and tungsten spill per saved view.
const lightStudies = [
  [36, 33, 3.35, 1.68, 1.05],
  [51, 38, 3.15, 1.72, 0.86],
  [66, 25, 4.45, 2.22, 1.3],
  [70, 23, 4.25, 2.15, 1.55],
  [52, 29, 4.3, 2.16, 1.35],
  [56, 23, 3.91, 2.06, 1.1],
  [32, 24, 4.4, 2.05, 1.28],
  [66, 25, 4.1, 2.05, 1.3],
  [72, 28, 4.05, 2.24, 1.4],
  [113, 29, 4.15, 2.12, 1.5],
  [-138, 27, 4.24, 2.37, 1.35],
  [78, 34, 3.68, 2.39, 1.16],
  [48, 32, 3.62, 1.99, 1.04],
  [55, 54, 2.43, 2.05, 0.8],
  [55, 54, 2.6, 2.02, 0.85],
  [61, 39, 2.82, 2.22, 1.03],
  [45, 41, 3.26, 1.75, 0.84],
  [59, 32, 3.4, 1.79, 0.94],
  [48, 45, 2.9, 2.02, 0.87],
  [48, 45, 2.94, 2.04, 0.89],
];
export function illuminate(id, sun, sky, ev, heat, strength) {
  const [az, el, key, fill, lamp] = lightStudies[id - 1];
  sun.position.setFromSphericalCoords(
    26,
    ((90 - el) * Math.PI) / 180,
    (az * Math.PI) / 180,
  );
  sun.intensity = (0.22 + strength * key) * 2 ** ev;
  sun.color.setRGB(1 + 0.12 * heat, 0.823 - 0.08 * heat, 0.59 - 0.28 * heat);
  sky.color.setRGB(1, 0.93 - 0.06 * heat, 0.85 - 0.24 * heat);
  sky.groundColor.setRGB(0.61, 0.44, 0.32);
  sky.intensity = T.MathUtils.lerp(3.3, fill, strength) * 2 ** ev;
  return lamp * strength * 2 ** ev;
}

const noise = `
float hash2(vec2 p){
 vec3 f=fract(vec3(p.xyx)*.1031);
 f+=dot(f,f.yzx+33.33);
 return fract((f.x+f.y)*f.z);
}
float field2(vec2 p){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);
}
`;
const surface = `
vec3 p=worldPoint;
vec3 n=abs(normalize(cross(dFdx(p),dFdy(p))));
vec2 st=n.y>.68?p.xz:vec2(n.x>.68?p.z:p.x,p.y);
float speckle=hash2(floor(st*460.));
float wash=field2(st*3.8)*.6+field2(st*28.)*.4;
vec3 base=diffuseColor.rgb;
vec3 glow=vec3(0.);
if(finish==1 || finish==2){
 vec2 board=st;
 if(n.y>.68)board=board.yx;
 float index=floor(board.x*6.5);
 float curl=field2(board*vec2(3.,1.2))*.027;
 float ribbon=field2(vec2((board.x+curl)*115.,board.y*2.5));
 float grain=field2(vec2((board.x+curl)*420.,board.y*8.));
 float gap=smoothstep(0.,.025+fwidth(board.x),fract(board.x*6.5));
 base=finish==2?vec3(.215,.084,.034):base*vec3(1.28,1.04,.92);
 base*= (.62+.42*ribbon+.26*grain+.21*hash2(vec2(index,1.)))*(.69+.31*gap);
}else if(finish==3){
 vec2 tile=vec2(p.x*6.35, p.z*4.7);
 float row=floor(tile.y);
 float lip=fract(tile.y);
 float crease=smoothstep(.0,.09+fwidth(tile.y),lip);
 float ridge=cos(tile.x*6.28318);
 base=vec3(.49,.12,.048)*(.71+.42*hash2(floor(tile)))*(.76+.24*crease)*(.87+.13*ridge);
 base*=.84+.22*wash+.085*speckle;
}else if(finish==4||finish==5){
 vec2 tile=st*(finish==4?2.5:1.65);
 vec2 seam=smoothstep(vec2(0.),vec2(.014)+min(vec2(.04),fwidth(tile)*.23),fract(tile));
 base=(finish==4?vec3(.48,.383,.288):vec3(.61,.47,.35))*(.87+.15*hash2(floor(tile))+.075*wash);
 base*=.8+.2*seam.x*seam.y;
 if(finish==4&&mod(floor(tile.x)+floor(tile.y),2.)<1.)base*=.84;
}else if(finish==6){
 float slat=fract(p.y*17.);
 base=vec3(.187,.245,.159)*(.6+.48*slat)*(.9+.14*wash);
}else if(finish==7){
 base=vec3(.57,.318,.103);
}else if(finish==8){
 base=vec3(.13,.175,.16);
 float fresnel=pow(1.-abs(dot(n,normalize(cameraPosition-p))),3.);
 glow+=vec3(.26,.36,.43)*(.35+fresnel);
}else if(finish==9){
 base=vec3(.91,.53,.21);
 glow+=vec3(1.,.49,.116)*lampPower*1.85;
 }else if(finish==12){
 float folds=sin(st.x*78.+sin(st.x*22.)*.65);
 base=vec3(.94,.89,.75)*(.85+.12*folds);
 }else if(finish==13){
 base=vec3(.7,.46,.23)*(.84+.16*speckle);
 glow=vec3(.34,.155,.054)*lampPower*(.9+.1*sin(st.x*320.));
 }else if(finish==10||finish==11){
 float thread=sin(st.x*440.)*sin(st.y*475.);
 base*=.93+.14*speckle+.07*thread;
 if(finish==10)base*=vec3(1.15,.92,.7);
}else{
 base*=vec3(1.015,.965,.915)*(.93+.094*wash+.036*speckle);
}
float bounce=clamp(baked.x,0.,1.);
base*=mix(1.,.18+.82*bounce,detail);
 // Diffuse skylight entering from the arcade and the side glazing.
 float floorHeight=p.y>3.43?3.5:0.;
 float indoor=(1.-smoothstep(3.3,3.9,abs(p.x)))*(1.-smoothstep(5.9,6.5,abs(p.z)))*(1.-smoothstep(6.4,6.9,p.y));
 float windowLight=exp(-.56*abs(p.x-3.65))+exp(-.62*abs(p.z-5.9))+.65*exp(-.66*abs(p.z+6.));
 float heightFalloff=smoothstep(-.06,.68,p.y-floorHeight)*(1.-smoothstep(2.38,3.47,p.y-floorHeight));
 float softness=1.+.11*heightFalloff+.38*windowLight;
 base*=mix(1.,softness,indoor*detail);
 glow+=base*vec3(.21,.145,.078)*indoor*lampPower*(.29+.71*heightFalloff);
glow+=base*vec3(1.,.41,.115)*baked.y*lampPower*.64;
diffuseColor.rgb=mix(base,vec3(.91,.89,.83),clay);
`;
const finishes = [
  "plain",
  "wood",
  "boards",
  "clay",
  "tile",
  "paving",
  "sage",
  "brass",
  "glass",
  "lamp",
  "cane",
  "linen",
  "veil",
  "shade",
];
export function materialFor(kind, lighting) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
    roughness:
      {
        glass: 0.16,
        brass: 0.28,
        wood: 0.48,
        boards: 0.36,
        tile: 0.33,
        sage: 0.55,
      }[kind] ?? 0.86,
    metalness: kind === "brass" ? 0.53 : 0,
    polygonOffset: ["clay", "wood", "boards"].includes(kind),
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -6,
  });
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, lighting, {
      finish: { value: finishes.indexOf(kind) },
    });
    const shared = "varying vec3 worldPoint; varying vec2 baked;\n";
    shader.vertexShader =
      shared +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nworldPoint=position; baked=uv;",
      );
    shader.fragmentShader =
      shared +
      "uniform float clay,detail,lampPower; uniform int finish;\n" +
      noise +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          "#include <color_fragment>\n" + surface,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow*(1.-clay);",
        );
  };
  return mat;
}
const backdrop = `
 uniform sampler2D reference;
 uniform mat4 projectionAtEntry;
 uniform float fidelity;

 vec3 blendSite(vec3 diffuse,vec3 point){
 if(fidelity<.001)return diffuse;
 vec4 clip=projectionAtEntry*vec4(point,1.);
 vec2 uv=clip.xy/clip.w*.5+.5;
 if(clip.w<=0.)return diffuse;
 return mix(diffuse,texture2D(reference,clamp(uv,.001,.999)).rgb,fidelity);
 }`;
export function surroundings(scene, site) {
  const horizon = new T.Mesh(
    new T.SphereGeometry(108, 40, 24),
    new T.ShaderMaterial({
      uniforms: site,
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 ray;void main(){ray=position-cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}",
      fragmentShader:
        noise +
        backdrop +
        `
 varying vec3 ray;
 void main(){
 vec3 r=normalize(ray);
 float cloud=field2(r.xz*6.+r.y*7.)*.7+field2(r.xz*21.)*.3;
 float h=smoothstep(.0,.52,r.y);
 vec3 sky=mix(vec3(.94,.824,.67),vec3(.255,.495,.85),h);
 sky=mix(sky,vec3(.94,.89,.82),smoothstep(.49,.85,cloud)*.52);
 float hill=field2(r.xz*5.)*.055+field2(r.xz*29.)*.014;
 sky=mix(vec3(.34,.415,.32),sky,smoothstep(hill-.004,hill+.01,r.y));
 gl_FragColor=vec4(blendSite(sky,cameraPosition+ray),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  const ground = new T.Mesh(
    new T.PlaneGeometry(245, 245),
    new T.MeshStandardMaterial({ roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.716;
  ground.receiveShadow = true;
  ground.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, site);
    s.fragmentShader =
      backdrop +
      noise +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
 vec2 q=(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).xz;
 float grain=hash2(floor(q*180.));
 float leaves=field2(q*1.3)*.32+field2(q*6.)*.14+field2(q*.36)*.54;
 vec3 grass=mix(vec3(.09,.115,.029),vec3(.31,.35,.115),leaves)*(.88+.23*grain);
 float edge=min(abs(q.x-8.9),abs(q.y-12.95));
 vec3 road=vec3(.174,.159,.15)*(.84+.22*grain+.1*leaves);
 if(edge>3.1&&edge<3.34)road=vec3(.51,.465,.38);
 if(edge<.055&&mod(q.x+q.y,5.)<2.5)road=vec3(.83,.73,.52);
 diffuseColor.rgb=mix(road,grass,smoothstep(3.31,3.38,edge));
 `,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight=blendSite(outgoingLight,vec3(q.x,-.716,q.y));\n#include <opaque_fragment>`,
        );
  };
  scene.add(horizon, ground);
  return () => {
    for (const m of [horizon, ground]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  };
}
