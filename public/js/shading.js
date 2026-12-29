// One cheap shader for the whole island, plus the light settings for each time of day.
import * as THREE from 'three';
import { HOUSES, BANK } from './city.js';
const DRY = [...HOUSES, { x0: BANK.x - 18, x1: BANK.x + 18, z0: BANK.z - 26, z1: BANK.z - 2, y: 0 }].map((h) => `(vWP.x>${h.x0.toFixed(2)}&&vWP.x<${h.x1.toFixed(2)}&&vWP.z>${h.z0.toFixed(2)}&&vWP.z<${h.z1.toFixed(2)}&&vWP.y<${(h.y + 3).toFixed(2)})`).join('||'); // floors with a roof above them never get wet
const C = (h) => new THREE.Color(h), V3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
// display colours for the sky, brightness for the lights
export const TIMES = {
  sunny: { label: 'Sunny', sun: V3(.45, .78, .42), sunCol: [2.5, 2.3, 1.95], sky: [.62, .78, 1.02], gnd: [.4, .36, .3], top: C('#2f78cf'), hor: C('#bfe0f5'), glow: C('#fff6dc'), fog: C('#c3dff0'), night: 0, sea: C('#0b6f93'), sea2: C('#37c3c4') },
  golden: { label: 'Golden Hour', sun: V3(.72, .4, .5), sunCol: [2.7, 1.85, 1.05], sky: [.62, .62, .74], gnd: [.42, .32, .24], top: C('#4f82bd'), hor: C('#fbd9a0'), glow: C('#ffe3a3'), fog: C('#f3d3a4'), night: .12, sea: C('#1b6280'), sea2: C('#5fb5a8') },
  sunset: { label: 'Sunset', sun: V3(.62, .16, .77), sunCol: [2.1, .95, .5], sky: [.5, .4, .62], gnd: [.34, .22, .24], top: C('#33306f'), hor: C('#ff8a5c'), glow: C('#ffcf7a'), fog: C('#d98276'), night: .62, sea: C('#2b3a6b'), sea2: C('#b0607a') },
  night: { label: 'Night', sun: V3(-.4, .62, .55), sunCol: [.16, .22, .4], sky: [.1, .13, .25], gnd: [.06, .06, .1], top: C('#050a1e'), hor: C('#1c2a52'), glow: C('#b9ccff'), fog: C('#141e3c'), night: 1, sea: C('#04122b'), sea2: C('#0d3350') },
};
export const U = { // shared by every custom material
  uTime: { value: 0 }, uSun: { value: V3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3() }, uSky: { value: new THREE.Vector3() }, uGnd: { value: new THREE.Vector3() }, uTop: { value: C(0) }, uHor: { value: C(0) }, uGlow: { value: C(0) }, uFog: { value: C(0) }, uFogK: { value: 0.0021 }, uNight: { value: 0 },
  uShA: { value: null }, uShB: { value: null }, uShC: { value: null }, uKA: { value: null }, uKB: { value: null }, uKC: { value: null }, uLx: { value: new THREE.Vector4() }, uLy: { value: new THREE.Vector4() }, uLz: { value: new THREE.Vector4() }, // sun shadows: see light.js
  uCloud: { value: null }, uCloud2: { value: null }, uTurn: { value: new THREE.Vector3() }, uGrey: { value: 0 }, uWet: { value: 0 }, uFlash: { value: 0 }, uCube: { value: null }, // uTurn: how far each cloud picture is turned to face the sun, and how much of the second one shows
  uLeaf: { value: null },
  uTex: { value: null }, uLM: { value: null }, uLMo: { value: new THREE.Vector2(-410, -615) }, uLMs: { value: new THREE.Vector2(1 / 1740, 1 / 870) }, uHeadP: { value: new THREE.Vector3() }, uHeadD: { value: new THREE.Vector3(0, 0, 1) }, uHead: { value: 0 }, uSea: { value: C(0) }, uSea2: { value: C(0) },
};
export const OUT = `
vec3 film(vec3 x){ x*=.82; x=sqrt(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.)); x=mix(x,x*x*(3.-2.*x),.25); float g=dot(x,vec3(.3,.59,.11)); return mix(vec3(g),x,1.1)+vec3(.012,.004,-.012)*(g*2.-1.); }
vec3 haze(vec3 c,float d,vec3 V){ float s=max(-dot(V,uSun),0.); s*=s; s*=s; return mix(uFog+uGlow*(s*.22*(1.-uNight*.7)),c,exp(-d*d*uFogK*uFogK)); }`;
const VERT = `
attribute vec4 aTint;
#ifdef TEX
attribute vec4 aMat; varying vec2 vUv; flat varying vec3 vMat; varying float vMix;
#endif
#ifdef LEAF
varying vec2 vUv;
#endif
uniform vec3 uSun,uSky,uGnd; uniform float uTime; uniform vec4 uLx,uLy,uLz; varying vec3 vL;
varying vec3 vWP; varying vec3 vN; varying vec3 vTint; varying vec3 vAmb; varying float vDot; varying float vEm;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef USE_INSTANCING
    p=instanceMatrix*p; n=normalize(mat3(instanceMatrix)*n);
  #endif
  p=modelMatrix*p;
  #ifdef SWAY
    float h=position.y; p.x+=sin(uTime*1.3+p.x*.3+p.z*.2)*h*h*.0035; p.z+=cos(uTime*1.1+p.x*.2)*h*h*.0025;
  #endif
  vec4 q=vec4(p.xyz+n*.05,1.); vL=vec3(dot(q,uLx),dot(q,uLy),dot(q,uLz));
  vWP=p.xyz; vN=n; vDot=max(dot(n,uSun),0.);
  #ifdef SWAY
    vDot=vDot*.6+.3*uSun.y;
  #endif
  vAmb=mix(uGnd,uSky,n.y*.5+.5)*(1.+n.x*.1); vTint=aTint.rgb*1.275; vEm=aTint.a;
  #ifdef USE_INSTANCING_COLOR
    vTint*=instanceColor;
  #endif
  #ifdef TEX
    vUv=uv; vMat=aMat.xyz; vMix=aMat.w*.00392157;
  #endif
  #ifdef LEAF
    vUv=uv;
  #endif
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
const FRAG = `
#ifdef TEX
uniform sampler2DArray uTex; uniform samplerCube uCube; varying vec2 vUv; flat varying vec3 vMat; varying float vMix;
#endif
#ifdef GLOSS
uniform samplerCube uCube;
#endif
#ifdef LEAF
uniform sampler2D uLeaf; varying vec2 vUv;
#endif
uniform sampler2D uLM; uniform vec2 uLMo,uLMs; uniform float uNight,uFogK,uHead,uWet,uFlash,uTime; uniform vec3 uSunCol,uFog,uTop,uHor,uHeadP,uHeadD,uSun,uGlow;
varying vec3 vWP; varying vec3 vN; varying vec3 vTint; varying vec3 vAmb; varying float vDot; varying float vEm;
uniform highp sampler2DShadow uShA,uShB,uShC; uniform vec3 uKA,uKB,uKC; varying vec3 vL;
${OUT}
#ifdef TEX
#define BUMP bump
#else
#define BUMP 0.
#endif
float sunlit(){ // 1 in the sun, 0 in the shade
  vec2 b=vL.xy*uKB.x+uKB.yz, c=vL.xy*uKC.x+uKC.yz, e=abs(b-.5), g=abs(c-.5); float s=max(e.x,e.y)<.49?texture(uShB,vec3(b,vL.z-.00006)):texture(uShA,vec3(vL.xy*uKA.x+uKA.yz,vL.z-.0007));
  if(max(g.x,g.y)<.49) s=min(s,texture(uShC,vec3(c,vL.z-.00003))); return s; }
void main(){
  vec3 V=cameraPosition-vWP; float d=length(V); V/=d;
  #ifdef TEX
    vec4 t=texture(uTex,vec3(vUv,vMat.x)); vec3 T=vec3(vN.z,0.,-vN.x); bool wall=abs(vN.y)<.5; vec2 du=(wall?vec2(dot(vWP,T),vWP.y):vWP.xz)*.5, gx=dFdx(du), gy=dFdy(du); float fw=max(fwidth(t.a),.001), bump=0.; vec2 ux=dFdx(vUv), uy=dFdy(vUv);
    if(vMix>.004){ vec3 u=textureGrad(uTex,vec3(vUv,vMat.y),ux,uy).rgb; t.rgb=mix(t.rgb,u,clamp((vMix-.5)*2.4+.5+(t.g-u.g)*.8+(u.r-.6)*.7,0.,1.)*smoothstep(0.,.12,vMix)); } // grass that turns into rock or sand
    if(vMat.x<7.5&&fw<.4){ float e=smoothstep(.0,.16,.5-abs(t.a-.5)), k=clamp((t.a-.5)/fw+.5,0.,1.); t.rgb=mix(t.rgb,mix(vec3(.31),vMat.x<2.5&&abs(vUv.x-.5)<.06?vec3(.88,.64,.16):vec3(.84,.84,.82),k),e*(1.-fw*2.5)); } // road paint: sharp at any distance
    if(d<36.&&vEm<.1){ vec3 g=textureGrad(uTex,vec3(du,22.),gx,gy).rgb-.5; float k=1.-d/36.; t.rgb*=1.+g.r*k*(vMat.x<7.5?.62:vMat.x>13.5&&vMat.x<14.5?.1:.24); if(!wall&&vMat.x<7.5) bump=dot(g.gb,uSun.xz)*k*1.1; } // tiny stones and grain close by
    vec3 alb=t.rgb*t.rgb*vTint;
  #elif defined(LEAF)
    vec4 t=texture2D(uLeaf,vUv); if(t.a*(1.+d*.012)<.45) discard; vec3 alb=t.rgb*t.rgb*vTint*1.5;
  #else
    vec3 alb=vTint*vTint;
  #endif
  float h=max(vWP.y,0.); vec3 lm=texture2D(uLM,(vWP.xz-uLMo)*uLMs).rgb;
  vec3 lit=vAmb*mix(lm.b,1.,clamp(h*.12,0.,1.))+uSunCol*(vDot>.01?max(vDot+BUMP,0.)*sunlit():0.);
  lit+=vec3(1.5,1.12,.7)*(lm.g*uNight*clamp(1.-h*(vWP.x>345.?.018:.1),0.,1.)*1.7);
  if(uHead>0.){ vec3 H=vWP-uHeadP; float hd=length(H); H/=hd; float c=smoothstep(.86,.985,dot(H,uHeadD)); lit+=vec3(2.6,2.45,2.1)*(uHead*c*max(0.,1.-hd/70.)*(.25+.75*max(dot(vN,-H),0.))*min(1.,14./hd)); }
  #ifdef LEAF
    lit+=uSunCol*(pow(max(-dot(V,uSun),0.),3.)*.35*step(.25,vUv.y))*vec3(1.1,1.2,.5); // light shining through
  #endif
  lit+=vec3(.55,.62,.8)*(uFlash*(.35+.65*max(vN.y,0.)));
  vec3 col=alb*lit;
  #ifdef TEX
    if(uWet>0.&&vN.y>.8&&vMat.x<7.5&&!(${DRY})){ // wet streets: darker, and the puddles mirror the sky and the lamps
      vec2 w=vWP.xz; float n=sin(w.x*.21+sin(w.y*.17)*2.)*sin(w.y*.19+sin(w.x*.13)*2.2)+.35*sin(w.x*.71+w.y*.53)*sin(w.y*.83-w.x*.4), hard=vMat.x>4.5&&vMat.x<6.5?.12:1., pud=smoothstep(.12,.5,n)*hard; vec3 N=vec3(0.,1.,0.);
      if(d<30.&&pud>.01){ vec2 c=floor(w*2.2), f=fract(w*2.2)-.5; float h=fract(sin(dot(c,vec2(12.9,78.2)))*43758.5), a=fract(uTime*1.3+h), r=length(f); N.xz+=f/(r+.01)*sin((r-a*.5)*40.)*smoothstep(.09,.0,abs(r-a*.5))*(1.-a)*.35*(1.-d/30.); }
      vec3 R=reflect(-V,normalize(N)); R.y=abs(R.y); vec3 sky=textureLod(uCube,R,2.6+(1.-pud)*2.).rgb; sky*=sky; float g=1.-max(V.y,0.); g*=g; g*=g; float m=uWet*hard; col*=1.-m*(.34+.16*pud); col=mix(col,sky+vec3(1.5,1.12,.7)*(lm.g*uNight*.35),m*clamp((.04+.72*g)*(.5+.5*pud)+.16*pud,0.,.85)); }
  #endif
  #ifdef TEX
    bool shop=vMat.x>11.5&&vMat.x<12.5||vMat.x>17.5&&vMat.x<19.5;
    if(shop&&vUv.y>.78&&vUv.y<.985) col+=alb*(uNight*1.7); // shop signs light up
    if(t.a>.3&&vMat.x>7.5){
      vec2 pane=floor(vUv*4.); vec3 pn=vN+(fract(sin(vec3(dot(pane,vec2(12.9,78.2)),dot(pane,vec2(39.3,11.1)),dot(pane,vec2(7.7,51.3))))*43758.5)-.5)*.05; vec3 r=reflect(-V,pn); vec3 sky=textureCube(uCube,r).rgb; sky*=sky; float f=1.-abs(dot(V,vN)); f=.3+.7*f*f*f;
      vec2 cs=shop?vec2(6.4,4.):vec2(3.2), gp=vUv*(shop?vec2(12.8,4.):vec2(12.8)), c=floor(gp/cs+.0001); float q=fract(sin(dot(c,vec2(12.9898,78.233))+vMat.y*3.7)*43758.547), nt=smoothstep(.1,.7,uNight);
      float on=shop?.42+nt:step(.52,q)*nt; vec3 lamp=shop?vec3(1.,.9,.74):mix(vec3(1.,.68,.34),vec3(.6,.82,1.),step(.88,q)); float far=smoothstep(55.,95.,d); vec3 room=vec3(.36);
      if(far<1.&&t.a>.6&&wall){ // a real room behind the glass: follow the view to the wall, floor or ceiling it hits
        vec3 rd=vec3(-dot(V,T),-V.y,dot(V,vN)), box=vec3(cs.x,shop?3.35:3.,shop?4.6:3.6), p0=vec3(gp-c*cs,0.); rd+=vec3(equal(rd,vec3(0.)))*.0001; vec3 tt=(step(0.,rd)*box-p0)/rd; float k=min(tt.x,min(tt.y,tt.z)); vec3 h=(p0+rd*k)/box; vec3 w;
        if(k!=tt.y&&(shop||k==tt.z)){ vec2 hp=k==tt.z?h.xy:h.zy; float id=shop?mod(c.x,2.)+(vMat.x>18.5?4.:vMat.x>17.5?2.:0.):floor(fract(q*31.7)*4.); vec2 b=clamp(hp,.004,.996); b=shop?(vec2(mod(id,3.),id<2.5?1.:0.)+b)/vec2(3.,2.):(vec2(mod(id,2.),id<1.5?1.:0.)+b)*.5; w=textureLod(uTex,vec3(b,shop?20.:21.),clamp(log2(d*.11),0.,5.)).rgb; w*=w; }
        else if(k==tt.y&&!(shop&&k==tt.z)) w=rd.y<0.?(shop?vec3(.42,.38,.33):vec3(.24,.15,.09))*(.75+.25*step(.5,fract((h.x+h.z)*3.))):vec3(.8)+step(length(fract(h.xz*vec2(3.,2.))-.5),.16)*1.6;
        else w=vec3(.58,.5,.42); room=mix(w*(1.05-.55*h.z)*(.72+.4*h.y),room,far); }
      col=mix(col,room*lamp*on*(shop?1.15:.5+.6*fract(q*17.3))+room*vAmb*.16,t.a>.6?.9:.0); if(t.a<=.6) col+=lamp*(on*t.a*(shop?0.:.35)*fract(q*17.3));
      f*=1.-.55*min(on,1.); col=mix(col,sky*(1.05*min(vTint,vec3(1.3))+.1),t.a*f*(vMat.x<8.5?.95:.8));
    }
  #endif
  #ifdef GLOSS
    vec3 N=normalize(vN), q=reflect(-V,N); float k=1.-abs(dot(V,N)); float top=max(vTint.r,max(vTint.g,vTint.b)), pane=step(vTint.r*1.12,vTint.b)*step(top,.3)*step(.09,top); k=max((.06+.6*k*k*k)*smoothstep(.3,.42,top),pane*(.16+.8*k*k)); vec3 sky=textureCube(uCube,q).rgb; col=mix(col,sky*sky,k)+uSunCol*pow(max(dot(q,uSun),0.),60.)*.5*step(.3,k*8.);
  #endif
  float e=vEm;
  #ifdef TEX
    if(vMat.z>.5) e*=uNight;
  #endif
  col+=vTint*vTint*(e*(.45+uNight*2.1));
  gl_FragColor=vec4(haze(film(col),d,V),1.);
}`;
export function surface({ tex = false, sway = false, double = false, gloss = false, leaf = false } = {}) {
  const defines = {}; if (gloss) defines.GLOSS = 1; if (tex) defines.TEX = 1; if (sway) defines.SWAY = 1; if (leaf) defines.LEAF = 1;
  return new THREE.ShaderMaterial({ defines, uniforms: U, vertexShader: VERT, fragmentShader: FRAG, side: double ? THREE.DoubleSide : THREE.FrontSide });
}
