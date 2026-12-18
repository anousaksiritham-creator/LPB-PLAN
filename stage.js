import * as THREE from "three";
export const width = innerWidth * devicePixelRatio > 1920 ? 2560 : 1920;
export function url(id) {
  const file = id + "-" + width + ".webp";
  return window.photos?.[file] || "images/" + file;
}
const fragmentShader = `
uniform sampler2D first,second;
uniform vec2 size,offset;
uniform float blend,grade,ev,heat,zoom,lamp,reduce,wipe,plan;
varying vec2 v;
float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
float lum(vec3 rgb){return dot(rgb,vec3(.299,.587,.114));}
void main(){
 float ratio=size.x/size.y/(16./9.);
 vec2 scale=vec2(min(1.,ratio),min(1.,1./ratio));
 vec2 uv=(v-.5)*scale/zoom+.5+offset/size*scale;
 float field=sin(v.x*13.+sin(v.y*9.))*cos(v.y*8.)*.16+grain(floor(v*52.))*.055;
 float m=mix(smoothstep(.0,1.,blend+field*sin(blend*3.14159)),blend,reduce);
 if(wipe>=0.)m=smoothstep(wipe-.001,wipe+.001,v.y);
 vec2 shift=vec2(field,.3*field)*.045*(1.-reduce);
 vec3 a=texture2D(first,uv+shift*m).rgb;
 vec3 b=texture2D(second,uv-shift*(1.-m)).rgb;
 vec3 c=mix(a,b,m);
 float y=lum(c);
 vec2 px=1.3/size;
 float edge=abs(y-lum(mix(texture2D(first,uv+px).rgb,texture2D(second,uv+px).rgb,m)));
 vec3 clay=vec3(.97,.96,.93)*(.83+.17*y)-min(.48,edge*2.);
 vec3 materialColor=mix(c,vec3(.72),.35)+(.45-y)*.22;
 c=mix(clay,materialColor,clamp(grade,0.,1.));
 c=mix(c,c*1.13-.06,clamp(grade-1.,0.,1.));
 c=mix(c,mix(a,b,m),clamp(grade-2.,0.,1.));
 float glow=exp(-90.*dot(uv-vec2(.5,.32),uv-vec2(.5,.32)));
 c*=exp2(ev)*vec3(1.+.12*heat,1.-.045*heat,1.-.26*heat);
 c+=lamp*glow*vec3(.24,.105,.016);
 if(grade>3.){
 vec3 blur=(texture2D(first,uv+px*4.).rgb+texture2D(first,uv-px*4.).rgb)*.5;
 c+=(grade-3.)*(.08*max(vec3(0.),mix(blur,b,m)-.4)+.04*(grain(gl_FragCoord.xy)-.5)+.055-.42*dot(v-.5,v-.5)*c);
 }
 gl_FragColor=vec4(c,1.);
}`;
export function stage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true });
  const scene = new THREE.Scene(),
    camera = new THREE.Camera();
  const uniforms = {};
  for (const key of "first second size offset blend grade ev heat zoom lamp reduce wipe plan".split(
    " ",
  ))
    uniforms[key] = { value: 0 };
  const material = new THREE.ShaderMaterial({
    uniforms,
    fragmentShader,
    vertexShader:
      "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  const loader = new THREE.TextureLoader(),
    cache = new Map();
  let current;
  function draw() {
    const { ids, settings } = current;
    const [a, b] = ids.map((id) => cache.get(id));
    if (!a?.image) return;
    const w = innerWidth,
      h = innerHeight;
    if (canvas.width !== w || canvas.height !== h)
      renderer.setSize(w, h, false);
    const values = {
      ...settings,
      size: [w, h],
      first: a,
      second: b?.image ? b : a,
    };
    for (const key in values) uniforms[key].value = values[key];
    renderer.render(scene, camera);
  }
  return (ids, settings) => {
    current = { ids, settings };
    ids.forEach((id) => {
      if (!cache.has(id)) cache.set(id, loader.load(url(id), draw));
    });
    for (const [id, texture] of cache)
      if (cache.size > 6 && !ids.includes(id)) {
        texture.dispose();
        cache.delete(id);
      }
    draw();
  };
}
