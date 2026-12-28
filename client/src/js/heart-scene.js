/* 3D heart and lit artery cut-away used on About, What I treat and Heart health.
   Needs window.THREE (public/assets/js/vendor/three.min.js); the heart mesh (public/assets/js/heart-mesh.js) loads on first view.
   Exposes window.SX = { scene, hero, player, items, mini }. Kept in the designer's compact form. */
if(window.THREE){

const TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const sm=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
const ease=t=>t<.5?2*t*t:1-((-2*t+2)**2)/2;
const rng=seed=>{let s=seed>>>0||1;return()=>(s=(s*1664525+1013904223)>>>0)/4294967296};
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const DW=900,DH=560;

function beatCurve(x){const p=x%1;return p<.14?Math.sin(p/.14*Math.PI/2):p<.42?Math.cos((p-.14)/.28*Math.PI/2):0}

/* ---------- 3D heart (Three.js): one sculpted mesh, assets/js/heart-mesh.js ---------- */
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const LES3={
 calc:{seg:'ladC',u:.02,down:['ladC','d2'],mode:'slow',terr:'front',tr:.72,name:'Front artery (LAD)'},
 cto:{seg:'rcaB',u:.12,down:['rcaB','am'],mode:'grey',terr:'low',tr:.8,name:'Right artery (RCA)'},
 lm:{seg:'lm',u:.93,down:['ladA','ladB','ladC','d1','d2','lcx','om'],mode:'slow',terr:'left',tr:1.15,name:'Left main artery'},
 mi:{seg:'ladB',u:.05,down:['ladB','ladC','d1','d2'],mode:'grey',terr:'mi',tr:.92,name:'Front artery (LAD)'},
 weak:{seg:'ladC',u:.01,down:[],mode:'slow',terr:'apex',tr:1.5,name:'Front artery (LAD)'}
};
const CUTZ=.09,AX0=V3(.05,.3,-.05),AXD=V3(.67,-1.35,.25),AXL=AXD.length();AXD.normalize();
/* the squeeze: base drawn down to the apex, walls inward, a slight wring; the atria go first */
const sq={v:0,a:0};
function squeeze(p){const q=p.clone(),d=p.clone().sub(AX0),h=d.dot(AXD),u=h/AXL,r=d.addScaledVector(AXD,-h);
 const wv=sm(-.3,.35,u),wb=sm(-.75,-.05,u)*(1-clamp(u,0,1));
 const an=.1*sq.v*clamp(u,0,1),c=Math.cos(an),s=Math.sin(an),x=AXD.clone().cross(r),k=1-.085*sq.v*wv;
 q.sub(r).addScaledVector(r,c*k).addScaledVector(x,s*k).addScaledVector(AXD,.06*sq.v*wb);
 for(const a of[V3(-.73,.2,-.14),V3(.1,.42,-.62)]){const e=p.clone().sub(a);q.addScaledVector(e,-.1*sq.a*Math.exp(-e.lengthSq()/.2))}return q}
const SQ_GL=`uniform float uV,uA;vec3 sqz(vec3 p){vec3 ax=vec3(${AXD.toArray().map(v=>v.toFixed(5)).join()}),d=p-vec3(.05,.3,-.05);float h=dot(d,ax),u=h/${AXL.toFixed(5)};vec3 r=d-ax*h;
 float wv=smoothstep(-.3,.35,u),wb=smoothstep(-.75,-.05,u)*(1.-clamp(u,0.,1.)),an=.1*uV*clamp(u,0.,1.),k=1.-.085*uV*wv;
 vec3 q=p-r+(r*cos(an)+cross(ax,r)*sin(an))*k+ax*.06*uV*wb;vec3 e=p-vec3(-.73,.2,-.14);q-=e*.1*uA*exp(-dot(e,e)/.2);e=p-vec3(.1,.42,-.62);q-=e*.1*uA*exp(-dot(e,e)/.2);return q;}`;
let H3=null;
function texCanvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
/* tiling detail texture: R fibres, G blotches, B fat lobules */
let DET=null;
function detTex(){if(DET)return DET;const r=rng(31);
 const T=512,wrap=(g,x,y,m,f)=>{for(const dx of[-T,0,T])for(const dy of[-T,0,T])if(x+dx>-m&&x+dx<T+m&&y+dy>-m&&y+dy<T+m)f(x+dx,y+dy)};
 const ch=[
  texCanvas(T,T,g=>{g.fillStyle='#808080';g.fillRect(0,0,T,T);for(let i=0;i<5200;i++){const x=r()*T,y=r()*T,l=24+r()*110,w=.5+r()*r()*3.4,k=r()<.5,b=(r()-.5)*9,a=.08+r()*.2;wrap(g,x,y,140,(X,Y)=>{g.strokeStyle=k?`rgba(0,0,0,${a})`:`rgba(255,255,255,${a})`;g.lineWidth=w;g.beginPath();g.moveTo(X-l/2,Y);g.quadraticCurveTo(X,Y+b,X+l/2,Y+(b*.3));g.stroke()})}}),
  texCanvas(T,T,g=>{g.fillStyle='#808080';g.fillRect(0,0,T,T);for(let i=0;i<420;i++){const x=r()*T,y=r()*T,R=12+r()*70,k=r()<.5?0:255,a=.05+r()*.13;wrap(g,x,y,90,(X,Y)=>{const q=g.createRadialGradient(X,Y,0,X,Y,R);q.addColorStop(0,`rgba(${k},${k},${k},${a})`);q.addColorStop(1,`rgba(${k},${k},${k},0)`);g.fillStyle=q;g.fillRect(X-R,Y-R,R*2,R*2)})}}),
  texCanvas(T,T,g=>{g.fillStyle='#303030';g.fillRect(0,0,T,T);for(let i=0;i<1500;i++){const x=r()*T,y=r()*T,R=9+r()*20;wrap(g,x,y,34,(X,Y)=>{const q=g.createRadialGradient(X-R*.2,Y-R*.2,0,X,Y,R);q.addColorStop(0,'rgba(235,235,235,.95)');q.addColorStop(.65,'rgba(165,165,165,.85)');q.addColorStop(.93,'rgba(70,70,70,.6)');q.addColorStop(1,'rgba(40,40,40,0)');g.fillStyle=q;g.beginPath();g.arc(X,Y,R,0,TAU);g.fill()})}})
 ].map(c=>c.getContext('2d').getImageData(0,0,T,T).data);
 const dt=new Uint8Array(T*T*4);for(let i=0;i<T*T;i++){dt[i*4]=ch[0][i*4];dt[i*4+1]=ch[1][i*4];dt[i*4+2]=ch[2][i*4];dt[i*4+3]=255}
 const det=new THREE.DataTexture(dt,T,T,THREE.RGBAFormat);det.wrapS=det.wrapT=THREE.RepeatWrapping;det.magFilter=THREE.LinearFilter;det.minFilter=THREE.LinearMipmapLinearFilter;det.generateMipmaps=true;det.anisotropy=8;det.needsUpdate=true;
 return DET=det}
const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
/* tapered tubes along [x,y,z,r] polylines, merged into one geometry; aS = distance downstream */
function tubes(list,rs,s0){const P=[],N=[],A=[],I=[];
 for(const q of list){const c=q.map(p=>V3(p[0],p[1],p[2])),n=c.length;let nr=null,s=q.s0??s0,off=P.length/3;
  for(let i=0;i<n;i++){const t=c[Math.min(i+1,n-1)].clone().sub(c[Math.max(i-1,0)]).normalize();if(i)s+=c[i].distanceTo(c[i-1]);
   if(!nr){nr=Math.abs(t.y)<.9?V3(0,1,0):V3(1,0,0)}nr=nr.clone().addScaledVector(t,-nr.dot(t)).normalize();const b=t.clone().cross(nr);
   for(let k=0;k<rs;k++){const a=k/rs*TAU,d=nr.clone().multiplyScalar(Math.cos(a)).addScaledVector(b,Math.sin(a)),r=q[i][3]*(i===n-1&&!q.open?.3:i===0&&q.shut?.2:1);P.push(c[i].x+d.x*r,c[i].y+d.y*r,c[i].z+d.z*r);N.push(d.x,d.y,d.z);A.push(s);
    if(i<n-1){const a0=off+i*rs+k,a1=off+i*rs+(k+1)%rs,b0=a0+rs,b1=a1+rs;I.push(a0,a1,b0,a1,b1,b0)}}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('aS',new THREE.Float32BufferAttribute(A,1));g.setIndex(I);return g}
function buildH3(){const M=window.HEART_MESH;if(!M)throw new Error('heart mesh not loaded');const nv=M.v;
 const pi=new Int16Array(b64(M.pos).buffer),pos=new Float32Array(nv*3),ni=new Int8Array(b64(M.nrm).buffer),nor=new Int8Array(nv*4),at=b64(M.att),a1=new Uint8Array(nv*4),a2=new Uint8Array(nv*4);
 for(let i=0;i<nv;i++){for(let k=0;k<3;k++){pos[i*3+k]=pi[i+nv*k]/M.s;nor[i*4+k]=ni[i+nv*k];a1[i*4+k]=at[i+nv*k];a2[i*4+k]=at[i+nv*(k+3)]}}
 const vb=b64(M.idx),idx=new Uint32Array(M.i);{let p=0,l=0;for(let i=0;i<M.i;i++){let d=0,s=0,b;do{b=vb[p++];d|=(b&127)<<s;s+=7}while(b>127);l+=d&1?-((d+1)>>1):d>>1;idx[i]=l}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,4,true));geo.setAttribute('aM',new THREE.BufferAttribute(a1,4,true));geo.setAttribute('aK',new THREE.BufferAttribute(a2,4,true));geo.setIndex(new THREE.BufferAttribute(idx,1));
 geo.addGroup(0,M.g,0);geo.addGroup(M.g,M.i-M.g,1);
 const det=detTex();
 const stentC=texCanvas(256,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();for(let x=0;x<=w;x+=32){g.moveTo(x,0);g.lineTo(x+16,h/2);g.lineTo(x,h);g.moveTo(x+32,0);g.lineTo(x+16,h/2);g.lineTo(x+32,h)}g.stroke()});
 const dotC=texCanvas(64,64,(g)=>{const q=g.createRadialGradient(32,32,0,32,32,30);q.addColorStop(0,'rgba(255,240,240,1)');q.addColorStop(.35,'rgba(255,90,95,1)');q.addColorStop(1,'rgba(255,60,70,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
 const segs={},end={};for(const[k,from]of[['lm'],['ladA','lm'],['ladB','ladA'],['ladC','ladB'],['lcx','lm'],['d1','ladB',.3],['d2','ladC',.3],['om','lcx',.35],['rcaA'],['rcaB','rcaA'],['am','rcaB',.25]]){const q=M.seg[k],curve=new THREE.CatmullRomCurve3(q.map(p=>V3(p[0],p[1],p[2]))),len=curve.getLength(),s0=from?end[from]:0;end[k]=s0+len;
  q.open=['lm','ladA','ladB','rcaA'].includes(k);const tw=(M.twig[k]||[]);for(const w of tw){let b=0,bd=9;q.forEach((p,i)=>{const d=Math.hypot(p[0]-w[0][0],p[1]-w[0][1],p[2]-w[0][2]);if(d<bd){bd=d;b=i}});w.s0=s0+len*b/(q.length-1)}
  segs[k]={curve,len,rad:q[0][3],geo:tubes([q],16,s0),tw:tw.length?tubes(tw,7,s0):null}}
 const les={};for(const k in LES3){const L=LES3[k],q=M.seg[L.seg],c=segs[L.seg].curve,p=c.getPointAt(L.u),t=c.getTangentAt(L.u),T=M.terr[L.terr];
  les[k]={p,t,n:k==='lm'?V3(.35,.5,.8).normalize():p.clone().sub(V3(.05,-.1,-.1)).normalize(),terr:V3(...T.p),terrN:V3(...T.n),tr:L.tr,rad:q[Math.round(L.u*(q.length-1))][3]}}
 // impella: down the aorta, through the valve, into the left ventricle
 const impCurve=new THREE.CatmullRomCurve3([[.16,1.46,-.24],[-.06,1.34,-.05],[-.17,1.08,.05],[-.14,.82,.05],[-.05,.58,.04],[.04,.36,.02],[.19,.05,0],[.36,-.3,.02],[.5,-.58,.03],[.58,-.72,.04],[.65,-.72,.04],[.65,-.63,.04],[.58,-.61,.04]].map(p=>V3(...p)));
 const near=(x,y)=>{let b=0,bd=9;for(let i=0;i<=200;i++){const p=impCurve.getPointAt(i/200),d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;b=i/200}}return b};
 const balPr=[];for(let i=0;i<=24;i++){const t=i/24,y=lerp(-.5,.5,t);balPr.push(new THREE.Vector2(Math.max(.002,Math.pow(Math.sin(Math.PI*t),.35)),y))}
 H3={geo,segs,vein:tubes(M.vein.map(q=>(q.shut=1,q)),10,0),les,det,stentC,dotC,impCurve,impOut:near(-.14,.8),impIn:near(.42,-.42),balPr,iabpTop:V3(.565,.62,-1.02),iabpBot:V3(.525,-.5,-1.135)};
}
/* tissue shading. Detail is projected from three sides, so nothing stretches or seams */
const DET_GL=`uniform sampler2D uDet;varying vec3 vLoc,vWp,vNo;
 vec2 rot2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
 vec3 tri(vec3 p,vec3 w,float f){return texture2D(uDet,rot2(p.xy,.85)*f*vec2(1.,1.5)).rgb*w.z+texture2D(uDet,rot2(p.zy,-.7)*f*vec2(1.,1.5)).rgb*w.x+texture2D(uDet,rot2(p.xz,.5)*f*vec2(1.,1.5)).rgb*w.y;}
 vec3 bumpN(vec3 n,float h,float hx,float hy,float k){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),rb1=cross(sy,n),rb2=cross(n,sx);float d=dot(sx,rb1);vec3 g=sign(d)*((hx-h)*rb1+(hy-h)*rb2)*k;return normalize(abs(d)*n-g);}`;
function patchMat(m,U,o={}){m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
 sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vLoc,vWp,vNo;'+SQ_GL+(o.body?'attribute vec4 aM,aK;varying vec3 vM,vK;':'attribute float aS;varying float vS;'))
  .replace('#include <begin_vertex>','vec3 transformed=sqz(position);vLoc=position;vNo=normal;vWp=(modelMatrix*vec4(transformed,1.)).xyz;'+(o.body?'vM=aM.xyz;vK=aK.xyz;':'vS=aS;'));
 let f=sh.fragmentShader.replace('#include <common>','#include <common>\n'+(o.body?'varying vec3 vM,vK;':'varying float vS;')+'uniform vec3 uIP;uniform float uIR,uIA,uDead,uDesat,uCut;')
  .replace('#include <clipping_planes_pars_fragment>','#include <clipping_planes_pars_fragment>\n'+DET_GL);
 if(o.body){f=f.replace('#include <color_fragment>',`
 vec3 tw=pow(abs(normalize(vNo)),vec3(4.));tw/=tw.x+tw.y+tw.z;vec3 dt=tri(vLoc,tw,1.15),dl=tri(vLoc+3.7,tw,.33),df=tri(vLoc,tw,2.6);
 float fat=clamp(vM.x*1.25-.12+(df.b-.5)*.35*step(.02,vM.x),0.,1.);fat=smoothstep(.15,.7,fat);
 float ves=vM.z,blu=vK.x,atr=vK.y,inn=vK.z,fib=(dt.r-.5)*.72,blo=dl.g-.5;
 vec3 mus=mix(vec3(.19,.012,.012),vec3(.40,.040,.034),clamp(.5+fib*1.5+blo*1.3,0.,1.));mus=mix(mus,vec3(.55,.15,.11),smoothstep(.12,.34,fib)*.35);
 mus=mix(mus,mix(vec3(.22,.026,.032),vec3(.42,.080,.075),clamp(.5+fib+blo*1.6,0.,1.)),atr);
 vec3 ao=mix(vec3(.56,.22,.15),vec3(.76,.42,.31),clamp(.5+fib*.8+blo*1.4,0.,1.));ao=mix(ao,mix(vec3(.16,.09,.20),vec3(.34,.21,.34),clamp(.5+fib*.7+blo,0.,1.)),blu);
 vec3 c=mix(mus,ao,ves);
 vec3 fc=mix(vec3(.56,.22,.05),vec3(.86,.52,.20),smoothstep(.2,.8,df.b+blo*.5));c=mix(c,fc,fat);
 vec3 endo=mix(vec3(.36,.06,.055),vec3(.62,.22,.18),clamp(.45+blo*1.5+fib*.6,0.,1.));endo=mix(endo,vec3(.70,.36,.29),ves*.7);c=mix(c,endo,inn);
 float dI=distance(vLoc,uIP)+(dl.g-.5)*.35+fib*.08,kI=uIA*(1.-smoothstep(uIR*.45,uIR,dI))*(1.-fat*.8)*(1.-ves);float gl=dot(c,vec3(.3,.59,.11));
 c=mix(c,vec3(gl)*vec3(1.15,.98,1.35)+vec3(.035,.022,.05),kI*.92);c*=1.-uDead*kI*.55;
 c=mix(c,vec3(dot(c,vec3(.3,.59,.11)))*vec3(1.25,.95,1.05),uDesat);
 diffuseColor.rgb=c;`)
 .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+fib*.35+fat*.1-inn*.1,.2,1.);')
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 {vec3 px=dFdx(vLoc),py=dFdy(vLoc);vec3 ax=tri(vLoc+px,tw,1.15),ay=tri(vLoc+py,tw,1.15),bx=tri(vLoc+px,tw,2.6),by=tri(vLoc+py,tw,2.6);float km=.013*(1.-ves*.75),kf=.017*fat;
 float h=mix(dt.r*km,df.b*.017,fat),hx=mix(ax.r*km,bx.b*.017,fat),hy=mix(ay.r*km,by.b*.017,fat);normal=bumpN(normal,h,hx,hy,1.);}`)
 .replace('#include <tonemapping_fragment>',`
 float ndv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 gl_FragColor.rgb*=mix(vec3(.16,.09,.10),vec3(1.),vM.y);gl_FragColor.rgb+=diffuseColor.rgb*vec3(.55,.16,.13)*pow(1.-ndv,2.5)*(.3+.7*vM.y);
 if(!gl_FrontFacing){vec3 ro=cameraPosition,rd=normalize(vWp-ro);vec3 q=ro+rd*((uCut-ro.z)/rd.z);float a=texture2D(uDet,rot2(q.xy,.6)*1.7).r-.5,b=texture2D(uDet,q.xy*.5).g-.5;vec3 cc=mix(vec3(.34,.045,.04),vec3(.56,.13,.10),clamp(.5+a*1.3+b*1.4,0.,1.));cc=mix(cc,vec3(.80,.50,.40),ves);gl_FragColor.rgb=cc*1.05;}
 #include <tonemapping_fragment>`)}
 else{f=f.replace('#include <common>','#include <common>\nuniform float uPh,uGl;').replace('#include <color_fragment>',`float bl=texture2D(uDet,vLoc.xy*2.+vLoc.z).g-.5;diffuseColor.rgb*=1.+bl*.9;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11)))*vec3(1.2,.95,1.),uDesat*.7);`)
 .replace('#include <tonemapping_fragment>',`float w=fract(vS*.42-uPh);float pu=smoothstep(.55,.97,w)*(1.-smoothstep(.97,1.,w));float nv=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 gl_FragColor.rgb+=vec3(.95,.16,.12)*pu*uGl*(.25+.75*nv);\n#include <tonemapping_fragment>`)}
 sh.fragmentShader=f};m.customProgramCacheKey=()=>o.body?'hb':'hv'}
class Heart3D{
 constructor(cv){
  const R=this.r=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true});R.setClearColor(0,0);R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=.82;R.localClippingEnabled=true;
  const S=this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(32,1.6,.01,60);
  // a small photo studio, only ever seen as reflections on the wet surface
  {const E=new THREE.Scene(),add=(w,h,x,y,z,c,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)};
   E.background=new THREE.Color(0x30343c);add(7,3.2,-3,6.5,4,0xfff4ea,9);add(1.6,7,-7.5,1.5,2.5,0xffffff,6);add(1.2,6,7,1,3,0xcfe0ff,5);add(8,3,2,3,-7.5,0xe8f0ff,6);add(12,12,0,-7,0,0x5a2a2a,.6);
   const pm=new THREE.PMREMGenerator(R);S.environment=pm.fromScene(E,.025).texture;pm.dispose()}
  S.add(new THREE.HemisphereLight(0xf0f4ff,0x40141a,.22));
  const key=new THREE.DirectionalLight(0xfff0e4,1.55);key.position.set(-3,4.5,5);S.add(key);
  const fill=new THREE.DirectionalLight(0xb6ccff,.4);fill.position.set(5,-1,3);S.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,1.3);rim.position.set(3,3,-5);S.add(rim);S.add(this.cam);
  this.plane=new THREE.Plane(V3(0,0,-1),9);const clip=[this.plane];
  const U=this.U={uIP:{value:V3(0,0,0)},uIR:{value:1},uIA:{value:0},uDead:{value:0},uDesat:{value:0},uV:{value:0},uA:{value:0},uCut:{value:9},uDet:{value:H3.det}};
  const G=this.g=new THREE.Group();S.add(G);
  const body=o=>{const m=new THREE.MeshPhysicalMaterial({roughness:.46,clearcoat:.75,clearcoatRoughness:.2,envMapIntensity:.62,side:THREE.DoubleSide,clippingPlanes:clip,...o});patchMat(m,U,{body:1});return m};
  this.aoM=body({});G.add(new THREE.Mesh(H3.geo,[body({}),this.aoM]));
  const vm=(c,X)=>{const m=new THREE.MeshPhysicalMaterial({color:new THREE.Color(c).convertSRGBToLinear(),roughness:.34,clearcoat:.9,clearcoatRoughness:.14,envMapIntensity:.7,clippingPlanes:clip});patchMat(m,X);return m};
  G.add(new THREE.Mesh(H3.vein,vm(0x3a2a4c,{...U,uPh:{value:0},uGl:{value:0}})));
  this.cArt=new THREE.Color(0xb81f28).convertSRGBToLinear();this.cGrey=new THREE.Color(0x6d5358).convertSRGBToLinear();this.art={};
  for(const k in H3.segs){const s=H3.segs[k],u={...U,uPh:{value:0},uGl:{value:.4}},m=vm(0xb81f28,u);G.add(new THREE.Mesh(s.geo,m));if(s.tw)G.add(new THREE.Mesh(s.tw,m));this.art[k]={m,u}}
  const st=new THREE.CanvasTexture(H3.stentC);st.wrapS=st.wrapT=THREE.RepeatWrapping;st.repeat.set(2,2);
  this.stent=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),new THREE.MeshStandardMaterial({color:0xeef3f8,metalness:.95,roughness:.22,alphaMap:st,transparent:true,alphaTest:.4,side:THREE.DoubleSide,clippingPlanes:clip}));this.stent.visible=false;G.add(this.stent);
  const ic=H3.impCurve;this.impGeo=new THREE.TubeGeometry(ic,260,.024,14,false);this.imp=new THREE.Mesh(this.impGeo,new THREE.MeshStandardMaterial({color:0xe3e8ee,metalness:.6,roughness:.3}));
  this.impBody=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ic.getSpacedPoints(200).slice(Math.round(H3.impOut*200),Math.round(H3.impIn*200))),60,.044,18,false),new THREE.MeshStandardMaterial({color:0xaab4c0,metalness:.85,roughness:.22}));
  this.imp.visible=this.impBody.visible=false;S.add(this.imp,this.impBody);
  const pg=new THREE.BufferGeometry();this.dotsN=26;pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.dotsN*3),3));
  this.dots=new THREE.Points(pg,new THREE.PointsMaterial({size:.085,map:new THREE.CanvasTexture(H3.dotC),transparent:true,depthWrite:false,opacity:0}));S.add(this.dots);
  const bm=new THREE.MeshPhysicalMaterial({color:0xeef4fb,roughness:.25,clearcoat:1,transparent:true,opacity:.92});this.bal=new THREE.Mesh(new THREE.LatheGeometry(H3.balPr,32),bm);this.bal.visible=false;S.add(this.bal);
  const cg=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([H3.iabpTop.clone(),H3.iabpBot.clone(),H3.iabpBot.clone().add(V3(0,-1.4,.02)),H3.iabpBot.clone().add(V3(-.05,-2.8,.05))]),120,.018,10,false);
  this.cath=new THREE.Mesh(cg,new THREE.MeshStandardMaterial({color:0xd9e0e8,metalness:.5,roughness:.35}));this.cath.visible=false;S.add(this.cath);
  this.cutCur=0;
 }
 size(w,h,d){if(this.w===w&&this.h===h&&this.dp===d)return;this.w=w;this.h=h;this.dp=d;this.r.setPixelRatio(d);this.r.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
 lesW(k,still){const L=H3.les[k];return{p:still?L.p.clone():squeeze(L.p),t:L.t.clone(),n:L.n.clone().addScaledVector(L.t,-L.n.dot(L.t)).normalize(),rad:L.rad}}
 pose(spec){
  const o=spec||{o:'over'};
  if(o.o==='near'){const L=this.lesW(o.k,1),d=V3(0,.2,1.5).add(L.n).normalize();return{tg:L.p.lerp(V3(.03,.42,0),.72),dir:d,dist:(o.d||6.2)*1.1,up:V3(0,1,0)}}
  if(o.o==='terr'){const T=H3.les[o.k],d=T.terrN.clone().multiplyScalar(.45).add(V3(.05,.12,1)).normalize();return{tg:T.terr.clone().lerp(V3(.05,.44,0),.76),dir:d,dist:Math.max(6.5,(o.d||5.6)*1.12),up:V3(0,1,0)}}
  if(o.o==='close'){const L=this.lesW(o.k,1),d=L.rad/(.43*Math.tan(THREE.MathUtils.degToRad(this.cam.fov/2)));return{tg:L.p,dir:L.n.clone(),dist:d,up:L.n.clone().cross(L.t).normalize()}}
  if(o.o==='iabp')return{tg:H3.iabpTop.clone().lerp(H3.iabpBot,.3).add(V3(-.35,.35,.35)),dir:V3(.7,.22,-.68).normalize(),dist:6.4,up:V3(0,1,0)};
  if(o.o==='imp')return{tg:V3(.1,.3,0),dir:V3(.12,.06,1).normalize(),dist:6.9,up:V3(0,1,0)};
  return{tg:V3(.02,.34,0),dir:V3(.05,.1,1).normalize(),dist:6.8,up:V3(0,1,0)}}
 setPose(P){const c=this.cam;c.position.copy(P.tg).addScaledVector(P.dir,P.dist);c.up.copy(P.up);c.lookAt(P.tg);c.near=Math.max(.004,P.dist*.02);c.updateProjectionMatrix();this.dist=P.dist}
 apply(S,time,dt){
  const L=LES3[S.les||'calc'],HL=H3.les[S.les||'calc'];
  const am=(S.beat??1)*sm(.5,3.2,this.dist||9),x=time*(S.rate||1.2),v=beatCurve(x);sq.v=v*am;sq.a=(beatCurve(x+.17)*(1-v)-.35*v)*am;
  const U=this.U;U.uV.value=sq.v;U.uA.value=sq.a;U.uIP.value.copy(HL.terr);U.uIR.value=HL.tr*(S.spread||1);U.uIA.value=S.isch||0;U.uDead.value=S.dead||0;U.uDesat.value=S.desat||0;
  for(const k in this.art){const a=this.art[k],st=S.blk&&L.down.includes(k)?L.mode:'ok',f=Math.min(1,dt*3.5||1),gl=st==='grey'?0:(st==='slow'?.12:.55)*Math.min(1,.4+.6*(S.beat??1));
   a.m.color.lerp(st==='grey'?this.cGrey:this.cArt,f);a.u.uGl.value+=(gl-a.u.uGl.value)*f;a.u.uPh.value=x*(st==='slow'?.5:1)%1}
  if(S.stent){const W=HL;this.stent.visible=true;this.stent.position.copy(squeeze(W.p.clone().addScaledVector(W.t,.03)));this.stent.quaternion.setFromUnitVectors(V3(0,1,0),W.t);this.stent.scale.set(W.rad*1.14,.17,W.rad*1.14)}else this.stent.visible=false;
  this.cutCur+=((S.cut?1:0)-this.cutCur)*Math.min(1,dt*2.2);this.plane.constant=U.uCut.value=lerp(1.4,CUTZ,ease(clamp(this.cutCur,0,1)));
  const xr=!!S.xray;if(this.aoM.transparent!==xr){this.aoM.transparent=xr;this.aoM.depthWrite=!xr;this.aoM.side=xr?THREE.FrontSide:THREE.DoubleSide;this.aoM.needsUpdate=true}this.aoM.opacity=xr?.42:1;
  const ib=S.iabp;this.bal.visible=this.cath.visible=!!ib;
  if(ib){const p=clamp(ib.p,0,1),c=H3.iabpTop.clone().lerp(H3.iabpBot,.5),len=H3.iabpTop.distanceTo(H3.iabpBot),off=(1-ease(p))*2.4;this.bal.position.copy(c).add(V3(0,-off,0));this.cath.position.set(0,-off,0);
   const bt=beatCurve(time*(S.rate||1.2)),inf=ib.on?lerp(.25,1,1-sm(0,.35,bt)):.22;this.bal.scale.set(.115*inf,len,.115*inf);this.bal.rotation.x=.1;this.infl=inf}
  const ip=S.imp?clamp(S.imp.p,0,1):0;this.imp.visible=ip>0;this.impBody.visible=ip>.75;
  if(ip>0){const c=this.impGeo.index.count/260;this.impGeo.setDrawRange(0,Math.floor(ip*260)*c-(Math.floor(ip*260)*c)%6)}
  const fl=S.imp&&ip>.95?S.imp.flow:0;this.dots.material.opacity=fl;
  if(fl>0){const a=this.dots.geometry.attributes.position;for(let i=0;i<this.dotsN;i++){const f=(time*.3+i/this.dotsN)%1,u=lerp(H3.impIn+.03,.0,f),q=H3.impCurve.getPointAt(u);a.setXYZ(i,q.x+Math.sin(i*7)*.03,q.y+Math.cos(i*5)*.03,q.z+.05)}a.needsUpdate=true}
 }
 render(){this.r.render(this.scene,this.cam)}
 proj(v){const p=v.clone().project(this.cam);return[(p.x+1)/2,(1-p.y)/2,p.z]}
 anchors(S){const k=S.les||'calc',o={};o.les=squeeze(H3.les[k].p);o.terr=squeeze(H3.les[k].terr);
  o.art=squeeze(H3.segs.d1.curve.getPointAt(.4));o.lv=squeeze(V3(.8,-.45,.15));o.imp=H3.impCurve.getPointAt((H3.impOut+H3.impIn)/2);o.ao=H3.impCurve.getPointAt(.2);o.ra=squeeze(V3(-.85,.1,.12));o.iabp=this.bal.position.clone().add(V3(0,.1,0));o.arch=V3(0,1.42,.05);return o}
}
function lerpPose(A,B,e,mode){
 const eT=mode==='dive'?1-Math.pow(1-e,2.2):ease(e),eD=ease(e);
 const tg=A.tg.clone().lerp(B.tg,eT),dir=A.dir.clone().lerp(B.dir,eD).normalize(),up=A.up.clone().lerp(B.up,eD).normalize();
 const dist=Math.exp(lerp(Math.log(A.dist),Math.log(B.dist),eD));return{tg,dir,dist,up}}

/* ---------- artery geometry ---------- */
function mkGeom(fn,N){const x=[],y=[],nx=[],ny=[];for(let i=0;i<N;i++){const[a,b]=fn(i/(N-1));x.push(a);y.push(b)}
 for(let i=0;i<N;i++){const i0=Math.max(i-1,0),i1=Math.min(i+1,N-1),dx=x[i1]-x[i0],dy=y[i1]-y[i0],l=Math.hypot(dx,dy)||1;nx.push(dy/l);ny.push(-dx/l)}return{x,y,nx,ny,N}}
const bez=(a,b,c,d,t)=>{const u=1-t;return[u*u*u*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]]};
const G0=mkGeom(t=>[-60+t*1020,286+13*Math.sin(t*Math.PI*1.4-.6)],260);
const TJ=.6,iJ=Math.round(TJ*259),J=[G0.x[iJ],G0.y[iJ]];
const G1=mkGeom(t=>bez(J,[J[0]+110,J[1]+30],[J[0]+215,J[1]+150],[940,640],t),170);
const R0=74,W0=46,R1=50,W1=34;
const idx=(G,s)=>clamp(Math.round(s*(G.N-1)),0,G.N-1);
const pt=(G,i,o)=>[G.x[i]+G.nx[i]*o,G.y[i]+G.ny[i]*o];

function band(g,G,fa,fb,i0=0,i1=G.N-1){g.beginPath();for(let i=i0;i<=i1;i++){const o=fa(i);g.lineTo(G.x[i]+G.nx[i]*o,G.y[i]+G.ny[i]*o)}for(let i=i1;i>=i0;i--){const o=fb(i);g.lineTo(G.x[i]+G.nx[i]*o,G.y[i]+G.ny[i]*o)}g.closePath()}
function line(g,G,f,i0=0,i1=G.N-1){g.beginPath();for(let i=i0;i<=i1;i++){const o=f(i);i===i0?g.moveTo(G.x[i]+G.nx[i]*o,G.y[i]+G.ny[i]*o):g.lineTo(G.x[i]+G.nx[i]*o,G.y[i]+G.ny[i]*o)}}

const wallCache={};
function buildWalls(br){
 if(artGL()){const outer=new Path2D();for(const[G,R,W]of br?[[G0,R0,W0],[G1,R1,W1]]:[[G0,R0,W0]]){for(let i=0;i<G.N;i++){const[x,y]=pt(G,i,R+W);i?outer.lineTo(x,y):outer.moveTo(x,y)}for(let i=G.N-1;i>=0;i--)outer.lineTo(...pt(G,i,-(R+W)));outer.closePath()}return wallCache[br?1:0]={img:null,outer}}
 const S=2,c=document.createElement('canvas');c.width=DW*S;c.height=DH*S;const g=c.getContext('2d');g.scale(S,S);
 const gs=br?[[G0,R0,W0],[G1,R1,W1]]:[[G0,R0,W0]];
 g.fillStyle='#7d1a24';g.fillRect(0,0,DW,DH);const r0=rng(17);
 {const f=document.createElement('canvas');f.width=DW*S;f.height=DH*S;const h=f.getContext('2d');h.scale(S,S);for(let i=0;i<1500;i++){const x=r0()*DW,y=r0()*DH,an=-.75+(r0()-.5)*.3,l=20+r0()*70;h.strokeStyle=r0()<.6?`rgba(50,4,12,${.1+r0()*.16})`:`rgba(230,130,125,${.05+r0()*.1})`;h.lineWidth=.8+r0()*2.4;h.beginPath();h.moveTo(x,y);h.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);h.stroke()}g.save();g.filter='blur(1.3px)';g.drawImage(f,0,0,DW,DH);g.restore()}
 g.save();g.filter='blur(12px)';for(const[G,R,W]of gs){band(g,G,()=>R+W+66,()=>-(R+W+66));g.fillStyle='rgba(176,118,48,.92)';g.fill()}g.restore();
 for(const[G,R,W]of gs)for(let i=0;i<520;i++){const ii=Math.floor(r0()*G.N),o=(r0()*2-1)*(R+W+58);const[x,y]=pt(G,ii,o);const rr=5+r0()*14;const q=g.createRadialGradient(x-rr*.3,y-rr*.3,0,x,y,rr);q.addColorStop(0,'rgba(240,196,118,.8)');q.addColorStop(.7,'rgba(206,150,72,.5)');q.addColorStop(1,'rgba(170,110,45,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,rr,0,TAU);g.fill()}
 const vg=g.createRadialGradient(DW/2,DH/2,DH*.32,DW/2,DH/2,DW*.62);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(30,0,6,.5)');g.fillStyle=vg;g.fillRect(0,0,DW,DH);
 g.save();g.filter='blur(14px)';for(const[G,R,W]of gs){band(g,G,()=>R+W+4,()=>-(R+W+14));g.fillStyle='rgba(70,14,10,.35)';g.fill()}g.restore();
 for(const[G,R,W]of gs){band(g,G,()=>R+W,()=>-(R+W));g.fillStyle='#e8b8a6';g.fill()}
 const r=rng(9);
 for(const[G,R,W]of gs){
  for(let k=0;k<5;k++){const o=R+W*(.62+k*.08);for(const sg of[1,-1]){line(g,G,()=>sg*o);g.strokeStyle=`rgba(${k%2?'190,120,100':'255,232,220'},.35)`;g.lineWidth=1;g.stroke()}}
  band(g,G,()=>R+W*.55,()=>-(R+W*.55));g.fillStyle='#b9474f';g.fill();
  for(let k=0;k<7;k++){const o=R+W*.06+k*W*.07;for(const sg of[1,-1]){line(g,G,i=>sg*(o+Math.sin(i*.35+k)*1.2));g.strokeStyle=k%2?'rgba(120,20,35,.35)':'rgba(240,140,140,.28)';g.lineWidth=1.1;g.stroke()}}
  for(const sg of[1,-1]){line(g,G,()=>sg*(R+W));g.strokeStyle='rgba(160,90,75,.5)';g.lineWidth=1.5;g.stroke()}
  for(let i=0;i<260;i++){const ii=Math.floor(r()*G.N),sg=r()<.5?1:-1,o=sg*(R+W*(.6+r()*.38));const[x,y]=pt(G,ii,o);g.fillStyle=`rgba(${r()<.5?'255,240,230':'170,100,90'},${.2+r()*.3})`;g.beginPath();g.ellipse(x,y,1+r()*2.5,.8+r(),Math.atan2(G.ny[ii],G.nx[ii])+Math.PI/2,0,TAU);g.fill()}
 }
 const outer=new Path2D();for(const[G,R,W]of gs){const p=new Path2D();for(let i=0;i<G.N;i++){const[x,y]=pt(G,i,R+W);i?p.lineTo(x,y):p.moveTo(x,y)}for(let i=G.N-1;i>=0;i--){const[x,y]=pt(G,i,-(R+W));p.lineTo(x,y)}p.closePath();outer.addPath(p)}
 return wallCache[br?1:0]={img:c,outer};
}

/* lesion -> per-sample boundaries */
function prof(s,a,b){if(s<=a||s>=b)return 0;return Math.pow(Math.sin(Math.PI*(s-a)/(b-a)),.55)}
function bounds(G,R,L,isBr){
 const N=G.N,oT=new Float32Array(N),oB=new Float32Array(N),w=new Float32Array(N),eff=new Float32Array(N),cl=new Float32Array(N),tT=new Float32Array(N),tB=new Float32Array(N);
 const grow=L.grow??1,open=L.open??0,res=L.res??.16;
 for(let i=0;i<N;i++){const s=i/(N-1);let fT,fB;
  if(isBr){const b=L.br||{fT:0,fB:0};const p=prof(s,-.05,.34);fT=p*b.fT;fB=p*b.fB}
  else{fT=prof(s,L.s0,L.s1)*L.fT;fB=prof(s,L.s0+.025,L.s1+.02)*L.fB}
  let k=grow*(1-open*(1-res));
  if(!isBr&&L.front!=null){const d=sm(L.front-.03,L.front+.005,s);k*=lerp(L.keep??.45,1,d)}
  fT*=k;fB*=k;const sum=fT+fB;if(sum>1){fT/=sum;fB/=sum}
  tT[i]=fT*2*R;tB[i]=fB*2*R;oT[i]=R-tT[i];oB[i]=-(R-tB[i]);if(oT[i]<oB[i]){const m=(oT[i]+oB[i])/2;oT[i]=oB[i]=m}
  w[i]=oT[i]-oB[i];
  const c=(!isBr&&L.clot)?prof(s,L.c0,L.c1)**.75*L.clot:0;cl[i]=c;eff[i]=w[i]*(1-c);
 }
 return{oT,oB,w,eff,cl,tT,tB};
}
function crystals(seed){const r=rng(seed),a=[];for(let i=0;i<34;i++){const n=5+Math.floor(r()*3),sz=4+r()*9,pts=[];for(let k=0;k<n;k++){const an=k/n*TAU+r()*.5;pts.push([Math.cos(an)*sz*(.6+r()*.5),Math.sin(an)*sz*(.6+r()*.5)])}
 a.push({u:r(),side:r()<.55?1:-1,d:.2+r()*.6,sz,pts,k:r(),rot:r()*TAU,cr:[r(),r(),r()]})}return a}

/* ---------- sprites ---------- */
let rbc=null;
function buildSprites(){cellSprites();const c=document.createElement('canvas');c.width=48;c.height=32;const g=c.getContext('2d');
 let gr=g.createRadialGradient(22,14,2,24,16,22);gr.addColorStop(0,'#c9343b');gr.addColorStop(1,'#9c121c');g.fillStyle=gr;g.beginPath();g.ellipse(24,16,22,14,0,0,TAU);g.fill();
 gr=g.createRadialGradient(24,16,0,24,16,11);gr.addColorStop(0,'rgba(95,6,14,.55)');gr.addColorStop(1,'rgba(95,6,14,0)');g.fillStyle=gr;g.beginPath();g.ellipse(24,16,12,8,0,0,TAU);g.fill();
 g.strokeStyle='rgba(255,160,160,.55)';g.lineWidth=2;g.beginPath();g.ellipse(24,16,18,10.5,0,3.5,5.6);g.stroke();rbc=c}

/* ---------- labels ---------- */
let LZ=1;
function label(g,ax,ay,text,dir,al){if(al<=0)return;g.save();g.globalAlpha=al;g.font=`500 ${14*LZ}px Lexend, system-ui, sans-serif`;
 const tw=g.measureText(text).width,pw=tw+22*LZ,ph=30*LZ;let px=ax,py=ay;const off=58*Math.min(LZ,1.3);
 if(dir==='down')py=ay+off;else if(dir==='left')px=ax-off-pw/2;else if(dir==='right')px=ax+off+pw/2;else py=ay-off;
 px=clamp(px,pw/2+12,DW-pw/2-12);py=clamp(py,64,DH-82);
 g.strokeStyle='rgba(14,39,66,.55)';g.lineWidth=1.3;g.beginPath();g.moveTo(ax,ay);g.lineTo(px,py);g.stroke();
 g.fillStyle='#fff';g.beginPath();g.arc(ax,ay,4.5,0,TAU);g.fill();g.lineWidth=2;g.strokeStyle='#0E2742';g.stroke();
 g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.roundRect(px-pw/2,py-ph/2,pw,ph,ph/2);g.fill();
 g.fillStyle='#0E2742';g.textAlign='center';g.textBaseline='middle';g.fillText(text,px,py+.5);g.restore()}

/* ---------- lit artery cut-away (WebGL). Same geometry as the drawing on top of it ---------- */
const ART_FS=`precision highp float;uniform vec2 uOff;uniform float uSc,uHpx,uBr,uKind,uClot,uT,uPul;uniform vec3 uDye;uniform sampler2D uMap,uB,uDet;
const vec2 MS=vec2(276.,151.);
vec4 mp(vec2 P){vec2 q=clamp((P-vec2(-100.,-20.))/4.,vec2(0.),MS-1.001),f=fract(q),i=floor(q)+.5;
 vec4 a=texture2D(uMap,i/MS),b=texture2D(uMap,(i+vec2(1.,0.))/MS),c=texture2D(uMap,(i+vec2(0.,1.))/MS),d=texture2D(uMap,(i+1.)/MS),r=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
 float ab=mix(mix(abs(a.w),abs(b.w),f.x),mix(abs(c.w),abs(d.w),f.x),f.y);if(ab>10.)r.w=(a.w<0.?-1.:1.)*ab;return r;}
vec4 bd(float row,float s){float q=clamp(s,0.,1.)*259.,i=min(floor(q),258.);float y=(row+.5)/2.;return mix(texture2D(uB,vec2((i+.5)/260.,y)),texture2D(uB,vec2((i+1.5)/260.,y)),q-i);}
float hw(float r,float s){float a=0.;for(int i=-3;i<=3;i++){vec4 b=bd(r,s+float(i)*.012);a+=max(b.x-b.y,0.);}return max(a/14.,1.);}
vec3 tx(vec2 p){return texture2D(uDet,p).rgb;}
float fatH(vec2 P){return tx(P/430.).b*.72+tx(P/190.+.37).b*.28;}
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
vec3 lit(vec3 c,vec3 n,float sp,float gl){vec3 L=normalize(vec3(-.42,-.72,.62)),H=normalize(L+vec3(0.,0.,1.));float d=max(dot(n,L),0.),f=max(dot(n,normalize(vec3(.6,.5,.55))),0.);
 return c*(.40+.80*d+.14*f*vec3(.8,.9,1.2))+vec3(1.,.95,.9)*sp*pow(max(dot(n,H),0.),gl);}
void main(){vec2 P=(vec2(gl_FragCoord.x,uHpx-gl_FragCoord.y)-uOff)/uSc;float aa=.8/uSc;
 vec4 m=mp(P);float s=m.x,o=m.y;vec4 b=bd(0.,s);float w=(abs(o)-74.)/46.,l=min(b.x-o,o-b.y),h=hw(0.,s),len=1020.,inC=w;
 float cl=b.z,cm=(b.x+b.y)*.5;float clD=h*cl-abs(o-cm);
 if(uBr>.5){vec4 c=bd(1.,m.z);float w1=(abs(m.w)-50.)/34.,l1=min(c.x-m.w,m.w-c.y);float ls=-smn(-l,-l1,16.);if(l1>l){h=hw(1.,m.z);}if(w1<w){s=m.z;o=m.w;len=560.;}l=ls;w=smn(w,w1,.45);inC=min(inC,w1);clD=-9.;}
 vec2 g=vec2(dFdx(l),-dFdy(l));g/=max(length(g),1e-4);vec2 q=vec2(s*len,o);
 vec3 t1=tx(vec2(q.x/330.,q.y/95.)),t2=tx(q/210.+.2),t3=tx(vec2(q.x/520.,q.y/46.)+.6);float wv=w+(t2.g-.5)*.10;
 // surroundings: fat pads over blurred heart muscle
 float e=2.2,f0=fatH(P),fx=fatH(P+vec2(e,0.)),fy=fatH(P+vec2(0.,e));vec3 nf=normalize(vec3((f0-fx)*1.9,(f0-fy)*1.9,1.));
 vec3 fc=mix(vec3(.62,.32,.15),vec3(.93,.70,.40),smoothstep(.12,.8,f0));fc=mix(fc,vec3(.98,.83,.58),smoothstep(.62,.95,f0)*.6);fc*=.86+.5*(tx(P/700.).g-.3);
 vec3 col=lit(fc,nf,.34,18.);
 float ca=tx(P/350.+vec2(.1,.7)).g;float cap=smoothstep(.012,.0,abs(ca-.5))*.35;col=mix(col,vec3(.55,.07,.08),cap*smoothstep(1.2,1.9,w));
 vec2 rp=vec2(.74*P.x+.67*P.y,-.67*P.x+.74*P.y);vec3 mu=texture2D(uDet,rp/vec2(760.,420.),3.4).rgb;vec3 mc=mix(vec3(.24,.03,.045),vec3(.60,.16,.15),clamp(.5+(mu.r-.5)*1.7+(mu.g-.5),0.,1.));
 float far=smoothstep(2.35,3.1,w+(tx(P/600.).g-.5)*1.6);col=mix(col,mc*.95,far);
 col*=mix(.38,1.,smoothstep(.96,1.75,w));
 // cut wall: adventitia, media, intima
 float r0=t1.r,rx=tx(vec2((q.x+1.5)/330.,q.y/95.)).r,ry=tx(vec2(q.x/330.,(q.y+1.5)/95.)).r;vec3 nw=normalize(vec3((r0-rx)*1.6,(r0-ry)*1.6*-1.,1.));
 float wall=1.-smoothstep(1.-aa/34.,1.+aa/34.,w+(t2.g-.5)*.05);
 vec3 adv=mix(vec3(.72,.44,.36),vec3(.97,.81,.71),clamp(.5+(t3.r-.5)*2.1+(t2.g-.5)*1.1,0.,1.));adv=mix(adv,vec3(.55,.10,.11),smoothstep(.86,.95,t2.b)*smoothstep(.62,.7,wv)*.55);
 float lam=.5+.5*sin(w*62.+(t2.g-.5)*9.+sin(q.x*.05)*.6);vec3 med=mix(vec3(.50,.11,.13),vec3(.80,.34,.32),clamp(.45+(t1.r-.5)*1.7+(lam-.5)*.38,0.,1.));
 vec3 wc=mix(med,adv,smoothstep(.50,.56,wv));wc=mix(wc,vec3(.99,.85,.77),smoothstep(.028,.0,abs(wv-.53))*.55);wc=mix(vec3(.98,.80,.73),wc,smoothstep(.02,.09,w));
 wc*=mix(.68,1.,smoothstep(1.,.86,w))*mix(.86,1.,smoothstep(.0,.25,w));
 col=mix(col,lit(wc,nw,.20,30.),wall);
 // plaque
 float ins=1.-smoothstep(-aa/46.,aa/46.,inC),dp=-l,rim=smoothstep(11.,0.,dp);
 {vec3 a=tx(q/150.),a2=tx(vec2(q.x/300.,q.y/60.)+.3),ax=tx((q+vec2(1.6,0.))/150.),ay=tx((q+vec2(0.,1.6))/150.);float bh=uKind>.5?a2.r:a.b;vec2 bn=uKind>.5?vec2(0.):vec2(a.b-ax.b,-(a.b-ay.b))*.75;
  vec3 pl=mix(vec3(.78,.47,.13),vec3(.99,.87,.52),clamp(.25+a.b*.75+(a2.g-.5)*.9,0.,1.));pl=mix(pl,vec3(.74,.36,.10),smoothstep(14.,42.,dp)*.5*(.5+a2.g));
  vec3 ct=mix(vec3(.66,.42,.36),vec3(.95,.85,.77),clamp(.5+(a2.r-.5)*2.4+(a.g-.5)*1.1,0.,1.));ct=mix(ct,vec3(.50,.10,.11),smoothstep(.62,.72,a.g)*.55);
  vec3 pc=mix(pl,ct,uKind);pc=mix(pc,vec3(.98,.87,.77)*(.86+.28*a2.r),smoothstep(8.,3.,dp)*.85);pc*=mix(.62,1.,smoothstep(0.,-.16,inC));
  vec3 np=normalize(vec3(bn+g*rim*1.1,1.));col=mix(col,lit(pc,np,.38,34.),ins*(1.-smoothstep(-aa,aa,l)));}
 // the open channel: we look into the far half of the tube
 {float u=1.-clamp(l/h,0.,1.);vec3 nl=normalize(vec3(g*u,sqrt(max(1.-u*u,.02))));float z=sqrt(max(1.-u*u,0.));vec3 fo=tx(vec2(q.x/560.,q.y/74.)+.11);nl=normalize(nl+vec3(0.,(fo.r-.5)*.34,0.));
  vec3 ec=mix(vec3(.80,.25,.22),vec3(.40,.035,.05),smoothstep(.1,.95,z));ec*=.8+.5*fo.r;float hz=tx(vec2(q.x/420.-uT*.16,q.y/150.)).g;ec+=vec3(.24,.03,.03)*(hz-.42)*z;
  vec3 lc=lit(ec,nl,.34,22.);lc*=mix(.42,1.,smoothstep(0.,13.,l+g.y*-5.));lc*=1.+.10*uPul;if(uDye.z>0.){vec3 w1=tx(vec2(q.x/300.-uT*.22,q.y/110.)),w2=tx(vec2(q.x/520.-uT*.13,q.y/60.)+.4);float wis=(w1.g-.5)*.9+(w2.r-.5)*.8,ss=s+wis*.05+.035*(1.-u*u)-.02;
   float dy=smoothstep(uDye.x-.03,uDye.x+.10,ss)*(1.-smoothstep(uDye.y-.10,uDye.y+.01,ss))*uDye.z*step(len,1021.)*step(1019.,len);vec3 dc=mix(vec3(.60,.66,.76),vec3(.97,.98,1.),clamp(.55+wis+z*.35,0.,1.))*(.62+.42*max(dot(nl,normalize(vec3(-.42,-.72,.62))),0.));lc=mix(lc,dc,dy*(.80+wis*.35));}col=mix(col,lc,smoothstep(-aa,aa,l));
  col=mix(col,vec3(1.,.86,.80),smoothstep(2.4*max(1.,aa),0.,abs(l+.6))*.50*step(inC,.12));}
 if(uClot>0.){vec3 a=tx(q/120.),ax=tx((q+vec2(1.6,0.))/120.),ay=tx((q+vec2(0.,1.6))/120.),f1=tx(vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)/vec2(260.,70.)),f2=tx(vec2(q.x*.7-q.y*.7,q.y*.7+q.x*.7)/vec2(240.,64.)+.4);
  vec3 cc=mix(vec3(.17,.01,.025),vec3(.56,.07,.085),clamp(a.b*.8+(a.g-.5),0.,1.));cc=mix(cc,vec3(.93,.73,.66),(smoothstep(.70,.86,f1.r)+smoothstep(.70,.86,f2.r))*.38);
  float ed=clD+(a.g-.5)*7.;vec3 nc=normalize(vec3(vec2(a.b-ax.b,-(a.b-ay.b))*1.5-g*smoothstep(12.,0.,ed)*.6,1.));col=mix(col,lit(cc,nc,.5,30.),smoothstep(-aa,aa*2.,ed)*smoothstep(0.,1.,l)*uClot);}
 vec2 vq=(P-vec2(450.,285.))/vec2(620.,400.);col*=1.-.50*smoothstep(.35,1.25,dot(vq,vq));
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(1.04)),1.);}`;
let ART=null;
function artGL(){if(ART!==null)return ART;try{
 const r=new THREE.WebGLRenderer({canvas:document.createElement('canvas'),antialias:false,alpha:false});if(!r.capabilities.isWebGL2)throw 0;
 const w=276,h=151,md=new Float32Array(w*h*4),N=G1.N;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const x=-100+i*4,y=-20+j*4,k=(j*w+i)*4;let t=(x+60)/1020;const cy=t=>286+13*Math.sin(t*Math.PI*1.4-.6),dy=t=>13*Math.PI*1.4*Math.cos(t*Math.PI*1.4-.6);
  for(let n=0;n<4;n++)t=(x+60+(y-cy(t))*dy(t)/1020)/1020;const L=Math.hypot(1020,dy(t)),ex=x-(-60+1020*t),ey=y-cy(t);md[k]=t;md[k+1]=(ex*dy(t)-ey*1020)/L;
  let bd=1e9,bi=0,bf=0;for(let q=0;q<N-1;q++){const ax=G1.x[q],ay=G1.y[q],bx=G1.x[q+1]-ax,by=G1.y[q+1]-ay,f=clamp(((x-ax)*bx+(y-ay)*by)/(bx*bx+by*by),0,1),d=(x-ax-bx*f)**2+(y-ay-by*f)**2;if(d<bd){bd=d;bi=q;bf=f}}
  md[k+2]=(bi+bf)/(N-1);const sg=(bi===0&&bf===0)||(bi===N-2&&bf===1)?1:(x-G1.x[bi])*G1.nx[bi]+(y-G1.y[bi])*G1.ny[bi];md[k+3]=Math.sign(sg||1)*Math.sqrt(bd)}
 const ft=(d,w,h)=>{const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.FloatType);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t};
 const bdD=new Float32Array(260*2*4),bT=ft(bdD,260,2),U={uOff:{value:new THREE.Vector2()},uSc:{value:1},uHpx:{value:1},uBr:{value:0},uKind:{value:0},uClot:{value:0},uT:{value:0},uPul:{value:0},uDye:{value:new THREE.Vector3()},uMap:{value:ft(md,w,h)},uB:{value:bT},uDet:{value:detTex()}};
 const sc=new THREE.Scene(),cam=new THREE.Camera(),mat=new THREE.ShaderMaterial({uniforms:U,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:ART_FS,depthTest:false,depthWrite:false});const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);mesh.frustumCulled=false;sc.add(mesh);
 r.compile(sc,cam);r.render(sc,cam);const pr=r.info.programs[0];if(pr&&pr.diagnostics&&!pr.diagnostics.runnable)throw 1;
 ART={cv:r.domElement,draw(g,L,B0,B1,time,dye){const m=g.getTransform(),W=g.canvas.width,H=g.canvas.height;const c=r.domElement;if(c.width<W||c.height<H)r.setSize(Math.max(c.width,W),Math.max(c.height,H),false);r.setViewport(0,0,W,H);
  U.uOff.value.set(m.e,m.f);U.uSc.value=m.a;U.uHpx.value=H;U.uBr.value=B1?1:0;U.uKind.value=L.kind==='cto'?1:0;U.uClot.value=L.clot>0?sm(0,.25,L.clot):0;U.uT.value=time%1000;dye?U.uDye.value.set(...dye):U.uDye.value.set(0,0,0);U.uPul.value=beatCurve(time*1.2);
  for(let i=0;i<260;i++){bdD[i*4]=B0.oT[i];bdD[i*4+1]=B0.oB[i];bdD[i*4+2]=B0.cl[i];if(B1){const j=Math.round(i/259*(G1.N-1)),k=(260+i)*4;bdD[k]=B1.oT[j];bdD[k+1]=B1.oB[j]}}bT.needsUpdate=true;
  r.render(sc,cam);g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(c,0,c.height-H,W,H,0,0,W,H);g.restore()}};
}catch(e){console.warn('Lit artery unavailable, using the drawn one',e);ART=false}return ART}
/* red cells: a biconcave disc, lit, seen from 12 angles, in focus and slightly out of focus */
const RB=[];
function cellSprites(){if(RB.length)return;const N=56,nA=12;
 const sd=(x,y,z)=>{const r=Math.hypot(x,y),t=.10+.155*Math.pow(Math.min(r/.72,1.2),2)*(1.0-.42*Math.pow(Math.min(r/.92,1),6)),q=Math.hypot(Math.max(r-.72,0),Math.max(Math.abs(z)-t*.55,0));return r<.72?Math.max((Math.abs(z)-t)*.75,r-.95):q-.2};
 for(let a=0;a<nA;a++){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),im=g.createImageData(N,N),th=a/(nA-1)*1.45,ct=Math.cos(th),st=Math.sin(th),f=(X,Y,Z)=>sd(X,Y*ct+Z*st,-Y*st+Z*ct);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const X=(i+.5)/N*2.1-1.05,Y=(j+.5)/N*2.1-1.05;let Z=1.1,d=1,mn=9;for(let k=0;k<26&&Z>-1.1;k++){d=f(X,Y,Z);mn=Math.min(mn,d);if(d<.008)break;Z-=d*.85}
   const o=(j*N+i)*4,al=d<.012?1:clamp(1-mn/.035,0,1);if(al<=0)continue;const e=.02;let nx=f(X+e,Y,Z)-f(X-e,Y,Z),ny=f(X,Y+e,Z)-f(X,Y-e,Z),nz=f(X,Y,Z+e)-f(X,Y,Z-e);const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
   const df=Math.max(-.42*nx-.72*ny+.55*nz,0),sp=Math.pow(Math.max(-.24*nx-.41*ny+.88*nz,0),34)*.55,fr=Math.pow(1-clamp(nz,0,1),2.2)*.5,k=.34+.80*df;
   im.data[o]=clamp((214*k)+255*sp+120*fr,0,255);im.data[o+1]=clamp(30*k+225*sp+34*fr,0,255);im.data[o+2]=clamp(34*k+215*sp+34*fr,0,255);im.data[o+3]=al*255}
  g.putImageData(im,0,0);const soft=document.createElement('canvas');soft.width=soft.height=N;const h=soft.getContext('2d');h.filter='blur(1.6px) brightness(.62)';h.drawImage(c,0,0);RB.push([c,soft])}}

/* ---------- artery renderer ---------- */
const soften=(p,n=5)=>{for(let q=0;q<n;q++){const c=p.map(v=>v.slice());for(let i=1;i<p.length-1;i++)for(let k=0;k<2;k++)p[i][k]=c[i][k]*.4+(c[i-1][k]+c[i+1][k])*.3}return p};
function drawArtery(g,S,t,time,inst){
 const L=S.L,br=!!S.br,B0=bounds(G0,R0,L,false),B1=br?bounds(G1,R1,L,true):null,GL=artGL(),W=wallCache[br?1:0]||buildWalls(br);
 if(GL){if(g.canvas.width>300)GL.draw(g,L,B0,B1,time,S.dye)}else g.drawImage(W.img,0,0,DW,DH);

 // natural bypass channels around a closed artery
 const CA=pt(G0,idx(G0,.17),R0*.55),CB=pt(G0,idx(G0,.85),R0*.55),CP1=[CA[0]+90,CA[1]-235],CP2=[CB[0]-90,CB[1]-235];
 const collAt=u=>bez(CA,CP1,CP2,CB,u);
 if(S.coll>0){g.save();if(GL){g.beginPath();g.rect(-100,-20,1100,620);for(let i=0;i<G0.N;i++){const[x,y]=pt(G0,i,R0-1);i?g.lineTo(x,y):g.moveTo(x,y)}for(let i=G0.N-1;i>=0;i--)g.lineTo(...pt(G0,i,-R0));g.closePath();g.clip('evenodd')}g.globalAlpha=clamp(S.coll,0,1);const path=()=>{g.beginPath();for(let k=0;k<=60;k++){const[x,y]=collAt(k/60);k?g.lineTo(x,y):g.moveTo(x,y)}};
  path();g.lineCap='round';g.strokeStyle='rgba(70,14,10,.35)';g.lineWidth=26;g.stroke();
  path();g.strokeStyle='#e8b8a6';g.lineWidth=19;g.stroke();path();g.strokeStyle='#b9474f';g.lineWidth=12;g.stroke();path();g.strokeStyle='#5c0c13';g.lineWidth=8;g.stroke();if(GL){g.save();g.translate(-1.6,-2.6);path();g.strokeStyle='rgba(255,236,226,.5)';g.lineWidth=2.2;g.stroke();g.translate(3.6,9.2);path();g.strokeStyle='rgba(60,8,10,.28)';g.lineWidth=3;g.stroke();g.restore()}
  for(let k=0;k<7;k++){const u=(time*.06+k/7)%1,[x,y]=collAt(u);g.drawImage(RB[(k*3)%10][0],x-4.2,y-4.2,8.4,8.4)}
  g.restore()}
 const tool=S.tool||{},bal=tool.bal;
 if(bal){const i0=idx(G0,bal.s0),i1=idx(G0,bal.s1);if(bal.inf>.55&&!bal.fail)for(let i=i0;i<=i1;i++)B0.eff[i]=0}
 inst.flow={B0,B1,br,flow:S.flow??1};
 if(S.dust!=null&&!RM&&t<.98){for(let k=0;k<3;k++)inst.dust.push({s:S.dust+.012+Math.random()*.012,u:Math.random()*2-1,a:.75+Math.random()*.25})}
 const plaque=(G,B,R,cl)=>{
  const kind=L.kind||'lipid';
  for(const sg of[1,-1]){const th=sg>0?B.tT:B.tB;let i0=-1,i1=-1;for(let i=0;i<G.N;i++)if(th[i]>.6){if(i0<0)i0=i;i1=i}
   if(i0<0)continue;band(g,G,()=>sg*R,i=>sg>0?B.oT[i]:B.oB[i],i0,i1);
   const mid=Math.round((i0+i1)/2),[cx,cy]=pt(G,mid,0),gr=g.createLinearGradient(cx+G.nx[mid]*sg*R,cy+G.ny[mid]*sg*R,cx,cy);
   if(kind==='cto'){gr.addColorStop(0,'#c49c93');gr.addColorStop(1,'#ead7cf')}else{gr.addColorStop(0,'#d69b3c');gr.addColorStop(.6,'#ecc56c');gr.addColorStop(1,'#f6e2a4')}
   g.fillStyle=gr;g.fill();
   g.save();g.clip();
   if(kind==='cto'){g.strokeStyle='rgba(150,100,95,.35)';g.lineWidth=1;for(let k=1;k<8;k++){line(g,G,i=>sg*(R-th[i]*k/8)+Math.sin(i*.6+k)*1.5,i0,i1);g.stroke()}}
   let mx=i0;for(let i=i0;i<=i1;i++)if(th[i]>th[mx])mx=i;const[px,py]=pt(G,mx,sg*(R-th[mx]*.42));const rr=g.createRadialGradient(px,py,0,px,py,Math.max(th[mx]*.9,4));
   rr.addColorStop(0,kind==='cto'?'rgba(190,150,140,.5)':'rgba(214,128,42,.55)');rr.addColorStop(1,'rgba(214,128,42,0)');g.fillStyle=rr;g.fillRect(px-200,py-200,400,400);g.restore();
   line(g,G,i=>sg>0?B.oT[i]:B.oB[i],i0,i1);g.strokeStyle=kind==='cto'?'rgba(250,240,236,.8)':'rgba(250,240,222,.9)';g.lineWidth=2.6;g.stroke()}
  };
 const lumen=(G,B,R)=>{band(g,G,i=>B.oT[i],i=>B.oB[i]);const m=Math.round(G.N/2),[cx,cy]=pt(G,m,0),gr=g.createLinearGradient(cx+G.nx[m]*R,cy+G.ny[m]*R,cx-G.nx[m]*R,cy-G.ny[m]*R);
  gr.addColorStop(0,'#931b24');gr.addColorStop(.5,'#5c0b11');gr.addColorStop(1,'#7e141c');g.fillStyle=gr;g.fill();
  for(const sg of[1,-1]){line(g,G,i=>sg>0?B.oT[i]:B.oB[i]);g.strokeStyle='rgba(255,190,190,.32)';g.lineWidth=1.6;g.stroke()}};
 if(!GL){plaque(G0,B0,R0);if(br)plaque(G1,B1,R1);
 lumen(G0,B0,R0);if(br)lumen(G1,B1,R1)}
 // calcium
 if(L.calc){const cr=inst.crys[L.seed]||(inst.crys[L.seed]=crystals(L.seed));
  for(const c of cr){if(c.k>L.calc)continue;const s=lerp(L.s0+.04,L.s1-.03,c.u);if(L.kind==='cto'&&s>L.s0+.08&&s<L.s1-.1&&c.k>.35)continue;
   const i=idx(G0,s),th=c.side>0?B0.tT[i]:B0.tB[i];if(th<4)continue;
   let a=1;if(L.front!=null)a=sm(L.front-.005,L.front+.03,s);if(a<=0)continue;
   const[x,y]=pt(G0,i,c.side*(R0-th*c.d)),sc=Math.min(1,th/(c.sz*2.4));
   g.save();g.globalAlpha=a;g.translate(x,y);g.rotate(c.rot);g.scale(sc,sc);g.beginPath();c.pts.forEach(([a1,b1],k)=>k?g.lineTo(a1,b1):g.moveTo(a1,b1));g.closePath();
   g.save();g.rotate(-c.rot);g.translate(1.2,2.6);g.rotate(c.rot);g.fillStyle='rgba(70,30,8,.42)';g.fill();g.restore();g.fillStyle='#b9ad93';g.fill();
   {const n=c.pts.length,ax=(c.cr[0]-.5)*c.sz*.5,ay=(c.cr[1]-.5)*c.sz*.5;for(let k=0;k<n;k++){const p=c.pts[k],q=c.pts[(k+1)%n],an=Math.atan2(p[1]+q[1],p[0]+q[0])+c.rot,li=clamp(.62+.40*Math.cos(an+2.1),0,1);
     g.fillStyle=`rgb(${Math.round(lerp(128,255,li))},${Math.round(lerp(114,250,li))},${Math.round(lerp(90,236,li))})`;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.lineTo(q[0]*.42+ax,q[1]*.42+ay);g.lineTo(p[0]*.42+ax,p[1]*.42+ay);g.closePath();g.fill()}
    g.beginPath();c.pts.forEach((p,k)=>k?g.lineTo(p[0]*.44+ax,p[1]*.44+ay):g.moveTo(p[0]*.44+ax,p[1]*.44+ay));g.closePath();g.fillStyle='#f3ecda';g.fill()}
   if(L.crack){g.strokeStyle=`rgba(80,70,60,${L.crack})`;g.lineWidth=1.3;g.beginPath();g.moveTo(-c.sz,(c.cr[0]-.5)*c.sz);g.lineTo(c.sz*(c.cr[1]-.5)*.6,0);g.lineTo(c.sz,(c.cr[2]-.5)*c.sz);g.stroke()}
   g.restore();c._p=[x,y]}}
 // rupture + clot
 if(L.rupture){let mx=idx(G0,L.s0);for(let i=idx(G0,L.s0);i<=idx(G0,L.s1);i++)if(B0.tT[i]>B0.tT[mx])mx=i;const a=pt(G0,mx-3,B0.oT[mx-3]),b=pt(G0,mx+3,B0.oT[mx+3]),c=pt(G0,mx,B0.oT[mx]+B0.tT[mx]*.45*L.rupture);
  g.fillStyle='#5a0a10';g.beginPath();g.moveTo(...a);g.lineTo(...c);g.lineTo(...b);g.closePath();g.fill()}
 // blood cells: three depths, tumbling
 for(const p of inst.parts){const G=p.b?G1:G0,B=p.b?B1:B0;if(!G||!B)continue;const f=clamp(p.s,0,1)*(G.N-1),i=Math.min(Math.floor(f),G.N-2),fr=f-i,w=lerp(B.w[i],B.w[i+1],fr),m=lerp(B.oT[i]+B.oB[i],B.oT[i+1]+B.oB[i+1],fr)/2,h=Math.max(w/2-9,0),o=m+p.u*h;
  const x=lerp(G.x[i]+G.nx[i]*o,G.x[i+1]+G.nx[i+1]*o,fr),y=lerp(G.y[i]+G.ny[i]*o,G.y[i+1]+G.ny[i+1]*o,fr),an=Math.atan2(-G.nx[i],G.ny[i])+Math.sin(p.ph*.6)*.7,ti=Math.abs(((p.ph*.23+p.sp*9)%2)-1),k=RB[Math.round(ti*11)],z=11.5*(p.z<.98?p.z*.8:p.z*1.08)*Math.min(1,.45+w/90);
  const c=Math.cos(an),n=Math.sin(an);g.save();g.transform(c,n,-n,c,x,y);g.drawImage(k[p.z<.98?1:0],-z,-z,z*2,z*2);g.restore()}
 for(const d of inst.dust){const i=idx(G0,d.s),m=(B0.oT[i]+B0.oB[i])/2,[x,y]=pt(G0,i,m+d.u*Math.max(B0.w[i]/2-4,0));g.fillStyle=`rgba(255,250,240,${d.a})`;g.beginPath();g.arc(x,y,1.9,0,TAU);g.fill()}
 if(L.clot>0&&!GL){const i0=idx(G0,L.c0),i1=idx(G0,L.c1);
  band(g,G0,i=>{const m=(B0.oT[i]+B0.oB[i])/2;return m+B0.w[i]*B0.cl[i]/2+.5},i=>{const m=(B0.oT[i]+B0.oB[i])/2;return m-B0.w[i]*B0.cl[i]/2-.5},i0,i1);
  const[cx,cy]=pt(G0,Math.round((i0+i1)/2),0),gr=g.createRadialGradient(cx,cy,4,cx,cy,90);gr.addColorStop(0,'#4a070d');gr.addColorStop(.6,'#7a1019');gr.addColorStop(1,'#9b1d26');g.fillStyle=gr;g.globalAlpha=sm(0,.25,L.clot);g.fill();g.globalAlpha=1;
  g.save();g.clip();const r=rng(21);g.strokeStyle='rgba(250,215,210,.55)';g.lineWidth=1;
  for(let k=0;k<40;k++){const i=Math.floor(lerp(i0,i1,r())),[x,y]=pt(G0,i,lerp(B0.oB[i],B0.oT[i],r()));g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*60,y+(r()-.5)*50);g.stroke()}
  for(let k=0;k<26;k++){const i=Math.floor(lerp(i0,i1,r())),[x,y]=pt(G0,i,lerp(B0.oB[i],B0.oT[i],r()));g.save();g.translate(x,y);g.rotate(r()*TAU);g.globalAlpha=.85;g.drawImage(rbc,-8,-5,16,10);g.restore()}g.restore()}
 if(S.dye){const[a,b,al0]=S.dye,al=GL?al0*.22:al0,i0=idx(G0,a),i1=idx(G0,b);if(i1>i0+2){band(g,G0,i=>B0.oT[i]-1,i=>B0.oB[i]+1,i0,i1);const[x0,y0]=pt(G0,i0,0),[x1,y1]=pt(G0,i1,0),gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,`rgba(236,241,248,${al*.15})`);gr.addColorStop(.2,`rgba(240,244,250,${al*.88})`);gr.addColorStop(.8,`rgba(240,244,250,${al*.88})`);gr.addColorStop(1,'rgba(240,244,250,0)');g.fillStyle=gr;g.fill()}}
 // stent
 const cA=new Float32Array(G0.N),cS=new Float32Array(G0.N+1);for(let i=0;i<G0.N;i++)cS[i+1]=cS[i]+(B0.oT[i]+B0.oB[i])/2;for(let i=0;i<G0.N;i++){const a=Math.max(0,i-9),b=Math.min(G0.N,i+10);cA[i]=(cS[b]-cS[a])/(b-a)}
 const cen=i=>cA[i],half=i=>B0.w[i]/2;
 if(tool.stent){const st=tool.stent,i0=idx(G0,st.s0),i1=idx(G0,st.s1),rad=i=>Math.max(lerp(9,half(i)-1.5,st.exp),6);
  const st0=5,cols=Math.max(2,Math.round((i1-i0)/st0/2)*2),K=12,P3=(c,k)=>{const zig=((k+c)%2)?st0*.95:0,f=clamp(i0+c*st0+zig,i0,i1),i=Math.round(f),a=k/K*TAU,o=cen(i)+Math.cos(a)*rad(i);const[x,y]=pt(G0,i,o);return[x,y,Math.sin(a)]};
  g.save();g.lineJoin=g.lineCap='round';
  for(const front of[0,1]){for(const pass of front?[0,1,2]:[0,1]){g.beginPath();for(let c=0;c<cols;c++)for(let k=0;k<K;k++){const a=P3(c,k),b=P3(c,k+1);if((a[2]+b[2]>=0)===!!front){g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1])}if(c<cols-2&&!(c%2)&&k%4===(c>>1)%4&&(a[2]>=0)===!!front){const d=P3(c+2,k);g.moveTo(a[0],a[1]);g.lineTo(d[0],d[1])}}
   if(pass===2){g.translate(-.5,-.7);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=.8}else{g.strokeStyle=pass?(front?'#b4c0cc':'rgba(134,140,152,.75)'):(front?'rgba(28,14,18,.62)':'rgba(30,6,10,.5)');g.lineWidth=pass?(front?2.3:1.6):(front?4:3)}g.stroke()}}
  g.restore()}
 // catheter shaft + wire (wire first: devices ride over it)
 const shaft=(s,wd,s0=0)=>{const i1=idx(G0,s),i0=idx(G0,s0);if(i1<=i0)return;line(g,G0,cen,i0,i1);g.lineCap='butt';g.strokeStyle='rgba(60,74,90,.55)';g.lineWidth=wd+2.4;g.stroke();g.strokeStyle='rgba(190,202,216,.82)';g.lineWidth=wd;g.stroke();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=Math.max(1,wd*.28);g.stroke()};
 const wireDraw=(i0,i1,dir)=>{line(g,G0,cen,i0,i1);g.lineCap='round';g.strokeStyle='rgba(18,22,28,.7)';g.lineWidth=3.6;g.stroke();g.strokeStyle='#b9c4cf';g.lineWidth=2.1;g.stroke();g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=.7;g.stroke()};
 const coil=(x,y,an,len,bk)=>{g.save();g.translate(x,y);g.rotate(an);g.beginPath();g.moveTo(-len,0);if(bk>0){g.bezierCurveTo(8,-6,14,-46*bk,-20*bk,-50*bk);g.quadraticCurveTo(-46*bk,-50*bk,-40*bk,-24*bk)}else g.quadraticCurveTo(-3,0,7,-7);
  g.lineCap='round';g.strokeStyle='rgba(18,22,28,.75)';g.lineWidth=4.2;g.stroke();g.strokeStyle='#cfd7df';g.lineWidth=2.6;g.stroke();g.setLineDash([1.6,1.8]);g.strokeStyle='rgba(60,70,82,.85)';g.lineWidth=2.6;g.stroke();g.setLineDash([]);g.restore()};
 if(tool.wire!=null){const iw=idx(G0,tool.wire);wireDraw(0,Math.max(0,iw-8));const[tx,ty]=pt(G0,iw,cen(iw)),an=Math.atan2(-G0.nx[iw],G0.ny[iw]);coil(tx,ty,an,24,tool.buckle||0)}
 if(bal){const i0=idx(G0,bal.s0),i1=idx(G0,bal.s1),cone=12;shaft(bal.s0,5.5);
  const rb=i=>{const tp=sm(i0,i0+cone,i)*sm(i1,i1-cone,i);const tgt=lerp(3.5,R0*.92,bal.inf)*tp+3*(1-tp);return Math.max(3,Math.min(tgt,half(i)-1))};
  line(g,G0,cen,i0-4,i1+6);g.strokeStyle='rgba(70,84,98,.85)';g.lineWidth=3;g.stroke();
  band(g,G0,i=>cen(i)+rb(i),i=>cen(i)-rb(i),i0,i1);const im=Math.round((i0+i1)/2),[cx,cy]=pt(G0,im,cen(im)),R=rb(im)||4,gr=g.createLinearGradient(cx,cy-R,cx,cy+R);
  const tint=bal.ivl?'200,226,248':'226,236,246';gr.addColorStop(0,`rgba(${tint},.55)`);gr.addColorStop(.3,`rgba(${tint},.82)`);gr.addColorStop(.7,`rgba(${tint},.7)`);gr.addColorStop(1,`rgba(120,150,180,.6)`);g.fillStyle=gr;g.fill();g.strokeStyle='rgba(90,120,150,.85)';g.lineWidth=1.1;g.stroke();
  if(bal.inf<.25){g.save();g.clip();g.strokeStyle='rgba(90,120,150,.55)';g.lineWidth=1;for(let i=i0+3;i<i1-3;i+=6){const a=pt(G0,i,cen(i)+rb(i)),b=pt(G0,i+5,cen(i+5)-rb(i+5));g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke()}g.restore()}
  else{g.save();g.lineCap='round';g.filter='blur(2px)';line(g,G0,i=>cen(i)+rb(i)*.62,i0+cone+2,i1-cone-2);g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(2,R*.14);g.stroke();g.filter='none';line(g,G0,i=>cen(i)+rb(i)*.70,i0+cone+5,i1-cone-7);g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1.6;g.stroke();line(g,G0,i=>cen(i)-rb(i)*.78,i0+cone,i1-cone);g.strokeStyle='rgba(255,215,205,.35)';g.lineWidth=2.4;g.stroke();g.restore()}
  for(const i of[i0+cone,i1-cone]){line(g,G0,cen,i-2,i+2);g.strokeStyle='#1f262e';g.lineWidth=5;g.stroke()}
  if(bal.ivl){const em=[.33,.67].map(f=>Math.round(lerp(i0+cone,i1-cone,f)));for(const i of em){line(g,G0,cen,i-3,i+3);g.strokeStyle='#8b96a2';g.lineWidth=5.5;g.stroke();g.strokeStyle='#e6ebf0';g.lineWidth=2;g.stroke()}
   if(bal.on){g.save();g.clip(W.outer);for(const i of em){const[x,y]=pt(G0,i,cen(i)),fl=(time*12)%1;for(let k=0;k<3;k++){const f=(time*1.6+k/3)%1;g.strokeStyle=`rgba(190,230,255,${(1-f)*.7})`;g.lineWidth=1.6+(1-f)*1.4;g.beginPath();g.arc(x,y,6+f*(R0+W0)*1.05,0,TAU);g.stroke()}
    if(fl<.25){const q=g.createRadialGradient(x,y,0,x,y,10);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(1,'rgba(150,215,255,0)');g.fillStyle=q;g.beginPath();g.arc(x,y,10,0,TAU);g.fill()}}g.restore()}}}
 if(tool.cath!=null&&tool.cath>0)shaft(tool.cath,9);
 const dev=tool.dev;
 if(dev){const s=dev.s,i=idx(G0,s),[x,y]=pt(G0,i,cen(i)),an=Math.atan2(-G0.nx[i],G0.ny[i]);
  if(dev.type==='burr'){shaft(s-.012,6.5);line(g,G0,cen,0,i);g.setLineDash([2,2]);g.strokeStyle=dev.spin?'rgba(80,90,100,.75)':'rgba(80,90,100,.9)';g.lineDashOffset=dev.spin?-time*60:0;g.lineWidth=2.2;g.stroke();g.setLineDash([]);g.lineDashOffset=0}
  else if(dev.type==='orb'){shaft(s-.03,6);line(g,G0,cen,0,Math.min(G0.N-1,i+12));g.strokeStyle='#6b7682';g.lineWidth=2.2;g.stroke()}
  else if(dev.type==='ivus'){shaft(s,3.6)}
  else shaft(s,R0*.42);
  g.save();g.translate(x,y);g.rotate(an);
  if(dev.type==='ivus'){const hh=(R0+W0)*.95;g.fillStyle='rgba(200,225,245,.16)';g.fillRect(-1.5,-hh,3,hh*2);const a=time*9,ly=Math.sin(a)*hh;g.strokeStyle='rgba(205,246,255,.9)';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.lineTo(0,ly);g.stroke();
   for(const yy of[-R0,R0]){g.fillStyle=`rgba(230,245,255,${.35+.35*Math.abs(Math.sin(a))})`;g.fillRect(-2,yy-3,4,6)}
   let gr=g.createLinearGradient(-8,0,8,0);gr.addColorStop(0,'#59626d');gr.addColorStop(.5,'#cfd7df');gr.addColorStop(1,'#59626d');g.fillStyle=gr;g.fillRect(-8,-3.5,16,7);g.fillStyle='#1f262e';g.fillRect(8,-2,8,4)}
  else if(dev.type==='orb'){const hl=Math.max(half(i)-R0*.2,4),oy=dev.spin?Math.sin(time*26)*hl*.92:0;g.setLineDash([3,5]);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=1;g.beginPath();g.ellipse(0,0,R0*.18,hl,0,0,TAU);g.stroke();g.setLineDash([]);
   g.strokeStyle='#6b7682';g.lineWidth=2.4;g.beginPath();g.moveTo(-R0*.3,0);g.quadraticCurveTo(-R0*.1,oy*.6,0,oy);g.quadraticCurveTo(R0*.1,oy*.6,R0*.3,0);g.stroke();
   let gr=g.createLinearGradient(0,oy-R0*.14,0,oy+R0*.14);gr.addColorStop(0,'#e9eef2');gr.addColorStop(.5,'#8e99a5');gr.addColorStop(1,'#4f5a66');g.fillStyle=gr;g.beginPath();g.roundRect(-R0*.13,oy-R0*.13,R0*.26,R0*.26,4);g.fill();
   const r=rng(8);for(let k=0;k<26;k++){const xx=(r()-.5)*R0*.24,yy=oy+(r()-.5)*R0*.24;g.fillStyle=r()<.5?'rgba(255,255,255,.95)':'rgba(40,46,54,.6)';g.fillRect(xx-.8,yy-.8,1.6,1.6)}}
  else if(dev.type==='burr'){const rx=R0*.34,ry=R0*.24;let gr=g.createLinearGradient(0,-ry,0,ry);gr.addColorStop(0,'#f3f6f9');gr.addColorStop(.45,'#b5bfc9');gr.addColorStop(1,'#56616d');g.fillStyle=gr;g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.fill();
   g.save();g.beginPath();g.ellipse(0,0,rx,ry,0,-Math.PI/2,Math.PI/2);g.closePath();g.clip();g.fillStyle='rgba(70,78,88,.45)';g.fillRect(0,-ry,rx,ry*2);const r=rng(5);for(let k=0;k<44;k++){const a=r()*Math.PI-Math.PI/2+time*(dev.spin?18:0),rr=Math.sqrt(r());const xx=Math.cos(a)*rx*rr,yy=Math.sin(a)*ry*rr;if(xx<0)continue;g.fillStyle=r()<.6?'rgba(255,255,255,.95)':'rgba(30,34,40,.8)';g.fillRect(xx-.9,yy-.9,1.8,1.8)}g.restore();
   g.strokeStyle='rgba(40,48,58,.5)';g.lineWidth=1;g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU);g.stroke();
   if(dev.spin){g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=1;for(let k=0;k<3;k++){const a=time*30+k*2.1;g.beginPath();g.ellipse(0,0,rx+3,ry+3,0,a,a+.7);g.stroke()}}}
  else if(dev.type==='laser'){const wd=R0*.42;g.fillStyle='#1f262e';g.fillRect(-14,-wd/2-1,5,wd+2);g.fillStyle='rgba(60,74,90,.9)';g.fillRect(-1.5,-wd/2,3,wd);
   for(let k=0;k<9;k++){const yy=-wd/2+2+k*(wd-4)/8;if(Math.abs(yy)<3)continue;g.fillStyle=dev.on?'#e8fbff':'#9fe3f5';g.beginPath();g.arc(1.5,yy,1.3,0,TAU);g.fill()}
   if(dev.on){const ph=(time*8)%1;g.fillStyle=`rgba(235,252,255,${(1-ph)*.9})`;g.fillRect(1,-wd/2,2.5,wd);const br=R0*.36*Math.sin(Math.min(ph,.6)/.6*Math.PI);if(br>0){g.fillStyle='rgba(235,245,255,.35)';g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=1;g.beginPath();g.ellipse(4+br*.7,0,br*.75,br,0,0,TAU);g.fill();g.stroke()}
    const r=rng(Math.floor(time*8));for(let k=0;k<6;k++){g.fillStyle='rgba(255,240,230,.75)';g.fillRect(6+r()*R0*.5,(r()-.5)*wd,1.6,1.6)}}}
  else if(dev.type==='asp'){const wd=R0*.42;g.fillStyle='rgba(190,202,216,.9)';g.beginPath();g.moveTo(-10,-wd/2);g.lineTo(4,-wd/2);g.lineTo(-4,wd/2);g.lineTo(-10,wd/2);g.closePath();g.fill();g.fillStyle='#2b0508';g.beginPath();g.moveTo(3,-wd/2+2);g.lineTo(-3,wd/2-2);g.lineTo(-6,wd/2-2);g.lineTo(0,-wd/2+2);g.closePath();g.fill();
   if(L.clot>.04&&L.clot<.96){for(let k=0;k<8;k++){const f=(time*.9+k/8)%1,dx=lerp(R0*1.1,2,f),dy=Math.sin(k*2.3)*(1-f)*R0*.4;g.fillStyle=`rgba(90,10,18,${.9*(1-f*.5)})`;g.beginPath();g.arc(dx,dy,1.5+3*(1-f),0,TAU);g.fill()}}}
  g.restore()}


 if(tool.sub!=null&&tool.sub>0){const se=lerp(.05,.93,clamp(tool.sub,0,1)),pts=[];
  for(let k=0;k<=96;k++){const ss=lerp(.05,se,k/96),i=idx(G0,ss),b=sm(.26,.34,ss)*(1-sm(.68,.76,ss));pts.push(pt(G0,i,lerp(cen(i),R0+W0*.32,b)))}
  g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(18,22,28,.7)';g.lineWidth=3.6;g.stroke();g.strokeStyle='#b9c4cf';g.lineWidth=2.1;g.stroke();
  const a=pts[pts.length-1];g.fillStyle='#2b333c';g.beginPath();g.arc(a[0],a[1],3.2,0,TAU);g.fill();inst._sub=a}else inst._sub=null;
 if(tool.retroC!=null&&tool.retroC>0){const u=clamp(tool.retroC,0,1),cut=.68,pts=[];
  const ua=Math.min(u,cut)/cut;for(let k=0;k<=50;k++)pts.push(collAt(ua*k/50));
  if(u>cut){const f=(u-cut)/(1-cut),sa=.85,sb=lerp(.85,.6,f);for(let k=0;k<=30;k++){const ss=lerp(sa,sb,k/30),i=idx(G0,ss);pts.push(pt(G0,i,cen(i)))}}
  soften(pts,14);g.beginPath();pts.forEach(([x,y],k)=>k?g.lineTo(x,y):g.moveTo(x,y));g.lineCap='round';g.lineJoin='round';g.strokeStyle='rgba(18,22,28,.7)';g.lineWidth=3.6;g.stroke();g.strokeStyle='#b9c4cf';g.lineWidth=2.1;g.stroke();
  const a=pts[pts.length-1],b=pts[Math.max(0,pts.length-4)];g.fillStyle='#2b333c';g.beginPath();g.arc(a[0],a[1],3.2,0,TAU);g.fill();inst._retro=a;inst._coll=collAt(.5)}
 else{inst._retro=null;inst._coll=collAt(.5)}
 if(tool.retro!=null){const ir=idx(G0,tool.retro);wireDraw(Math.min(G0.N-1,ir+8),G0.N-1);const[tx,ty]=pt(G0,ir,cen(ir)),an=Math.atan2(-G0.nx[ir],G0.ny[ir])+Math.PI;coil(tx,ty,an,24,0)}
 // labels
 const P2={};if(tool.retro!=null){const i=idx(G0,Math.min(.9,tool.retro+.06));P2.retro=pt(G0,i,cen(i))}
 const pk=(sg)=>{const th=sg>0?B0.tT:B0.tB;let mx=0;for(let i=0;i<G0.N;i++)if(th[i]>th[mx])mx=i;return pt(G0,mx,sg*(R0-th[mx]*.5))};
 P2.plaque=pk(1);P2.plaqueB=pk(-1);
 const cr=inst.crys[L.seed];if(cr){const vis=cr.filter(c=>c._p&&c.k<=(L.calc||0));const c=vis.find(c=>c.side>0)||vis[0];P2.calc=c?c._p:P2.plaque;cr.forEach(c=>c._p=null)}
 const ic=idx(G0,(L.s0+L.s1)/2);P2.occl=pt(G0,ic,cen(ic));
 if(L.clot)P2.clot=pt(G0,idx(G0,(L.c0+L.c1)/2),cen(idx(G0,(L.c0+L.c1)/2)));
 if(bal){const i=idx(G0,(bal.s0+bal.s1)/2);P2.balloon=pt(G0,i,cen(i)+Math.min(half(i)-1,R0*.9*bal.inf)*.6);P2.ivl=pt(G0,idx(G0,lerp(bal.s0,bal.s1,.7)),0)}
 if(tool.stent){const i=idx(G0,(tool.stent.s0+tool.stent.s1)/2);P2.stent=pt(G0,i,cen(i)+half(i)-2)}
 if(tool.wire!=null){const i=idx(G0,Math.min(tool.wire,.9));P2.wire=pt(G0,i,cen(i))}
 if(dev){const i=idx(G0,dev.s);P2.dev=pt(G0,i,cen(i))}
 if(br){P2.branch=pt(G1,idx(G1,.22),0)}
 P2.down=pt(G0,idx(G0,.84),0);if(inst._coll)P2.coll=inst._coll;if(inst._sub)P2.sub=inst._sub;if(inst._retro)P2.retro=inst._retro;if(tool.cath!=null&&tool.cath>0){const i=idx(G0,tool.cath);P2.cath=pt(G0,i,cen(i))}
 for(const[key,text,dir,from]of S.labels||[]){const q=P2[key];if(q)label(g,q[0],q[1],text,dir,sm(from??.08,(from??.08)+.12,t))}
 // heart inset
 if(S.inset&&inst.inset){const w=104,h=120,x=DW-w-16,y=16;g.save();g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.roundRect(x,y,w,h,14);g.fill();g.drawImage(inst.inset,x+4,y+4,w-8,h-8);
  const[u,v]=inst.insetPts[S.inset],mx=x+4+u*(w-8),my=y+4+v*(h-8),f=(time*.9)%1;g.strokeStyle=`rgba(229,65,75,${1-f})`;g.lineWidth=2;g.beginPath();g.arc(mx,my,4+f*10,0,TAU);g.stroke();g.fillStyle='#E5414B';g.beginPath();g.arc(mx,my,3.5,0,TAU);g.fill();g.restore()}
}

/* particle sim */
function initParts(inst){inst.parts=[];const r=rng(13);for(let i=0;i<260;i++)inst.parts.push({s:r(),u:r()*2-1,ph:r()*TAU,z:.85+r()*.3,sp:.85+r()*.3,br:r()<.42,b:0});inst.parts.sort((a,b)=>a.z-b.z);inst.dust=[]}
function stepParts(inst,dt){const F=inst.flow;if(!F)return;const{B0,B1,br}=F;inst.clk=(inst.clk||0)+dt;const pu=.85+.9*beatCurve(inst.clk*1.2),fl=F.flow*pu;
 for(const p of inst.parts){const G=p.b?G1:G0,B=p.b?B1:B0;if(!B){p.b=0;continue}const i=idx(G,p.s),R=p.b?R1:R0;
  if(B.eff[i]<9){p.s=Math.random()*.2;p.b=0;continue}const w=Math.max(B.eff[i],8),v=.12*fl*p.sp*clamp(Math.sqrt(2*R/w),.8,2.4)*(1.18-.3*p.u*p.u);let ns=p.s+v*dt;const j=idx(G,ns+.012);
  if(B.eff[j]<10||B.eff[idx(G,ns)]<10){ns=Math.random()<dt*1.2?Math.random()*p.s:p.s;p.u+=(Math.random()-.5)*.04}else p.u+=(Math.random()-.5)*.02;
  p.u=clamp(p.u,-1,1);p.ph+=dt*(1.5+v*12);
  if(!p.b&&br&&p.br&&p.s<TJ&&ns>=TJ){p.b=1;ns=0.01}
  if(ns>1){ns-=1;p.b=0;p.u=Math.random()*2-1}p.s=ns}
 const d=inst.dust;for(const q of d){const i=idx(G0,q.s);q.s+=dt*.28*clamp(Math.sqrt(2*R0/Math.max(B0.eff[i],8)),.8,2);q.a-=dt*.25}inst.dust=d.filter(q=>q.a>0&&q.s<1)}
function settle(inst,S){if(S.v!=='art')return;const c=document.createElement('canvas').getContext('2d');drawArtery(c,S.f(0),0,0,inst);for(let k=0;k<420;k++)stepParts(inst,1/60)}


/* ---------- stories: conditions and tools ---------- */
const H=o=>({v:'heart',...o}),A=o=>({v:'art',...o});
const L_CALC={s0:.34,s1:.66,fT:.43,fB:.32,kind:'calc',calc:1,seed:3};
const L_RING={s0:.33,s1:.67,fT:.4,fB:.4,kind:'calc',calc:1,seed:6};
const L_CTO={s0:.32,s1:.68,fT:.62,fB:.55,kind:'cto',calc:.55,seed:7};
const L_LM={s0:.22,s1:.55,fT:.38,fB:.34,kind:'calc',calc:.85,seed:11,br:{fT:.12,fB:.06}};
const L_MI={s0:.38,s1:.62,fT:.36,fB:.24,kind:'lipid',calc:.12,seed:5,c0:.4,c1:.63,rupture:1,clot:1};
const L_SOFT={s0:.38,s1:.62,fT:.4,fB:.3,kind:'lipid',calc:.25,seed:9};
const HEALTHY={cam:{o:'over'},les:'calc'};
const healthy=(cap,d,o={})=>H({t:o.title||'A healthy heart',d:d||'Three coronary arteries run over the surface of the heart and feed its muscle with blood.',cap:cap||'Blood pulses through the coronary arteries.',f:t=>({cam:{o:'over'},labels:[['art','Coronary arteries','right',.15]]})});
const effect=(k,cap,d,o={})=>H({t:o.title||'What it does to you',d,cap,f:t=>({les:k,cam:{o:'terr',k,d:o.d},blk:1,isch:(o.amt||.85)*sm(.05,.6,t),labels:[['terr',o.lab||'Muscle short of blood','right',.45]]})});
const result=(k,cap,d,o={})=>H({t:o.title||'Blood flow returns',d,cap,dur:o.dur||6500,f:t=>({les:k,cam:{o:'terr',k,d:o.d},stent:1,isch:(o.from||.85)*(1-sm(.05,.65,t)),labels:[['les','Stent in place','up',.15],['terr',o.lab||'Blood flow restored','right',.55]]})});
const balStent=(L,s0,s1,t)=>{const inf=t<.72?sm(.06,.5,t):1-sm(.72,.92,t),op=sm(.06,.5,t);return{L:{...L,open:op},tool:{wire:.96,bal:t<.95?{s0,s1,inf}:null,stent:{s0:s0+.01,s1:s1-.01,exp:op}},labels:[['stent','Stent','up',.45]]}};
const tri=t=>1-Math.abs(1-2*t);
/* opening shot: the heart turns to the artery this story is about */
const where=(k,name,cap,d,o={})=>H({t:o.title||'Where it happens',d,cap,f:t=>({les:k,cam:{o:'near',k,d:o.d||6.2},marker:t>.22,labels:[['les',name,o.dir||'right',.3]]})});

const CONDS=[
{steps:[
 where('cto','Right artery','The right artery feeds the lower wall.','The right coronary artery runs around the heart to its lower wall. In this example, it has been closed for months.'),
 A({t:'The artery closes',d:'Plaque fills the artery until no blood can pass. Past the block, the artery runs empty.',cap:'No blood gets past the block.',dur:7000,f:t=>({inset:'cto',L:{...L_CTO,grow:ease(sm(0,.6,t)),calc:L_CTO.calc*sm(.3,.9,t)},labels:[['occl','Fully blocked','up',.55]]})}),
 effect('cto','The lower wall runs short of blood.','Tiredness and breathlessness on effort are common. Some people feel little, because small natural bypass vessels grow around the block.',{amt:.75,title:'What you may feel'}),
 A({t:'Why wires get stuck',d:'Each end of the block has a hard cap. An ordinary wire bends back instead of going through.',cap:'An ordinary wire buckles at the cap.',dur:6500,f:t=>({inset:'cto',L:L_CTO,tool:{wire:Math.min(.04+sm(0,.45,t)*.4,.375),buckle:sm(.45,.85,t)},labels:[['wire','Wire bends at the cap','up',.55]]})}),
 A({t:'A second way in',d:'Natural bypass channels have grown around the block. A wire can travel through one of them to the far end, then work back into the block until it meets the first wire.',cap:'A wire goes round, through a natural bypass.',dur:9000,f:t=>({inset:'cto',L:L_CTO,coll:sm(0,.18,t),tool:{wire:.36,retroC:sm(.18,.96,t)},labels:t<.55?[['coll','Natural bypass channel','up',.12]]:[['retro','Wire from the far side','down',.62]]})}),
 A({t:'Cross it, open it',d:'With a wire across, a balloon widens the channel and a stent holds it open. LASER or calcium tools are used first if the block is very hard.',cap:'Balloon, then stent, across the old block.',dur:7500,f:t=>({inset:'cto',coll:1-sm(0,.35,t),...balStent({...L_CTO,res:.12},.31,.69,t)})}),
 result('cto','The lower wall gets blood again.','How much better you feel depends on how much of that muscle is still alive. Tests before the procedure help answer that.',{from:.75})
]},
{steps:[
 where('calc','Front artery','The front artery feeds the front wall.','The left anterior descending artery runs down the front of the heart, and feeds more muscle than any other artery.'),
 A({t:'Calcium builds up',d:'Fatty plaque collects in the artery wall over many years, then hardens as calcium settles into it.',cap:'Plaque narrows the artery, then calcifies.',dur:6500,f:t=>({inset:'calc',L:{...L_CALC,grow:ease(sm(0,.7,t)),calc:sm(.3,.95,t)},labels:[['plaque','Plaque','up',.2],['calc','Calcium','down',.6]]})}),
 effect('calc','The front wall gets less blood.','Chest tightness or breathlessness when you walk fast or climb stairs, easing with rest.',{title:'What you may feel'}),
 A({t:'Why a balloon is not enough',d:'Calcium does not stretch. A stent placed without preparing it first may not open fully.',cap:'The balloon pinches where the calcium is.',dur:6500,f:t=>{const inf=t<.78?sm(.15,.6,t):1-sm(.78,.95,t);return{inset:'calc',L:{...L_CALC,open:.08*inf},tool:{wire:.96,bal:{s0:.36,s1:.64,inf,fail:1}},labels:[['balloon','Pinched by calcium','up',.5]]}}}),
 A({t:'See it, then crack it',d:'An ultrasound probe inside the artery shows how thick the calcium is. Here, a lithotripsy balloon sends sound pulses through it, cracking it so the artery can stretch.',cap:'Imaging first, then pulses crack the calcium.',dur:9000,f:t=>t<.42?{inset:'calc',L:L_CALC,tool:{wire:.96,dev:{type:'ivus',s:lerp(.78,.24,sm(.02,.4,t))}},labels:[['dev','Ultrasound probe','down',.06]]}:{inset:'calc',L:{...L_CALC,crack:sm(.55,.95,t)},tool:{wire:.96,bal:{s0:.36,s1:.64,inf:.5*sm(.42,.5,t),ivl:1,on:t>.5?1:0}},labels:[['calc','Calcium cracks','down',.62]]}}),
 A({t:'Now the stent opens fully',d:'With the calcium cracked, a balloon presses the stent firmly against the wall.',cap:'The stent opens to full size.',dur:7000,f:t=>balStent({...L_CALC,crack:1},.35,.65,t)}),
 result('calc','Blood reaches the front wall again.','The grey area fills back in as blood returns. You take blood thinners for a while after any stent.')
]},
{steps:[
 where('lm','Left main artery','The left main splits in two.','The left main artery is short. It divides into the two arteries that feed most of the left side of the heart.'),
 A({t:'Narrowing at the fork',d:'Plaque and calcium build up right where the left main artery divides.',cap:'Plaque builds right at the fork.',dur:6500,f:t=>({br:1,inset:'lm',L:{...L_LM,grow:ease(sm(0,.7,t)),calc:L_LM.calc*sm(.3,.95,t)},labels:[['plaque','Plaque and calcium','up',.3],['branch','Side branch','down',.5]]})}),
 effect('lm','Most of the left side depends on it.','A tight left main can starve a large part of the heart at once. For some people bypass surgery is the better choice, and we decide that together with the heart team.',{amt:.7,lab:'Large area at risk',d:6.2,title:'Why it matters'}),
 A({t:'Why the fork is tricky',d:'Pushing the main artery open can shift plaque across and pinch the side branch. Hard calcium can also spring back once the balloon is let down.',cap:'The branch gets pinched, then the calcium recoils.',dur:7500,f:t=>{const inf=t<.62?sm(.12,.5,t):1-sm(.62,.82,t),pin=sm(.2,.5,t)*(1-.55*sm(.65,.9,t));return{br:1,inset:'lm',L:{...L_LM,open:.85*inf+.1*sm(.6,.9,t)*(1-inf),br:{fT:lerp(.12,.42,pin),fB:lerp(.06,.3,pin)}},tool:{wire:.96,bal:{s0:.2,s1:.55,inf}},labels:t<.6?[['branch','Side branch pinched','down',.3]]:[['plaque','Calcium springs back','up',.7]]}}}),
 A({t:'Sand the calcium first',d:'A diamond-tipped burr, spinning very fast, sands the calcium into particles smaller than red blood cells, which the blood carries away.',cap:'The white specks are sanded calcium.',dur:7500,f:t=>{const s=lerp(.2,.6,sm(.05,.92,t));return{br:1,inset:'lm',L:{...L_LM,front:s,keep:.4},tool:{wire:.96,dev:{type:'burr',s,spin:1}},dust:t<.92?s:null,labels:[['dev','Diamond burr','up',.15]]}}}),
 A({t:'Stent, with the branch kept open',d:'Imaging from inside the artery guides where the stent sits, so both branches stay open.',cap:'Main artery stented, branch still open.',dur:7000,f:t=>({br:1,inset:'lm',...balStent({...L_LM,front:1,keep:.4,br:{fT:.03,fB:.02}},.2,.58,t),labels:[['stent','Stent','up',.5],['branch','Branch open','down',.75]]})}),
 result('lm','The left side gets full flow again.','Imaging at the end checks that the stent is fully open and the branch is clear.',{from:.7})
]},
{steps:[
 healthy('The heart’s own arteries.','To see inside them, an angiogram uses X-ray dye.',{title:'Seeing the arteries'}),
 A({t:'Dye shows the artery',d:'For an angiogram, X-ray dye is injected into the artery so its inside shows up on the screen.',cap:'Dye fills the artery on the X-ray.',dur:6000,f:t=>({inset:'calc',L:L_SOFT,dye:[0,lerp(.02,1.05,sm(.05,.75,t)),1],labels:[['plaque','Narrowing','up',.6]]})}),
 A({t:'Why kidneys matter',d:'The dye leaves the body through the kidneys. When the kidneys already work poorly, too much dye can strain them further.',cap:'The dye washes on toward the kidneys.',dur:6000,f:t=>({inset:'calc',L:L_SOFT,dye:[lerp(0,1.05,sm(.1,.85,t)),1.05,1-.4*sm(.5,1,t)],labels:[['down','On its way to the kidneys','down',.3]]})}),
 A({t:'Ultrasound instead of dye',d:'A tiny ultrasound probe inside the artery measures the blockage and the stent size, without extra dye.',cap:'Ultrasound maps the artery from inside.',dur:7000,f:t=>({inset:'calc',L:L_SOFT,tool:{wire:.96,dev:{type:'ivus',s:lerp(.78,.24,sm(.05,.95,t))}},labels:[['dev','Ultrasound probe','down',.15]]})}),
 A({t:'Less dye, same result',d:'The stent is sized from the ultrasound, so only small puffs of dye are needed to check it.',cap:'Stented, with only a small puff of dye.',dur:7500,f:t=>({inset:'calc',...balStent(L_SOFT,.37,.63,Math.min(1,t/.8)),dye:t>.8?[lerp(-.15,.62,sm(.8,1,t)),lerp(.12,1.02,sm(.8,1,t)),.5*(1-sm(.94,1,t))]:null,labels:[['stent','Stent','up',.5]]})}),
 result('calc','Treated, with the kidneys protected.','I plan the procedure with your kidney doctor, and check kidney function before and after.')
]},
{steps:[
 healthy('A strong beat, every beat.','A healthy heart squeezes firmly and sends blood to the whole body.',{title:'A healthy heart'}),
 H({t:'The muscle weakens',d:'Past heart attacks or other disease can leave the muscle weak, so each beat pushes out less blood.',cap:'Each beat gets weaker.',dur:6000,f:t=>({cam:{o:'over'},beat:lerp(1,.3,sm(.1,.8,t)),desat:.55*sm(.1,.8,t),rate:lerp(1.2,1.55,t),labels:[['lv','Weak heart muscle','right',.45]]})}),
 A({t:'Why treatment is risky',d:'While a balloon is open, blood stops flowing past it for a few seconds. A weak heart may not cope with that pause.',cap:'Flow stops while the balloon is open.',dur:6500,f:t=>{const inf=sm(.15,.5,t);return{inset:'calc',flow:.6,L:{...L_SOFT,open:inf*.9},tool:{wire:.96,bal:{s0:.37,s1:.63,inf}},labels:[['down','Flow pauses','down',.55]]}}}),
 H({t:'Measure before deciding',d:'Pumping strength alone does not decide. Pressures measured inside the heart show how much reserve it has, and whether support is needed.',cap:'Pressures inside the heart guide the plan.',f:t=>({cam:{o:'over'},beat:.3,desat:.5,rate:1.5,labels:[['lv','Pressures measured here','right',.25]]})}),
 H({t:'Support when it is needed',d:'If the reserve is low, a pump shares the heart’s work during the procedure. If it is good, we go ahead without one, with support ready in the room.',cap:'When reserve is low, a pump shares the work.',dur:6500,f:t=>({cut:1,cam:{o:'imp'},beat:.3,desat:.4,rate:1.4,imp:{p:sm(.05,.8,t),flow:sm(.8,1,t)},labels:[['imp','Impella pump','left',.6]]})}),
 A({t:'The blockage is treated',d:'With the heart supported, the blockage is opened with a balloon and stent, without rushing.',cap:'Stenting while the pump shares the work.',dur:7000,f:t=>({inset:'calc',...balStent(L_SOFT,.37,.63,t)})}),
 H({t:'Stronger afterwards',d:'The pump comes out at the end. Muscle that was short of blood but still alive can pump better over the following weeks.',cap:'Over weeks, the beat can grow stronger.',dur:6500,f:t=>({cam:{o:'over'},beat:lerp(.4,.8,sm(.1,.9,t)),desat:lerp(.35,.1,t),rate:lerp(1.35,1.2,t),labels:[['lv','Pumping improves','right',.4]]})})
]},
{steps:[
 where('mi','Front artery','A partly narrowed front artery.','Most heart attacks start in an artery that was only partly narrowed, often without warning.'),
 A({t:'A plaque cracks',d:'A soft plaque splits open. The body forms a clot over the crack, and the clot blocks the artery.',cap:'A clot forms on the cracked plaque.',dur:7000,f:t=>({inset:'mi',L:{...L_MI,rupture:sm(0,.25,t),clot:sm(.25,.85,t)},labels:t<.5?[['plaque','Plaque cracks','up',.08]]:[['clot','Clot blocks the artery','up',.55]]})}),
 effect('mi','The muscle past the clot gets no blood.','Chest pain or pressure, sweating, breathlessness. Call 108 at once.',{amt:.9,lab:'Muscle without blood',title:'What you feel'}),
 H({t:'Why every minute counts',d:'Muscle that goes without blood for too long dies and does not grow back. The sooner the artery opens, the more muscle is saved.',cap:'The darkened area is muscle being lost.',dur:6000,f:t=>({les:'mi',cam:{o:'terr',k:'mi'},blk:1,isch:.9,dead:.75*sm(.05,.9,t),spread:lerp(1,1.15,t),labels:[['terr','Muscle being lost','right',.35]]})}),
 A({t:'Clear the clot',d:'In an emergency procedure through the wrist, a thin catheter draws the clot out of the artery.',cap:'The clot is drawn out.',dur:7500,f:t=>({inset:'mi',L:{...L_MI,clot:1-sm(.2,.85,t)},tool:{wire:.96,dev:{type:'asp',s:lerp(.28,.5,sm(.05,.7,t))}},labels:[['dev','Clot being removed','down',.25]]})}),
 A({t:'A stent holds it open',d:'A balloon opens a stent across the cracked plaque, so the artery stays open.',cap:'Stent in, blood flowing.',dur:7000,f:t=>balStent({...L_MI,clot:0},.37,.63,t)}),
 result('mi','Muscle saved by opening it fast.','The sooner the artery opens, the more muscle recovers. Medicines and cardiac rehab then help protect the heart.',{from:.9})
]}];

const TOOLS=[
{steps:[
 A({t:'Calcium at the fork',d:'Heavy calcium sits where the left main artery splits.',cap:'Calcium on both walls, at the fork.',f:t=>({br:1,inset:'lm',L:L_LM,labels:[['calc','Heavy calcium','up',.15]]})}),
 A({t:'Wire, then burr',d:'A fine wire crosses the blockage. A diamond-coated burr, about the size of a grain of rice, follows it.',cap:'The burr travels along the wire.',dur:6000,f:t=>({br:1,inset:'lm',L:L_LM,tool:{wire:.04+.92*sm(0,.5,t),dev:t>.45?{type:'burr',s:lerp(.03,.2,sm(.45,1,t))}:null},labels:[['wire','Guide wire','up',.12],['dev','Diamond burr','down',.7]]})}),
 A({t:'The burr sands it away',d:'The burr spins very fast and cuts at its front, sanding calcium into particles smaller than red blood cells, which the blood carries away. Cutting at the front suits blockages at an artery’s opening and sharp bends.',cap:'The white specks are sanded calcium.',dur:7000,f:t=>{const s=lerp(.2,.6,sm(.05,.92,t));return{br:1,inset:'lm',L:{...L_LM,front:s,keep:.4},tool:{wire:.96,dev:{type:'burr',s,spin:1}},dust:t<.92?s:null,labels:[['dev','Burr spins','up',.15]]}}}),
 A({t:'Stent goes in',d:'Imaging from inside the artery guides where the stent sits, so the side branch stays open.',cap:'Main artery stented, branch clear.',dur:6000,f:t=>({br:1,...balStent({...L_LM,front:1,keep:.4,br:{fT:.03,fB:.02}},.2,.58,t)})}),
 result('lm','The left side gets full flow again.','Imaging at the end of the procedure checks that the stent is fully open.',{from:.7})
]},
{steps:[
 A({t:'Calcium all around',d:'Thick calcium lines the artery wall all the way round.',cap:'A ring of calcium narrows the artery.',f:t=>({inset:'calc',L:L_RING,labels:[['calc','Calcium ring','down',.15]]})}),
 A({t:'Wire, then crown',d:'A fine wire crosses the blockage. A small diamond-coated crown, set off-centre on its shaft, follows it.',cap:'The crown travels along the wire.',dur:6000,f:t=>({inset:'calc',L:L_RING,tool:{wire:.04+.92*sm(0,.5,t),dev:t>.45?{type:'orb',s:lerp(.03,.3,sm(.45,1,t))}:null},labels:[['wire','Guide wire','up',.12],['dev','Diamond crown','down',.7]]})}),
 A({t:'It sands as it orbits',d:'Spinning fast, the crown swings out against the wall and sands calcium on the way in and on the way back. Slower passes sand more.',cap:'The crown sweeps both walls.',dur:7500,f:t=>{const u=tri(sm(.04,.96,t)),s=lerp(.3,.69,u),fr=t<.5?s:.69;return{inset:'calc',L:{...L_RING,front:fr,keep:.5},tool:{wire:.96,dev:{type:'orb',s,spin:1}},dust:s,labels:[['dev','Crown orbits','up',.15]]}}}),
 A({t:'Stent goes in',d:'With the calcium thinned, the artery can stretch, and a balloon opens the stent against the wall.',cap:'The stent opens to full size.',dur:6000,f:t=>balStent({...L_RING,front:1,keep:.5},.33,.67,t)}),
 result('calc','Blood reaches the front wall again.','The grey area fills back in as blood returns. You take blood thinners for a while after any stent.')
]},
{steps:[
 A({t:'A closed artery',d:'The artery is completely shut, and the tissue inside is hard and fibrous.',cap:'Nothing flows past the block.',f:t=>({inset:'cto',L:L_CTO,labels:[['occl','Fully blocked','up',.15]]})}),
 A({t:'Wire through, laser behind',d:'A wire threads a path through the block. The LASER catheter follows it, and it does not need a special wire.',cap:'The wire is across; the catheter follows.',dur:6500,f:t=>({inset:'cto',L:L_CTO,tool:{wire:.04+.92*sm(0,.6,t),dev:t>.55?{type:'laser',s:lerp(.05,.31,sm(.55,1,t))}:null},labels:[['wire','Guide wire','up',.15],['dev','LASER catheter','down',.7]]})}),
 A({t:'Light clears a channel',d:'Short pulses of laser light break down the tissue as the catheter moves forward. It also clears narrowing inside an old stent.',cap:'Each pulse clears a little more.',dur:7000,f:t=>{const s=lerp(.31,.7,sm(.05,.95,t));return{inset:'cto',L:{...L_CTO,front:s,keep:.42},tool:{wire:.96,dev:{type:'laser',s,on:t<.95}},labels:[['dev','LASER pulses','down',.15]]}}}),
 A({t:'Stent goes in',d:'The laser opens enough of a path for a balloon and other tools. A balloon widens the channel and opens a stent to hold it.',cap:'The new channel, held open.',dur:6000,f:t=>balStent({...L_CTO,front:1,keep:.42,res:.12},.31,.69,t)}),
 result('cto','The lower wall gets blood again.','How much better you feel depends on how much of that muscle is still alive. Tests before the procedure help answer that.',{from:.75})
]},
{steps:[
 A({t:'Calcium in the wall',d:'Hard calcium narrows the artery and will not stretch under a normal balloon.',cap:'A calcified narrowing.',f:t=>({inset:'calc',L:L_CALC,labels:[['calc','Hard calcium','down',.15]]})}),
 A({t:'Wire, then balloon',d:'Through the wrist, a fine wire reaches the blockage. The lithotripsy balloon slides in along it.',cap:'The balloon travels along the wire.',dur:6000,f:t=>{const off=lerp(-.5,0,sm(.45,1,t));return{inset:'calc',L:L_CALC,tool:{wire:.04+.92*sm(0,.45,t),bal:t>.42?{s0:.36+off,s1:.64+off,inf:0,ivl:1}:null},labels:[['wire','Guide wire','up',.12],['balloon','Lithotripsy balloon','up',.7]]}}}),
 A({t:'Pulses crack the calcium',d:'Emitters inside the balloon send sound pulses through the wall. The pulses crack hard calcium and pass through soft tissue. For very thick calcium it can follow atherectomy.',cap:'Each pulse adds cracks.',dur:7000,f:t=>({inset:'calc',L:{...L_CALC,crack:sm(.15,.9,t)},tool:{wire:.96,bal:{s0:.36,s1:.64,inf:.5,ivl:1,on:1}},labels:[['calc','Calcium cracks','down',.45]]})}),
 A({t:'Stent goes in',d:'With the calcium cracked, the artery can stretch. A balloon opens the stent against the wall.',cap:'The stent opens to full size.',dur:6000,f:t=>balStent({...L_CALC,crack:1},.35,.65,t)}),
 result('calc','Blood reaches the front wall again.','The grey area fills back in as blood returns. You take blood thinners for a while after any stent.')
]},
{steps:[
 H({t:'A heart that needs help',d:'A weak heart, or one in shock, can struggle to keep up blood pressure and flow to its own arteries.',cap:'A weak heart, struggling to keep up.',f:t=>({cam:{o:'over'},beat:.3,desat:.5,rate:1.5,labels:[['lv','Weak heart muscle','right',.15]]})}),
 H({t:'Into the main artery',d:'Through the groin, a long thin balloon is guided up into the aorta, the main artery in the chest.',cap:'The balloon rises into the aorta.',dur:6000,f:t=>({cam:{o:'iabp'},xray:1,iabp:{p:sm(.05,.85,t),on:0},beat:.3,desat:.5,rate:1.5,labels:[['iabp','Balloon pump','left',.7]]})}),
 H({t:'It fills as the heart relaxes',d:'It fills each time the heart relaxes, pushing blood into the heart’s own arteries, and empties just before the next beat, so the heart pumps against less pressure.',cap:'In with every relax, out before every beat.',dur:7000,f:t=>({cam:{o:'iabp'},xray:1,iabp:{p:1,on:1},beat:.35,desat:lerp(.5,.35,t),rate:1.35,labels:[['iabp','Fills between beats','left',.2]]})}),
 H({t:'A modest boost',d:'It adds about 0.3 to 0.5 litres of flow a minute. It is the simplest support, and is often kept ready in the room as a back-up.',cap:'Simple support, often kept on standby.',f:t=>({cam:{o:'iabp'},xray:1,iabp:{p:1,on:1},beat:.4,desat:.35,rate:1.3,labels:[['iabp','About 0.3 to 0.5 litres a minute','left',.15]]})}),
 H({t:'It comes out',d:'Once the heart copes, the balloon is removed and the groin is closed.',cap:'The balloon comes out once the heart copes.',f:t=>({cam:{o:'iabp'},xray:1,iabp:{p:1-sm(.15,.85,t),on:0},beat:.6,desat:.2,rate:1.2})})
]},
{steps:[
 H({t:'A heart that is too weak',d:'Impella helps most clearly in heart attacks with shock. In planned high-risk angioplasty, routine use has not been shown to help, so I decide case by case.',cap:'A weak, fast beat.',f:t=>({cam:{o:'over'},beat:.3,desat:.55,rate:1.55,labels:[['lv','Weak heart muscle','right',.15]]})}),
 H({t:'Placed across the valve',d:'Through the groin, a slim pump is guided up the aorta and across the aortic valve into the heart.',cap:'The pump crosses the aortic valve.',dur:6500,f:t=>({cut:1,cam:{o:'imp'},beat:.3,desat:.5,rate:1.55,imp:{p:sm(.05,.9,t),flow:0},labels:[['imp','Impella pump','left',.75]]})}),
 H({t:'It takes over part of the work',d:'The pump draws blood from inside the heart and pushes it into the aorta, about 1 to 5 litres a minute depending on the model.',cap:'Blood moves through the pump to the body.',dur:6500,f:t=>({cut:1,cam:{o:'imp'},beat:lerp(.3,.45,t),desat:lerp(.5,.3,t),rate:lerp(1.55,1.25,t),imp:{p:1,flow:sm(0,.2,t)},labels:[['ao','Blood out to the body','left',.3]]})}),
 A({t:'The blockage is treated',d:'With the pump running, the blockage is opened with a balloon and stent.',cap:'Stenting while the pump runs.',dur:6000,f:t=>({inset:'calc',...balStent(L_SOFT,.37,.63,t)})}),
 H({t:'The pump comes out',d:'Once the heart is coping on its own, the pump is removed, usually at the end of the procedure or within a few days.',cap:'The heart beats on its own again.',f:t=>({cut:1,cam:{o:'imp'},beat:.65,desat:.2,rate:1.25,imp:{p:1-sm(.15,.85,t),flow:1-sm(.05,.2,t)},labels:[['lv','Heart beats on its own','right',.7]]})})
]},
{steps:[
 H({t:'Heart and lungs failing',d:'In severe shock or after cardiac arrest, the heart, and sometimes the lungs, cannot keep the body supplied with oxygen.',cap:'Too little oxygen reaches the body.',f:t=>({cam:{o:'over'},beat:.22,desat:.65,rate:1.7,labels:[['lv','Failing heart','right',.15]]})}),
 H({t:'Two tubes, one circuit',d:'Through the groin, one tube draws blood from a large vein and another returns it to a large artery. Outside the body, a pump and an oxygenator sit between them.',cap:'Blood leaves through a vein and returns through an artery.',dur:6500,f:t=>({cam:{o:'over'},beat:.22,desat:.65,rate:1.7,ecmo:{p:sm(.05,.9,t),flow:0}})}),
 H({t:'Oxygen added outside the body',d:'The machine adds oxygen, removes carbon dioxide and pumps the blood back, about 3 to 7 litres a minute. It can do most of the work of both heart and lungs.',cap:'Dark blood out, oxygen-rich blood back.',dur:7000,f:t=>({cam:{o:'over'},beat:.25,desat:lerp(.65,.3,sm(.1,.8,t)),rate:lerp(1.7,1.35,t),ecmo:{p:1,flow:1}})}),
 H({t:'Planned as a team',d:'ECMO raises the pressure the heart pumps against, so it is sometimes paired with an Impella. It is for the sickest patients, and the heart team decides together.',cap:'Sometimes paired with an Impella.',dur:6500,f:t=>({cut:1,cam:{o:'imp'},beat:.3,desat:.3,rate:1.35,imp:{p:1,flow:1},ecmo:{p:1,flow:1}})}),
 H({t:'Weaned as they recover',d:'As the heart and lungs recover, support is turned down step by step and then removed.',cap:'Support turned down as the heart recovers.',f:t=>({cam:{o:'over'},beat:lerp(.35,.65,t),desat:.15,rate:1.25,ecmo:{p:1-sm(.25,.9,t),flow:1-sm(.1,.5,t)}})})
]}];

/* ---------- story player, driven by the site's scroll chapters ---------- */
const T_DIVE=2.6,T_FADE=[2.1,2.45],T_CUT=[2.4,3.25],T_RISE=2.5;
const ICO={play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',replay:'<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>'};
let H3D=null,INSET=null,READY=false;
const NOW=()=>performance.now();
const JS_BASE='/assets/js/';let meshAsked=false;
function askMesh(){if(meshAsked)return;meshAsked=true;const e=document.createElement('script');e.src=JS_BASE+'heart-mesh.js?v=57';e.onload=()=>PLAYERS.forEach(p=>p.wake&&p.wake());document.head.append(e)}
function ensure3D(){if(READY)return true;if(!window.HEART_MESH){askMesh();return false}try{buildH3();buildSprites();buildWalls(false);buildWalls(true);H3D=new Heart3D(document.createElement('canvas'));READY=true}catch(e){READY=false;console.warn('3D unavailable',e)}return READY}
function makeInset(cw,ch,d){if(INSET||!ensure3D())return;const H=H3D;H.size(cw,ch,d);H.cutCur=0;H.setPose(H.pose({o:'over'}));H.apply(HEALTHY,0,0);H.render();const src=H.r.domElement,c=document.createElement('canvas');c.width=240;c.height=280;const g=c.getContext('2d');
 const sw=src.width*.42,sh=sw*280/240,sx=src.width*.5-sw/2+src.width*.01,sy=src.height*.5-sh/2-src.height*.02;g.drawImage(src,sx,sy,sw,sh,0,0,240,280);const p={};
 for(const k in LES3){const[x,y]=H.proj(H.lesW(k).p);p[k]=[(x*src.width-sx)/sw,(y*src.height-sy)/sh]}INSET={c,p}}
const PLAYERS=[];
class Player{
 constructor(stage,txt,items){this.stage=stage;this.items=items;this.txt=txt;
  stage.insertAdjacentHTML('beforeend','<div class="sx-bars" aria-hidden="true"></div><p class="sx-badge" aria-hidden="true">Whole heart</p><div class="sx-cap" aria-live="polite"><p></p></div><button class="sx-ctl" type="button" aria-label="Pause"></button>');
  this.q=s=>stage.querySelector(s);this.cv=this.q('canvas');this.g=this.cv.getContext('2d');
  this.crys={};this.k=-1;this.i=0;this.p=0;this.vis=false;this.playing=!RM;this.ended=false;this.parts=[];this.dust=[];this.tr=null;this.hold=0;this.cutCur=0;
  this.arts=[...txt.querySelectorAll('article')];
  txt.addEventListener('click',e=>{const b=e.target.closest('.sx-nx');if(!b||this.k<0)return;if(b.hasAttribute('data-r'))this.restart();else{this.next();this.play()}});
  stage.addEventListener('click',e=>{if(e.target.closest('.sx-ctl'))return;const r=stage.getBoundingClientRect();(e.clientX-r.left)<r.width*.3?this.prev():this.next();this.play()});
  stage.tabIndex=0;stage.setAttribute('role','img');
  stage.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){this.next();e.preventDefault()}if(e.key==='ArrowLeft'){this.prev();e.preventDefault()}if(e.key===' '){this.toggle();e.preventDefault()}});
  this.q('.sx-ctl').addEventListener('click',()=>this.ended?this.restart():this.toggle());
  new ResizeObserver(()=>this.size()).observe(stage);
  new IntersectionObserver(es=>{this.vis=es[0].isIntersecting;if(this.vis)this.wake()},{threshold:.25}).observe(stage);
  PLAYERS.push(this)}
 wake(){if(!this.vis)return;this.last=NOW();this.size();const w=this.pend??0;if(w!==this.k)this.select(w)}
 size(){const r=this.stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));if(w===this.cw&&h===this.ch)return;this.cw=w;this.ch=h;this.d=d;this.cv.width=w*d;this.cv.height=h*d;this.lay=this.lay||document.createElement('canvas');this.lay.width=w*d;this.lay.height=h*d}
 snapInset(){makeInset(this.cw,this.ch,this.d);this.inset=INSET.c;this.insetPts=INSET.p}
 select(k){if(!this.items[k])return;this.pend=k;if(k===this.k||!this.vis)return;if(!ensure3D())return;this.size();if(!this.inset)this.snapInset();this.k=k;
  this.q('.sx-bars').innerHTML=this.items[k].steps.map(()=>'<span><i></i></span>').join('');
  initParts(this);this.ended=false;this.i=-1;this.lastHeart=HEALTHY;this.pose=H3D.pose({o:'over'});this.go(0,true);if(!RM)this.playing=true;this.ui()}
 get steps(){return this.items[this.k].steps}
 curPose(now){const a=this.anim;if(!a)return this.pose;const e=clamp((now-a.t0)/(a.dur*1000),0,1);const p=lerpPose(a.A,a.B,e,a.mode);if(e>=1){this.pose=a.B;this.anim=null}return p}
 go(i,first){if(this.k<0)return;const now=NOW(),old=first?null:this.steps[this.i],nw=this.steps[i],S0=nw.f(0),H=H3D;
  const cur=this.curPose(now);this.anim=null;this.tr=null;this.hold=0;
  if(nw.v==='heart'){const B=H.pose(S0.cam);
   if(RM||!old)this.pose=B;
   else if(old.v==='art'){const les=old.f(1).inset||'calc';const A=H.pose({o:'close',k:les});this.tr={type:'rise',t0:now,art:old,les};this.anim={A,B,t0:now+700,dur:1.9,mode:'rise'};this.pose=A;this.hold=now+1100}
   else this.anim={A:cur,B,t0:now,dur:1.6,mode:'cam'}}
  else{const les=S0.inset||'calc';
   if(!old||old.v==='heart'){if(old)this.lastHeart=old.f(1);
    if(RM)this.pose=H.pose({o:'close',k:les});
    else{const A=old?cur:H.pose({o:'over'});this.anim={A,B:H.pose({o:'close',k:les}),t0:now,dur:T_DIVE-.2,mode:'dive'};this.tr={type:'dive',t0:now,les,heart:old?this.lastHeart:HEALTHY};this.hold=now+T_CUT[1]*1000}}
   const ps=old&&old.v==='art'?old.f(1):null;if(!ps||!!ps.br!==!!S0.br){initParts(this);settle(this,nw)}}
  this.i=i;this.p=0;this.ended=false;
  const c=this.q('.sx-cap p');c.classList.add('out');clearTimeout(this.ct);this.ct=setTimeout(()=>{c.textContent=nw.cap;c.classList.remove('out')},first?0:220);
  this.stage.setAttribute('aria-label',`Step ${i+1} of ${this.steps.length}: ${nw.cap}`);
  this.q('.sx-badge').textContent=nw.v==='art'?'Inside the artery':(S0.cut?'Inside the heart':'Whole heart');
  const art=this.arts[this.k],nb=art&&art.querySelector('.sx-now');if(nb){nb.classList.add('out');clearTimeout(this.nt);this.nt=setTimeout(()=>{const nx=this.steps[i+1];nb.innerHTML=`<p class="sx-nt">${nw.t}</p><p class="sx-nd">${nw.d}</p>`+(nx?`<button type="button" class="sx-nx">Next: ${nx.t}<span aria-hidden="true">→</span></button>`:`<button type="button" class="sx-nx" data-r>Watch again<span aria-hidden="true">↺</span></button>`);nb.classList.remove('out')},first?0:200)}this.ui()}
 next(){if(this.k<0)return;if(this.i<this.steps.length-1)this.go(this.i+1);else{this.p=1;this.ended=true;this.ui()}}
 prev(){if(this.k<0)return;this.go(Math.max(0,this.i-1))}
 play(){if(RM)return;this.playing=true;this.ui()}
 toggle(){if(RM)return;this.playing=!this.playing;this.ui()}
 restart(){this.go(0);this.playing=!RM;this.ui()}
 ui(){const b=this.q('.sx-ctl');b.innerHTML=this.ended?ICO.replay:this.playing?ICO.pause:ICO.play;b.setAttribute('aria-label',this.ended?'Replay':this.playing?'Pause':'Play')}
 frame(now){
  const dt=Math.min((now-(this.last||now))/1000,.05);this.last=now;if(!this.vis||this.k<0||!this.stage.offsetParent)return;
  const step=this.steps[this.i],dur=step.dur||5200;
  if(this.playing&&!this.ended&&!RM&&now>=this.hold){this.p+=dt*1000/dur;if(this.p>=1){if(this.i<this.steps.length-1)this.go(this.i+1);else{this.p=1;this.ended=true;this.playing=false;this.ui()}}}
  const t=RM?1:clamp(this.p,0,1),time=RM?0:now/1000,e=this.tr?(now-this.tr.t0)/1000:0;
  if(this.tr&&((this.tr.type==='dive'&&e>T_CUT[1])||(this.tr.type==='rise'&&e>T_RISE+.2)))this.tr=null;
  this.q('.sx-bars').querySelectorAll('i').forEach((b,j)=>b.style.width=(j<this.i?100:j===this.i?t*100:0)+'%');
  const S=step.f(t),H=H3D,tr=this.tr;
  const g=this.g,cw=this.cv.width,ch=this.cv.height,sc=Math.min(cw/DW,ch/DH);LZ=clamp(640/this.cw,1,2.1);
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);
  const glOn=step.v==='heart'||(tr&&tr.type==='dive'&&e<T_FADE[1]+.05);
  if(glOn){const hs=step.v==='heart'?S:tr.heart;H.size(this.cw,this.ch,this.d);H.cutCur=this.cutCur;const P=this.curPose(now);H.setPose(this.cw<560&&P.dist>1?{...P,tg:P.tg.clone().add(V3(0,-.34*sm(1,5,P.dist),0)),dist:P.dist*lerp(1,1.2,sm(1,5,P.dist))}:P);H.apply(hs,time,dt);this.cutCur=H.cutCur;H.render();g.drawImage(H.r.domElement,0,0,cw,ch)}
  if(step.v==='art'){let a=1,rv=1;if(tr&&tr.type==='dive'){a=sm(T_FADE[0],T_FADE[1],e);rv=sm(T_CUT[0],T_CUT[1],e)}
   if(a>0)this.artLayer(g,{...S,reveal:rv},rv<1?0:t,time,a,sc);if(!RM)stepParts(this,dt)}
  else{let a=0,rv=1;if(tr&&tr.type==='rise'){rv=1-sm(0,.55,e);a=1-sm(.5,.8,e)}
   if(a>0){this.artLayer(g,{...tr.art.f(1),reveal:rv,labels:[]},1,time,a,sc);if(!RM)stepParts(this,dt)}
   g.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2);
   const la=tr&&tr.type==='rise'?sm(1.6,2.4,e):this.anim&&this.anim.mode==='cam'?sm(.75,1,(now-this.anim.t0)/(this.anim.dur*1000)):1;
   if(la>0)this.heartOverlay(g,S,t,time,la)}}
 artLayer(g,S,t,time,a,sc){const cw=this.cv.width,ch=this.cv.height,L=a>=.999?g:this.lay.getContext('2d');L.setTransform(1,0,0,1,0,0);if(L!==g)L.clearRect(0,0,cw,ch);L.fillStyle='#5a0f17';L.fillRect(0,0,cw,ch);L.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2);drawArtery(L,S,t,time,this);
  if(L!==g){g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(this.lay,0,0);g.globalAlpha=1}g.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2)}
 heartOverlay(g,S,t,time,la){const H=H3D,A=H.anchors(S),cw=this.cw,ch=this.ch,sc=Math.min(cw/DW,ch/DH),ox=(cw-DW*sc)/2,oy=(ch-DH*sc)/2;
  const toD=v=>{const[x,y,z]=H.proj(v);return[(x*cw-ox)/sc,(y*ch-oy)/sc,z]};
  if(S.ecmo)this.ecmo(g,S.ecmo,toD(A.ra),toD(A.arch),time,la);
  if(S.marker){const[x,y]=toD(A.les);for(let i=0;i<2;i++){const f=(time*.9+i*.5)%1;g.strokeStyle=`rgba(255,255,255,${(1-f)*.9*la})`;g.lineWidth=2.4;g.beginPath();g.arc(x,y,9+f*30,0,TAU);g.stroke()}}
  for(const[key,text,dir,from]of S.labels||[]){if(!A[key])continue;const[x,y]=toD(A[key]);label(g,x,y,text,dir,la*sm(from??.08,(from??.08)+.12,t))}}
 ecmo(g,E,ra,ao,time,la){const p=clamp(E.p,0,1);if(p<=0)return;const mw=150*Math.min(LZ,1.25),mh=104*Math.min(LZ,1.25),mx=DW-mw-26,my=DH*.36;
  const bz=(P0,P1,P2,P3,u)=>{const v=1-u;return[v*v*v*P0[0]+3*v*v*u*P1[0]+3*v*u*u*P2[0]+u*u*u*P3[0],v*v*v*P0[1]+3*v*v*u*P1[1]+3*v*u*u*P2[1]+u*u*u*P3[1]]};
  const ven=[[ra[0],ra[1]],[ra[0]-40,DH-20],[mx-150,DH-10],[mx,my+mh*.72]],art=[[mx,my+mh*.28],[mx-150,my-70],[ao[0]+90,ao[1]-120],[ao[0],ao[1]]];
  g.save();g.globalAlpha=la;
  for(const[pts,col]of[[ven,'#6d2e63'],[art,'#c8202d']]){g.beginPath();for(let k=0;k<=60;k++){const u=k/60*p,[x,y]=bz(...pts,u);k?g.lineTo(x,y):g.moveTo(x,y)}g.lineCap='round';g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=11;g.stroke();g.strokeStyle=col;g.lineWidth=7;g.stroke()}
  if(E.flow>0&&p>.98)for(const[pts,col]of[[ven,'#d9a6d0'],[art,'#ffd0d0']])for(let k=0;k<12;k++){const u=(time*.35+k/12)%1,[x,y]=bz(...pts,u);g.globalAlpha=la*E.flow;g.fillStyle=col;g.beginPath();g.arc(x,y,2.6,0,TAU);g.fill()}
  g.globalAlpha=la*sm(.55,.9,p);g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.roundRect(mx,my,mw,mh,16);g.fill();g.strokeStyle='rgba(14,39,66,.15)';g.lineWidth=1;g.stroke();
  const f=Math.min(LZ,1.25);g.fillStyle='#0E2742';g.font=`500 ${14*f}px Lexend, system-ui, sans-serif`;g.textAlign='left';g.textBaseline='top';g.fillText('ECMO',mx+14*f,my+11*f);
  g.font=`400 ${12*f}px Lexend, system-ui, sans-serif`;g.fillStyle='#4F5E72';
  const cx1=mx+34*f,cy1=my+62*f;g.strokeStyle='#2A5D9A';g.lineWidth=2;g.beginPath();g.arc(cx1,cy1,14*f,0,TAU);g.stroke();for(let k=0;k<3;k++){const a=time*6*E.flow+k*2.09;g.beginPath();g.moveTo(cx1,cy1);g.lineTo(cx1+Math.cos(a)*11*f,cy1+Math.sin(a)*11*f);g.stroke()}
  g.textAlign='center';g.fillText('Pump',cx1,cy1+18*f);const ox2=mx+mw-50*f;g.strokeStyle='#2A5D9A';g.strokeRect(ox2-16*f,cy1-14*f,32*f,28*f);for(let k=1;k<4;k++){g.beginPath();g.moveTo(ox2-16*f,cy1-14*f+k*7*f);g.lineTo(ox2+16*f,cy1-14*f+k*7*f);g.stroke()}g.fillText('Oxygen',ox2,cy1+18*f);
  g.restore()}
}
/* a looping, artery-only CTO sequence for small panels */
function MiniCTO(cv){const g=cv.getContext('2d'),inst={crys:{},parts:[],dust:[],inset:null};let vis=false,last=0,w=0,h=0;
 const seq=[[6000,t=>({L:{...L_CTO,grow:ease(sm(0,.55,t))}})],[6000,t=>({L:L_CTO,tool:{wire:.36,retro:lerp(.99,.6,sm(.05,.8,t))}})],[5000,t=>({L:{...L_CTO,front:lerp(.31,.7,sm(.05,.95,t)),keep:.42},tool:{wire:.96,dev:{type:'laser',s:lerp(.31,.7,sm(.05,.95,t)),on:t<.95}}})],[5000,t=>({L:{...L_CTO,front:1,keep:.42,res:.12,open:sm(.1,.6,t)},tool:{stent:{s0:.31,s1:.69,exp:sm(.1,.6,t)}}})]];
 const total=seq.reduce((a,b)=>a+b[0],0);
 const size=()=>{const r=cv.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);w=r.width;h=r.height;cv.width=Math.max(2,w*d);cv.height=Math.max(2,h*d)};
 new IntersectionObserver(es=>{vis=es[0].isIntersecting;if(vis){size();if(!inst.parts.length){buildSprites();initParts(inst);settle(inst,{v:'art',f:seq[0][1]})}}},{threshold:.1}).observe(cv);
 new ResizeObserver(size).observe(cv);
 return now=>{if(!vis||!cv.offsetParent||!cv.width)return;const dt=Math.min((now-(last||now))/1000,.05);last=now;let m=RM?total-1:now%total,k=0;while(m>seq[k][0]){m-=seq[k][0];k++}
  const t=m/seq[k][0],cw=cv.width,ch=cv.height,sc=Math.max(cw/DW,ch/DH);LZ=1;g.setTransform(1,0,0,1,0,0);g.fillStyle='#5a0f17';g.fillRect(0,0,cw,ch);g.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2);drawArtery(g,seq[k][1](t),t,RM?0:now/1000,inst);if(!RM)stepParts(inst,dt)}}

/* ---------- hero: the heart turns to each condition ---------- */
const HERO_ST={cto:{les:'cto',blk:1,isch:.35,cam:{o:'near',k:'cto',d:6.4},lab:['les','Right artery, fully blocked','left']},
 calc:{les:'calc',blk:1,cam:{o:'near',k:'calc',d:6.4},lab:['les','Calcium in the front artery','right']},
 lm:{les:'lm',blk:1,cam:{o:'near',k:'lm',d:6.6},lab:['les','Where the left main divides','right']},
 kid:{cam:{o:'over'},lab:['art','Planned with as little dye as possible','right']},
 risk:{cam:{o:'over'},beat:.45,desat:.3,rate:1.45,lab:['lv','A weak heart needs a careful plan','right']},
 mi:{les:'mi',blk:1,isch:.55,cam:{o:'terr',k:'mi',d:7},lab:['les','A clot in the front artery','right']}};
class Hero{
 constructor(stage,list){this.stage=stage;this.cv=stage.querySelector('canvas');this.g=this.cv.getContext('2d');this.links=[...list.querySelectorAll('a[data-hs]')];this.lis=this.links.map(a=>a.parentNode);this.k=0;this.vis=false;this.hold=false;this.cutCur=0;this.T=0;
  this.links.forEach((a,i)=>{a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){this.hold=true;this.set(i)}});a.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){this.hold=false;this.T=NOW()}});a.addEventListener('focus',()=>{this.hold=true;this.set(i)});a.addEventListener('blur',()=>{this.hold=false;this.T=NOW()})});
  new ResizeObserver(()=>this.size()).observe(stage);
  new IntersectionObserver(es=>{this.vis=es[0].isIntersecting;if(this.vis)this.wake()},{threshold:.15}).observe(stage);
  PLAYERS.push(this)}
 wake(){if(!this.vis)return;this.size();this.last=NOW();this.T=NOW();if(!this.pose&&ensure3D()){this.pose=H3D.pose(this.st().cam);this.set(0,true)}}
 st(){return HERO_ST[this.links[this.k].dataset.hs]}
 size(){const r=this.stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));if(w===this.cw&&h===this.ch)return;this.cw=w;this.ch=h;this.d=d;this.cv.width=w*d;this.cv.height=h*d}
 set(i,first){if(!READY)return;const now=NOW();const cur=this.anim?lerpPose(this.anim.A,this.anim.B,clamp((now-this.anim.t0)/(this.anim.dur*1000),0,1),'cam'):this.pose;this.k=i;this.T=now;
  this.lis.forEach((l,j)=>{l.classList.toggle('on',j===i);l.classList.remove('run')});const li=this.lis[i];if(!this.hold&&!RM){void li.offsetWidth;li.classList.add('run')}
  const B=H3D.pose(this.st().cam);if(first||RM){this.pose=B;this.anim=null}else{this.anim={A:cur,B,t0:now,dur:1.5};this.pose=B}}
 frame(now){const dt=Math.min((now-(this.last||now))/1000,.05);this.last=now;if(!this.vis||!this.stage.offsetParent||!READY||!this.pose)return;
  if(!this.hold&&!RM&&now-this.T>5200)this.set((this.k+1)%this.links.length);
  let P=this.pose,e=1;if(this.anim){e=clamp((now-this.anim.t0)/(this.anim.dur*1000),0,1);P=lerpPose(this.anim.A,this.anim.B,e,'cam');if(e>=1)this.anim=null}
  const S=this.st(),H=H3D,time=RM?0:now/1000,g=this.g,cw=this.cv.width,ch=this.cv.height;H.size(this.cw,this.ch,this.d);H.cutCur=0;H.setPose(P);H.apply(S,time,dt);H.render();
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,cw,ch);g.drawImage(H.r.domElement,0,0,cw,ch);
  const sc=Math.min(cw/DW,ch/DH);g.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2);LZ=clamp(560/this.cw,1,2);
  const la=sm(.6,1,e)*sm(.15,.6,(now-this.T)/1000),A=H.anchors(S),ox=(cw-DW*sc)/2,oy=(ch-DH*sc)/2,toD=v=>{const[x,y]=H.proj(v);return[(x*cw-ox)/sc,(y*ch-oy)/sc]};
  if(S.les&&la>0){const[x,y]=toD(A.les);for(let i=0;i<2;i++){const f=(time*.9+i*.5)%1;g.strokeStyle=`rgba(255,255,255,${(1-f)*.9*la})`;g.lineWidth=2.4;g.beginPath();g.arc(x,y,9+f*30,0,TAU);g.stroke()}}
  const[key,text,dir]=S.lab;if(A[key]){const[x,y]=toD(A[key]);label(g,x,y,text,dir,la)}}
}
window.SXhero=(stage,list)=>{if(stage&&list)new Hero(stage,list)};

/* ---------- Heart health: how a heart attack happens, in the same cut-away ---------- */
const L_HH={s0:.38,s1:.62,fT:.36,fB:.24,kind:'lipid',calc:0,seed:5,c0:.4,c1:.63,rupture:0,clot:0};
const HH=[t=>({L:{...L_HH,grow:0}}),
 t=>({L:{...L_HH,grow:lerp(0,.42,ease(sm(0,.75,t)))},labels:[['plaque','Cholesterol in the wall','up',.55]]}),
 t=>({flow:.8,L:{...L_HH,grow:lerp(.42,1,ease(sm(0,.75,t))),calc:.15*sm(.3,1,t)},labels:[['plaque','A narrower channel','up',.55]]}),
 t=>({L:{...L_HH,calc:.15,rupture:sm(0,.3,t),clot:sm(.25,.85,t)},labels:t<.45?[['plaque','The build-up cracks','up',.05]]:[['clot','A clot blocks it','up',.55]]})];
const L_AP={s0:.38,s1:.62,fT:.4,fB:.3,kind:'lipid',calc:.2,seed:9};
const AP=[t=>({flow:.75,L:L_AP,tool:{cath:lerp(.02,.17,sm(0,.3,t)),wire:t<.3?null:.17+.79*sm(.3,.92,t)},labels:[['plaque','Plaque','up',.06],['cath','Thin tube from the wrist','down',.12],['wire','Fine wire','up',.62]]}),
 t=>{const off=lerp(-.42,0,sm(0,.38,t)),inf=t<.84?sm(.44,.72,t):1-sm(.84,.98,t),op=sm(.44,.72,t);return{flow:lerp(.75,1,op),L:{...L_AP,open:op*.75},tool:{cath:.17,wire:.96,bal:{s0:.37+off,s1:.63+off,inf}},labels:t<.44?[['balloon','Balloon slides along the wire','up',.08]]:[['balloon','Balloon presses the plaque back','up',.5]]}},
 t=>{const u=Math.min(1,t/.72),B=balStent({...L_AP,open:.75},.37,.63,u);if(t>.72){B.tool.bal=null;const w=lerp(.96,.1,sm(.74,.94,t));B.tool.wire=w>.12?w:null;B.tool.cath=lerp(.17,0,sm(.86,1,t))}else B.tool.cath=.17;B.labels=[['stent',t>.72?'The stent stays':'Stent','up',.35],['down','Blood flows freely','down',.8]];return B}];
const AP_DUR=[6500,7000,8000];
const CTOF=[t=>({L:L_CTO,tool:{wire:lerp(.05,.95,sm(.05,.88,t))},labels:t<.42?[['occl','Fully blocked for months','up',.05]]:[['wire','Wire steered through','up',.5]]}),
 t=>({L:L_CTO,coll:sm(0,.18,t),tool:{wire:.36,retroC:sm(.18,.96,t)},labels:t<.55?[['coll','Natural bypass channel','up',.12]]:[['retro','Wire from the far side','down',.62]]}),
 t=>({L:L_CTO,tool:{sub:sm(.05,.92,t)},labels:t<.5?[['occl','Fully blocked for months','up',.02]]:[['sub','Past the block in the wall, then back in','down',.56]]}),
 t=>balStent({...L_CTO,res:.12},.31,.69,t)];
const CTOF_DUR=[7000,9000,8000,7500];
const SCENES={hh:[HH,'mi',null],ap:[AP,'calc',AP_DUR],cto:[CTOF,'cto',CTOF_DUR]};
class Scene{
 constructor(stage,which='hh'){[this.steps,this.les,this.durs]=SCENES[which];this.stage=stage;if(!stage.querySelector(':scope>canvas'))stage.insertAdjacentHTML('afterbegin','<canvas aria-hidden="true"></canvas>');this.cv=stage.querySelector(':scope>canvas');this.g=this.cv.getContext('2d');this.lbl=stage.querySelector('.tr-lbl');this.k=-1;this.vis=false;this.crys={};this.parts=[];this.dust=[];
  stage.classList.add('sx-stage');stage.insertAdjacentHTML('beforeend','<p class="sx-badge" aria-hidden="true">Inside the artery</p>');
  new ResizeObserver(()=>this.size()).observe(stage);
  new IntersectionObserver(es=>{const was=this.vis;this.vis=es[0].isIntersecting;if(this.vis&&!was&&this.k>=0)this.t0=NOW();if(this.vis){this.size();this.last=NOW();if(!this.ready){buildSprites();if(!wallCache[0])buildWalls(false);initParts(this);settle(this,{v:'art',f:this.steps[Math.max(0,this.k)]});this.ready=1}this.wake()}},{threshold:.15}).observe(stage);
  PLAYERS.push(this)}
 size(){const r=this.stage.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2),w=Math.max(2,Math.round(r.width)),h=Math.max(2,Math.round(r.height));if(w===this.cw&&h===this.ch)return;this.cw=w;this.ch=h;this.d=d;this.cv.width=w*d;this.cv.height=h*d;this.snap=document.createElement('canvas');this.snap.width=w*d;this.snap.height=h*d}
 wake(){if(this.vis&&!this.inset){makeInset(this.cw,this.ch,this.d);if(INSET){this.inset=INSET.c;this.insetPts=INSET.p}}}
 set(k,label){if(k===this.k)return;if(this.k>=0&&this.snap&&this.cv.width){const c=this.snap.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,this.snap.width,this.snap.height);c.drawImage(this.cv,0,0);this.fadeT=NOW()}
  this.k=k;this.t0=NOW();if(this.lbl)this.lbl.textContent=label||''}
 frame(now){const dt=Math.min((now-(this.last||now))/1000,.05);this.last=now;if(!this.vis||!this.stage.offsetParent||this.k<0||!this.ready||!this.cv.width)return;
  const t=RM?1:clamp((now-this.t0)/((this.durs&&this.durs[this.k])||3600),0,1),time=RM?0:now/1000,g=this.g,cw=this.cv.width,ch=this.cv.height,sc=Math.min(cw/DW,ch/DH);LZ=clamp(640/this.cw,1,2.1);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#5a0f17';g.fillRect(0,0,cw,ch);g.setTransform(sc,0,0,sc,(cw-DW*sc)/2,(ch-DH*sc)/2);
  drawArtery(g,{...this.steps[this.k](t),inset:this.inset?this.les:null},t,time,this);if(!RM)stepParts(this,dt);
  if(this.fadeT){const a=1-clamp((now-this.fadeT)/450,0,1);if(a>0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=a;g.drawImage(this.snap,0,0);g.globalAlpha=1}else this.fadeT=0}}
}
const MINIS=[];
window.SX={scene:(st,w)=>st?new Scene(st,w):null,hero:(a,b)=>window.SXhero(a,b),player:(stage,txt,items)=>new Player(stage,txt,items),items:{conds:CONDS,tools:TOOLS},mini:cv=>{if(!wallCache[0])buildWalls(false);MINIS.push(MiniCTO(cv))}};
{const cv=document.querySelector('#pg-about .ab4-cto');if(cv)SX.mini(cv)}
const loop=now=>{PLAYERS.forEach(p=>p.frame(now));MINIS.forEach(f=>f(now));requestAnimationFrame(loop)};requestAnimationFrame(loop);

}
