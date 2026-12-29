// Sky, clouds, ocean, sunlight and the reflections you see on the cars.
import * as THREE from 'three';
import { U, OUT } from './shading.js';
import { ISLE, EAST, WAVES, SEA } from './city.js';
import { paintLight } from './worldmesh.js';

const skyCode = `
uniform vec3 uTop,uHor,uGlow,uSun,uSunCol,uSky; uniform float uNight,uGrey,uFlash; uniform vec3 uTurn; uniform sampler2D uCloud,uCloud2;
vec3 skyAt(vec3 d){ float h=max(d.y,0.); vec3 c=mix(uHor,uTop,pow(clamp(h*1.25,0.,1.),.55)); float s=max(dot(d,uSun),0.);
  float disc=smoothstep(.9993,.9997,s); c+=uGlow*pow(s,64.)*.3*(1.-uNight*.6); c=mix(c,vec3(1.,.98,.92),disc*(uNight>.9?.95:1.));
  if(uNight>.4&&d.y>.02){ vec3 q=floor(d*170.); float r=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.5453); vec3 f=fract(d*170.)-.5; c+=vec3(.9,.95,1.)*step(.9965,r)*smoothstep(.45,.0,length(f))*(uNight-.4)*1.5*smoothstep(.02,.25,d.y); }
  if(d.y>.003){ float az=atan(d.x,d.z)*.1591549+.5, up=sqrt(d.y); vec4 t=texture2D(uCloud,vec2(az+uTurn.x,up)); if(uTurn.z>0.) t=mix(t,texture2D(uCloud2,vec2(az+uTurn.y,up)),uTurn.z); float far=exp(-.05/d.y); vec3 k=(uSunCol*(t.r*t.r*1.12)+uSky*(t.g*t.g*.66))*far; k/=1.+k*.12; c=sqrt(c*c*(1.-t.b*far)+k);
    if(uGrey>0.){ vec2 q=d.xz/(d.y+.16); float n=sin(q.x*2.1+sin(q.y*1.7+1.)*1.4)*sin(q.y*2.4+sin(q.x*1.3)*1.6), m=sin(q.x*5.3-q.y*3.1+n*2.)*sin(q.y*6.1+q.x*2.2+n); c=mix(c,mix(uHor,uTop,pow(clamp(h*1.4,0.,1.),.6))*(1.+(t.g-.3)*.22+n*.1+m*.045),uGrey*.95*smoothstep(0.,.03,d.y)); } }
  c+=uFlash*vec3(.3,.34,.45)*(.4+.6*smoothstep(0.,.5,d.y)); // clouds: see tools: red = sunlit, green = skylight, blue = how solid
  return c+uGlow*pow(s,8.)*.13*(1.-uNight*.6); }`;

export function buildSky(scene, renderer, q) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position*100.,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 vD; ${skyCode} void main(){ gl_FragColor=vec4(skyAt(normalize(vD)),1.); }` }));
  dome.frustumCulled = false; dome.renderOrder = 5; scene.add(dome);
  /* ocean */
  const seg = q.ocean, og = new THREE.PlaneGeometry(2, 2, seg, seg).rotateX(-Math.PI / 2), pa = og.attributes.position; for (let k = 0; k < pa.count; k++) { const f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2.3) * 1500; pa.setXYZ(k, f(pa.getX(k)), 0, f(pa.getZ(k))); }
  const waves = WAVES.map(([kx, kz, w, a]) => `{ float p=P.x*${kx.toFixed(4)}+P.z*${kz.toFixed(4)}+uTime*${w.toFixed(3)}; y+=sin(p)*${a.toFixed(3)}; float c=cos(p)*${a.toFixed(3)}; g+=vec2(${kx.toFixed(4)},${kz.toFixed(4)})*c; }`).join('\n');
  const ocean = new THREE.Mesh(og, new THREE.ShaderMaterial({ uniforms: { ...U, uAt: { value: new THREE.Vector2() } }, transparent: true, depthWrite: false,
    vertexShader: `uniform float uTime; uniform vec2 uAt; varying vec3 vWP; varying vec2 vG; varying float vS;
      float isle(vec2 p,vec2 c,vec2 h,float r){ vec2 q=abs(p-c)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float shore(vec2 p){ return min(${[ISLE, EAST].map((I) => `isle(p,vec2(${I.x.toFixed(1)},${I.z.toFixed(1)}),vec2(${I.hx.toFixed(1)},${I.hz.toFixed(1)}),${I.r.toFixed(1)})`).join(',')}); }
      void main(){ vec3 P=position; P.xz+=uAt; float y=0.; vec2 g=vec2(0.); ${waves}
        vS=shore(P.xz); float f=.18+.82*smoothstep(2.,45.,vS); P.y=${SEA.toFixed(2)}+y*f; vG=g*f; vWP=P; gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`,
    fragmentShader: `uniform float uTime,uFogK,uNight; uniform vec3 uFog,uSun,uSunCol,uSea,uSea2,uGlow; uniform samplerCube uCube; varying vec3 vWP; varying vec2 vG; varying float vS; ${OUT}
      void main(){ if(vS<-14.) discard; vec3 V=cameraPosition-vWP; float d=length(V); V/=d; vec2 w=vWP.xz;
        float a=sin(w.x*.9+w.y*.45+uTime*2.1)+sin(w.x*-.5+w.y*1.1+uTime*1.7), b=sin(w.x*2.3-w.y*1.7+uTime*3.1)+sin(w.x*1.2+w.y*2.6-uTime*2.6); float fade=exp(-d*.011);
        vec3 N=normalize(vec3(-vG.x-(a*.045+b*.035)*fade,1.,-vG.y-(a*.04-b*.04)*fade)); float f=pow(1.-max(dot(N,V),0.),4.); vec3 r=reflect(-V,N); r.y=abs(r.y);
        vec3 sky=textureLod(uCube,vec3(r.x,r.y*.55+.45,r.z),1.5).rgb; float dep=clamp(vS/42.,0.,1.); vec3 c=mix(uSea2,uSea,dep)*(1.-uNight*.25)+vec3(.05,.1,.1)*(vG.x+vG.y)*2.*(1.-uNight); c=mix(c,sky,clamp(f*.85+.1,0.,1.));
        float s=max(dot(r,uSun),0.); c+=uGlow*(pow(s,220.)*1.3+pow(s,30.)*.14);
        float foam=smoothstep(3.6,0.,vS+sin(uTime*.8+w.x*.09+w.y*.07)*1.6+a*.35)*(.55+.3*b*.5); c=mix(c,vec3(1.)*(1.-uNight*.65),clamp(foam,0.,.85)); float al=clamp(.35+vS*.055,.0,.96); al=max(al,foam*.8)*smoothstep(-6.,.5,vS+a*.3);
        gl_FragColor=vec4(haze(c,d,V),al); }` }));
  ocean.frustumCulled = false; ocean.renderOrder = 6; scene.add(ocean);
  /* light for the cars and people */
  const sun = new THREE.DirectionalLight(0xffffff, 2); scene.add(sun, sun.target); const amb = new THREE.HemisphereLight(0xffffff, 0x554433, 1); scene.add(amb); scene.fog = new THREE.FogExp2(0xffffff, U.uFogK.value);
  const shiny = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: THREE.HalfFloatType }), eye2 = new THREE.CubeCamera(1, 100, shiny); shiny.texture.mapping = THREE.CubeUVReflectionMapping; scene.environment = shiny.texture; // light.js reads it as a plain cube
  const cube = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), eye = new THREE.CubeCamera(1, 100, cube), glassScene = new THREE.Scene();
  glassScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, toneMapped: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', /* what windows show: the sky, and the houses across the street */
    fragmentShader: `varying vec3 vD; ${skyCode} float hh(float n){ return fract(sin(n*91.7)*4358.5); } void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d); float az=atan(d.x,d.z)*4.+20., n=floor(az), t=d.y/sqrt(max(1.-d.y*d.y,.01)), top=.1+.42*hh(n)*hh(n+7.); if(t<top){ vec2 w=vec2(fract(az*7.),fract(t*34.)); float win=step(.25,w.x)*step(.3,w.y); vec3 b=mix(vec3(.62,.58,.54),vec3(.42,.47,.55),hh(n+3.))*(.62+.3*max(dot(vec3(-d.x,0.,-d.z),uSun),0.)+.12*hh(n+5.)); b=mix(b,b*.55+uTop*.25,win*.8); b*=1.-uNight*.8; b+=uNight*win*step(.6,hh(floor(az*7.)+floor(t*34.)*13.))*vec3(.75,.55,.3); c=mix(b,uFog_,.12); } gl_FragColor=vec4(c,1.); }`.replace('uFog_', 'uHor') })));
  const blank = new THREE.DataTexture(new Uint8Array(4), 1, 1), clouds = {}; blank.needsUpdate = true; U.uCube.value = cube.texture;
  const envScene = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, toneMapped: false, vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; ${skyCode} void main(){ vec3 d=normalize(vD); vec3 c=skyAt(d); c*=c; c=mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(1.08,1.,.97),.55); float s=max(dot(d,uSun),0.); c+=uGlow*pow(s,90.)*7.*(1.-uNight*.9); float b=smoothstep(.2,.1,d.y+.025*sin(atan(d.x,d.z)*5.))*step(0.,d.y)*.5; /* soft skyline, so dark paint shows no smears */ c=mix(c,vec3(.17,.18,.21)*(1.-uNight*.55)+uNight*vec3(.25,.12,.3)*step(.6,fract(sin(floor(atan(d.x,d.z)*9.)*91.7)*43.1)),b); float az=atan(d.x,d.z); vec2 lp=vec2((fract(az*1.2732)-.5)/1.2732*sqrt(max(1.-d.y*d.y,0.)),d.y-.42); c+=uNight*vec3(3.4,2.5,1.6)*smoothstep(.13,.03,length(lp)); c+=uNight*vec3(.05,.045,.07)*smoothstep(.6,.0,d.y); if(d.y<0.) c=mix(c,mix(vec3(.18,.165,.15),vec3(.10,.065,.045),uNight),smoothstep(0.,-.06,d.y)); gl_FragColor=vec4(c,1.); }` })); envScene.add(envSky);
  sun.intensity = 1.05; paintLight(q.lm); const mirror = () => { const f = U.uFlash.value; U.uFlash.value = 0; eye.update(renderer, glassScene); eye2.update(renderer, envScene); U.uFlash.value = f; };
  const pic = (name) => clouds[name] ||= Object.assign(new THREE.TextureLoader().load(`./img/sky_${name}.jpg`, () => { api.fresh = true; }, undefined, () => { delete clouds[name]; }), { flipY: false, generateMipmaps: false, minFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const api = { fresh: true, ocean, dome, amb, sun, mirror, light(L) { // L: see weather.js
    api.lit = true;
    U.uSunCol.value.fromArray(L.sunCol); U.uSky.value.fromArray(L.sky); U.uGnd.value.fromArray(L.gnd); for (const [k, v] of [['uTop', L.top], ['uHor', L.hor], ['uGlow', L.glow], ['uFog', L.fog], ['uSea', L.sea], ['uSea2', L.sea2]]) U[k].value.setRGB(v[0], v[1], v[2], THREE.LinearSRGBColorSpace); U.uNight.value = L.night; U.uGrey.value = L.grey;
    scene.fog.color.setRGB(...L.fog, THREE.SRGBColorSpace); scene.fog.density = U.uFogK.value = .0021 * (1 + L.grey * .9); const A = pic(L.a), B = L.mix > 0 && L.b !== L.a ? pic(L.b) : A; U.uCloud.value = A.image ? A : blank; U.uCloud2.value = B.image ? B : U.uCloud.value; U.uTurn.value.set(L.turnA, L.turnB, B !== A ? L.mix : 0);
    sun.color.setRGB(...L.sunCol); amb.color.setRGB(...L.sky); amb.groundColor.setRGB(...L.gnd);
  }, update(dt, cam) {
    const s = 24; ocean.material.uniforms.uAt.value.set(Math.round(cam.position.x / s) * s, Math.round(cam.position.z / s) * s); sun.position.copy(cam.position).addScaledVector(U.uSun.value, 60); sun.target.position.copy(cam.position);
    amb.intensity = 1.5 + U.uFlash.value * 1.6;
  } };
  return api;
}
