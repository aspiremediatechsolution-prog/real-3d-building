(async()=>{
const $=s=>document.querySelector(s), bar=$('#bar'), P=window.PROJECT, FL=window.FLATS;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches, small=matchMedia('(max-width:760px)').matches||matchMedia('(pointer:coarse)').matches;
const loadJS=u=>new Promise((r,x)=>{const s=document.createElement('script');s.src=u;s.onload=()=>{s.remove();r()};s.onerror=x;document.head.append(s)});
$('#pname').textContent=P.name;$('#load strong').textContent=P.name;
let THREE,mods;
try{
 THREE=await import('three');bar.style.width='25%';
 mods=await Promise.all(['controls/OrbitControls','loaders/GLTFLoader','libs/meshopt_decoder.module','utils/BufferGeometryUtils','postprocessing/EffectComposer','postprocessing/RenderPass','postprocessing/GTAOPass','postprocessing/UnrealBloomPass','postprocessing/OutputPass'].map(m=>import('three/addons/'+m+'.js')));
 bar.style.width='50%';await loadJS('society.js');await loadJS('city.js');await Promise.all([loadJS('data/model.js'),loadJS('data/city-tex.js')]);bar.style.width='75%';
}catch(e){console.error(e);$('#loadmsg').textContent='The 3D view could not load. Check the internet connection and refresh.';return}
const [{OrbitControls},{GLTFLoader},{MeshoptDecoder},{mergeGeometries},{EffectComposer},{RenderPass},{GTAOPass},{UnrealBloomPass},{OutputPass}]=mods;
const V=(x,y,z)=>new THREE.Vector3(x,y,z), C=h=>new THREE.Color(h), lerp=(a,b,t)=>a+(b-a)*t, clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const FLOORS=28,FH=3.2,BY=6.2,TW=.032;

/* ---------- renderer ---------- */
const cv=$('#cv'), renderer=new THREE.WebGLRenderer({canvas:cv,antialias:false,powerPreference:'high-performance'});
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(40,1,1,6000);
scene.fog=new THREE.FogExp2(0xffffff,.0011);

/* ---------- time of day ---------- */
const S=(el,az)=>{el*=Math.PI/180;az*=Math.PI/180;return V(Math.cos(el)*Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az))};
const TIMES={
 morning:{sun:S(20,112),col:C(0xffc48a),sunI:4.6,top:C(0x3373bd),hor:C(0xf6d9b4),hor2:C(0xb9cfe2),env:.6,exp:.72,fog:.0011,lit:.04,lamp:.0,star:0,cloud:C(0xfff0de),cov:.5,bloom:.08},
 noon:{sun:S(52,170),col:C(0xfff4e2),sunI:5.4,top:C(0x1857ab),hor:C(0xb4d2ec),hor2:C(0xa9cbe8),env:.82,exp:.66,fog:.0006,lit:.02,lamp:0,star:0,cloud:C(0xffffff),cov:.55,bloom:.04},
 evening:{sun:S(10,238),col:C(0xff9d5c),sunI:3.6,top:C(0x2c4a88),hor:C(0xff9a55),hor2:C(0x8d8db0),env:.6,exp:.8,fog:.0011,lit:.45,lamp:.7,star:0,cloud:C(0xff9f78),cov:.62,bloom:.2},
 night:{sun:S(42,190),col:C(0xa9c0ea),sunI:.7,top:C(0x0a1530),hor:C(0x4a4658),hor2:C(0x27324f),env:1.05,exp:1.1,fog:.0009,lit:.42,lamp:.8,star:.75,cloud:C(0x2a3350),cov:.55,bloom:.15}};
const hr=new Date().getHours();let tname=hr>=5&&hr<11?'morning':hr>=11&&hr<16?'noon':hr>=16&&hr<19?'evening':'night';
const copy=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.clone?v.clone():v]));
const now=copy(TIMES[tname]);

const NOISE=`float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.;a*=.5;}return s;}`;
const skyU={top:{value:now.top},hor:{value:now.hor},hor2:{value:now.hor2},sun:{value:now.sun},col:{value:now.col},cloud:{value:now.cloud},star:{value:0},cov:{value:.5},T:{value:0},disc:{value:1}};
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.9999;}',
 fragmentShader:NOISE+`uniform vec3 top,hor,hor2,sun,col,cloud;uniform float star,cov,T,disc;varying vec3 d;
 void main(){vec3 r=normalize(d);float h=max(r.y,0.);float tw=pow(clamp(.5+.5*dot(normalize(r.xz+1e-5),normalize(sun.xz+1e-5)),0.,1.),2.2);vec3 hz=mix(hor2,hor,tw);vec3 c=mix(hz,top,1.-exp(-h*4.2));float s=clamp(dot(r,sun),0.,1.);
 c+=col*(pow(s,8.)*.16+pow(s,64.)*.35)*(1.-star*.8);
 if(r.y>.015){vec2 p=r.xz/(r.y+.12)*1.15+T*.004;float n=fbm(p*1.3)+.35*fbm(p*4.+9.)-.17;float m=smoothstep(cov,cov+.32,n)*smoothstep(.015,.2,r.y);
  float li=clamp((fbm(p*1.3+sun.xz*.18)-n)*-1.6+.75,.35,1.15);c=mix(c,cloud*li+col*pow(s,12.)*.4,m*.82);
  if(star>.01){vec2 q=vec2(atan(r.z,r.x)*130.,r.y*190.);vec2 g=floor(q);float z=h1(g);vec2 f=fract(q)-.5-(vec2(h1(g+3.),h1(g+7.))-.5)*.6;float sb=h1(g+11.);c+=star*(1.-m)*step(.985,z)*smoothstep(.075,.0,length(f))*(.12+sb*sb*1.1)*smoothstep(.12,.5,r.y);}}
 c+=disc*col*smoothstep(mix(.99985,.9997,star),1.,s)*mix(24.,4.,star);
 if(r.y<0.)c=mix(c,hz*.5,smoothstep(0.,-.12,r.y));c+=star*vec3(.20,.13,.075)*exp(-h*9.);gl_FragColor=vec4(c,1.);}`});
const skyGeo=new THREE.SphereGeometry(1000,48,32), sky=new THREE.Mesh(skyGeo,skyMat);sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);
const envScene=new THREE.Scene();envScene.add(new THREE.Mesh(skyGeo,skyMat));
const pm=new THREE.PMREMGenerator(renderer);let envRT;
function bakeEnv(){skyU.disc.value=0;const n=pm.fromScene(envScene,.01,1,3000);skyU.disc.value=1;scene.environment=glassFlat.envMap=n.texture;envRT?.dispose();envRT=n}

const sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.setScalar(small?2048:4096);
Object.assign(sun.shadow.camera,{left:-105,right:105,top:112,bottom:-88,near:20,far:640});sun.shadow.bias=-.0004;sun.shadow.normalBias=.12;scene.add(sun,sun.target);
const bounce=new THREE.HemisphereLight(0xffffff,0x6d6a55,.25);scene.add(bounce);
const pts=[[0,3.1,-14,0xffc98a,85],[0,4.5,12,0xffc98a,200],[31,2.5,4,0x7fd8ff,55],[-33,7,22,0xffd9a6,260],[0,4,-30,0xffd0a0,160],[24,5,-6,0xffc98a,120],[-37,8,-46,0xe8f0ff,420],[-17,8,-46,0xe8f0ff,420],[23,6,-46,0xffdcae,220],[0,5,-63,0xffd2a0,160]].map(([x,y,z,c,i])=>{const l=new THREE.PointLight(c,0,48,1.8);l.position.set(x,y,z);l.userData.i=i;scene.add(l);return l});

/* ---------- materials (procedural detail in world space) ---------- */
const U={lit:{value:0},T:{value:0},day:{value:V(1,1,1)},cut:{value:1},pk:{value:0},pO:{value:V(0,0,0)},pF:{value:V(0,0,-1)},pR:{value:V(1,0,0)},px:{value:1}};
/* hall seen from any point: x right, y up, z inward, measured from the spot where the 360 view was taken */
const HALLBOX='vec3 hallDir(vec3 p,vec3 d){vec3 t=(mix(vec3(-2.3,-1.6,-3.55),vec3(3.9,1.15,1.85),step(0.,d))-p)/d;return normalize(p+d*min(t.x,min(t.y,t.z)));}\nvec2 hallUV(vec3 l){return vec2(.5+atan(l.x,l.z)/6.2831853,.5+asin(clamp(l.y,-1.,1.))/3.14159265);}\n';
function M(o,frag={},phys,uni){
 const m=new (phys?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial)(o);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uLit:U.lit,uT:U.T,uDay:U.day,uCut:U.cut,uPk:U.pk,uPO:U.pO,uPF:U.pF,uPR:U.pR,uPx:U.px,uPano:pU.b},uni);
  s.vertexShader='varying vec3 wP,wN;'+(frag.vhead||'')+'\n'+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(frag.nrm||'')).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(frag.pos||'')).replace('#include <project_vertex>',`#include <project_vertex>
   vec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
   wq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;
   #endif
   wP=(modelMatrix*wq).xyz;wN=mat3(modelMatrix)*wn;`+(frag.vert||''));
  s.fragmentShader='varying vec3 wP,wN;uniform float uLit,uT,uCut;uniform vec3 uDay;'+NOISE+(frag.head||'')+'\n'+s.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nvec3 N0=normalize(wN);vec2 tp=abs(N0.y)>.6?wP.xz:vec2(dot(wP,normalize(cross(vec3(0,1,0),N0)+vec3(1e-5))),wP.y);'+(frag.color||''))
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+(frag.rough||''))
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+(frag.normal||''))
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(frag.emit||''))};
 m.customProgramCacheKey=()=>JSON.stringify(frag);return m}
const glowW='float ty=wP.y;float ylo=length(wP.xz)<16.?93.:wP.x>0.?68.:77.;float fb=length(wP.xz)<95.?1.:0.;totalEmissiveRadiance+=fb*diffuseColor.rgb*vec3(1.,.66,.36)*uLit*(.95*exp(-ty*.16)+step(6.2,ty)*.20*pow(fract((ty-6.2)/3.2),2.)+.55*smoothstep(ylo,ylo+6.,ty));';
const stain='float st=fbm(tp*.35);diffuseColor.rgb*=.86+.26*st;diffuseColor.rgb*=.95+.1*vn(tp*9.);';
const cut=`if(uCut>.5){vec2 a=normalize(vC),b=normalize(cameraPosition.xz);float k=smoothstep(.5,.506,dot(a,b))*(1.-step(345.,length(vC)));if(k>.001&&h1(floor(gl_FragCoord.xy)*.37)<k)discard;}`;
const cityV={vhead:'attribute vec2 aC;varying vec2 vC;',vert:'vC=aC;',head:'varying vec2 vC;'};
const cityWall=(c,v)=>M({color:c,roughness:.8},{...cityV,color:cut+stain+(v?'float ch=h1(vC*.013);vec3 cp=ch<.25?vec3(1.12,1.0,.82):ch<.45?vec3(1.15,.88,.72):ch<.7?vec3(1.12,1.1,1.05):ch<.85?vec3(.8,.86,.92):vec3(1.05,.95,.88);diffuseColor.rgb*=cp;':'')});
const WIN=`varying vec4 vR;varying vec3 vT;
vec3 room(vec3 wp,vec3 cam,vec3 n,vec3 t,vec4 r,float lit,vec3 day){
 float W=3.45,H=2.65,D=4.6;float cell=floor(clamp(r.x/W,0.,1.99));vec3 p=vec3(r.x-cell*W,r.y,0.);float sd=floor(r.z+.5)*2.+cell;
 vec3 v=normalize(wp-cam);vec3 d=vec3(dot(v,t),v.y,-dot(v,n));d+=sign(d)*1e-4;d.z=max(d.z,1e-3);
 vec3 q=vec3(d.x>0.?W-p.x:-p.x,d.y>0.?H-p.y:-p.y,D)/d;float k=min(q.x,min(q.y,q.z));vec3 h=p+d*k;
 float a=h1(vec2(sd,3.1)),b=h1(vec2(sd,8.7)),e=h1(vec2(sd,15.3));
 vec3 wall=mix(vec3(.62,.57,.5),vec3(.5,.54,.56),step(.6,a));vec3 c;
 if(k==q.y)c=d.y>0.?vec3(.78,.76,.72):mix(vec3(.3,.19,.11),vec3(.42,.39,.35),step(.45,vn(h.xz*vec2(.9,.7)+sd)));
 else if(k==q.x)c=wall*.85;
 else{c=wall;vec2 f=h.xy;if(f.y<.85&&abs(f.x-W*.5)<1.15)c=mix(vec3(.2,.24,.28),vec3(.45,.36,.28),b)*(.7+.3*step(.42,f.y));
  if(abs(f.x-W*.5)<.55&&abs(f.y-1.65)<.34)c=mix(vec3(.12,.2,.25),vec3(.6,.42,.26),e);}
 float on=step(fract(sin(sd*78.233+3.7)*43758.5453),lit);vec3 lc=mix(vec3(1.,.66,.36),vec3(1.,.84,.64),b);
 float fall=1./(1.+.35*pow(distance(h,vec3(W*.5,H-.15,D*.5)),2.));
 float br=mix(.35,1.,h1(vec2(sd,33.3)));br*=mix(1.,.3,step(.62,h1(vec2(sd,41.9))));vec3 o=c*(day*exp(-h.z*.42)*.55+on*lc*br*(.25+fall)*2.1);
 if(k==q.y&&d.y>0.&&on>.5)o+=lc*br*2.2*smoothstep(.2,.1,length(h.xz-vec2(W*.5,D*.5)));
 float cw=e<.16+on*.22*step(.3,lit)?W*.52:.28+.55*b;float ed=min(p.x,W-p.x);
 if(ed<cw){float fo=.72+.28*sin(p.x*34.+sin(p.x*9.)*2.);vec3 cc=mix(vec3(.72,.68,.6),vec3(.45,.47,.48),step(.7,a))*fo;o=cc*(day*.5+on*lc*br*(.34+.3*smoothstep(0.,2.6,p.y)));}
 return o;}`;
const vWin={vhead:'attribute vec4 aR;attribute vec3 aT;varying vec4 vR;varying vec3 vT;',vert:'vR=aR;vT=aT;'};
const glassFlat=M({color:0x0a0f13,roughness:.035,metalness:0,ior:2.05,envMapIntensity:1},{...vWin,head:'uniform sampler2D uPano;uniform float uPk,uPx;uniform vec3 uPO,uPF,uPR;'+HALLBOX+WIN,
 rough:'roughnessFactor+=.03*vn(tp*1.5);',normal:'normal=normalize(normal+(viewMatrix*vec4((vec3(vn(tp*.9),vn(tp*.9+31.),vn(tp*.9+57.))-.5)*.022,0.)).xyz);',
 emit:'float fr=pow(clamp(1.-abs(dot(normalize(vViewPosition),normal)),0.,1.),4.);vec3 rm=room(wP,cameraPosition,normalize(wN),normalize(vT),vR,uLit,uDay);if(uPk>.001){vec3 o=wP-uPO;float lx=dot(o,uPR);if(abs(o.y)<1.6&&lx>-3.2&&lx<4.3&&abs(dot(o,uPF)+3.55)<1.2&&dot(normalize(wN),uPF)<-.5){vec3 v=normalize(wP-cameraPosition);vec4 pc=texture2D(uPano,hallUV(hallDir(vec3(clamp(lx,-2.29,3.89),clamp(o.y,-1.59,1.14),-3.55),vec3(dot(v,uPR),v.y,dot(v,uPF))+1e-5)));rm=mix(rm,mix(uDay*.6,pow(pc.rgb,vec3(2.2)),pc.a)*uPx,uPk);}}totalEmissiveRadiance+=rm*(1.-fr)*mix(.85,1.,uPk);'},true);
const glassCity=c=>M({color:c,roughness:.1,ior:2,metalness:0},{...cityV,color:cut+'vec2 g=vec2(tp.x/1.7,wP.y/3.3),gi=floor(g),gf=fract(g);diffuseColor.rgb*=.5+.9*h1(gi);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.35,.35),step(.78,h1(gi+9.))*step(.35,gf.y)*.6);',
 normal:'normal=normalize(normal+(viewMatrix*vec4((vec3(h1(gi+1.),h1(gi+2.),h1(gi+4.))-.5)*.035,0.)).xyz);',
 emit:'float on=step(h1(gi+17.),uLit*(.35+.5*h1(floor(vC*.1))))*step(.06,gf.x)*step(gf.x,.94)*step(.15,gf.y);totalEmissiveRadiance+=on*mix(vec3(1.,.62,.3),vec3(.85,.9,1.),step(.72,h1(gi+5.)))*pow(h1(gi+23.),1.5)*(1.05+.35*vn(gf*3.+gi))*step(abs(N0.y),.5)*smoothstep(.2,.45,uLit);'},true);
const water=M({color:0x1b86a8,roughness:.05,metalness:0,ior:1.45},{color:'float ca=pow(max(0.,1.-abs(fbm(tp*1.1+uT*.12)-.5)*2.),9.)+.5*pow(max(0.,1.-abs(fbm(tp*2.3-uT*.1)-.5)*2.),9.);diffuseColor.rgb=mix(vec3(.03,.3,.42),vec3(.12,.55,.65),vn(tp*.3))+ca*vec3(.10,.16,.16);',
 normal:'vec2 wv=vec2(fbm(tp*1.5+uT*.25)-fbm(tp*1.5+vec2(.15,0)+uT*.25),fbm(tp*1.5+uT*.25)-fbm(tp*1.5+vec2(0,.15)+uT*.25));normal=normalize(normal+(viewMatrix*vec4(wv.x*1.1,0.,wv.y*1.1,0.)).xyz);',
 emit:'totalEmissiveRadiance+=diffuseColor.rgb*uLit*.75;'},true);
const plain=(c,r=.6,m=0)=>M({color:c,roughness:r,metalness:m});
const lampM=new THREE.MeshStandardMaterial({color:0xfff0d8,emissive:0xffc070,emissiveIntensity:0}), tailM=new THREE.MeshStandardMaterial({color:0x7a0a16,emissive:0xff1a30,emissiveIntensity:0,roughness:.3}), ledM=new THREE.MeshStandardMaterial({color:0xdfeeff,emissive:0xffcf96,emissiveIntensity:0});
const leafM=c=>{const m=M({color:c,roughness:.75,side:THREE.DoubleSide},{color:'diffuseColor.rgb*=.55+.9*vn(wP.xz*3.+wP.y*4.);',emit:'totalEmissiveRadiance+=diffuseColor.rgb*uDay*.06;'});return m};
const GT={uG:{value:null}},gh='precision highp sampler2DArray;uniform sampler2DArray uG;vec3 gt(vec2 p,float l){return texture(uG,vec3(p,l)).rgb;}';
const off=(m,n)=>{m.polygonOffset=true;m.polygonOffsetFactor=n;m.polygonOffsetUnits=n*4;return m};
const MAT={
 Concrete:M({color:0xeadcc6,roughness:.72},{color:'float st=fbm(tp*vec2(1.3,.3));diffuseColor.rgb*=.9+.16*st;',emit:glowW}),
 PodiumStone:M({color:0xa58c70,roughness:.55},{color:stain+'vec2 j=abs(fract(tp/vec2(1.2,.8))-.5);diffuseColor.rgb*=1.-.35*step(.49,max(j.x,j.y));'}),
 DarkMetal:plain(0x3d2c20,.42,.55),Chrome:plain(0xd5dbe2,.18,1),Core:plain(0x2a3342,.85),
 RailGlass:new THREE.MeshPhysicalMaterial({color:0xbfe0e6,roughness:.03,transparent:true,opacity:.24,ior:1.9,depthWrite:false}),
 LobbyGlass:M({color:0x1c2429,roughness:.05,ior:1.9},{emit:'float dv=smoothstep(1.6,6.,wP.y);totalEmissiveRadiance+=mix(vec3(.5,.3,.16),vec3(1.,.72,.42),dv)*(.05*uDay+uLit*1.3)*(.7+.5*vn(tp*vec2(1.4,.4)));'},true),
 RoofLED:ledM,
 Clad:M({color:0xa87650,roughness:.6},{color:'float gv=fract(tp.x/.17);diffuseColor.rgb*=(.8+.3*vn(vec2(floor(tp.x/.17)*7.,wP.y*.8)))*mix(.45,1.,smoothstep(.0,.12,gv)*smoothstep(1.,.88,gv));',emit:glowW}),
 Sandstone:M({color:0xd9c4a3,roughness:.78},{color:stain+'vec2 sb=tp/vec2(1.1,.55);sb.x+=.5*floor(mod(floor(sb.y),2.));vec2 sj=abs(fract(sb)-.5);diffuseColor.rgb*=(.93+.12*h1(floor(sb)))*(1.-.22*step(.485,max(sj.x,sj.y))*step(distance(wP,cameraPosition),90.));',emit:glowW}),
 WallCream:M({color:0xeadfc9,roughness:.85},{color:stain}),Hedge:M({color:0x48702f,roughness:.95},{color:'diffuseColor.rgb*=.35+1.1*vn(wP.xz*9.+wP.y*11.)*vn(wP.zx*23.+wP.y*19.)+.35*vn(wP.xz*3.);'}),
 CourtBlue:off(M({color:0x2f78a8,roughness:.8},{color:'diffuseColor.rgb*=.92+.12*fbm(tp*.8);'}),1),CourtTerra:off(M({color:0xb0583f,roughness:.85},{color:'diffuseColor.rgb*=.92+.12*fbm(tp*.8);'}),1.5),
 Fence:plain(0x3c4a44,.5,.4),FlowerPink:plain(0xdb5a86,.8),FlowerYellow:plain(0xf3bd3e,.8),Teak:M({color:0x9c6b41,roughness:.6},{color:'float pk=floor(wP.z/.2);diffuseColor.rgb*=.72+.4*h1(vec2(pk,floor(wP.x/2.4+h1(vec2(pk))*9.)))+.2*vn(wP.xz*vec2(4.,60.))-.1;'}),
 Lawn:off(M({color:0x5c7d38,roughness:.95},{head:gh,color:'float g=fbm(tp*.12);vec3 ga=gt(tp/6.3,1.)*vec3(.62,1.04,.36);ga*=.55+gt(tp.yx/1.7,1.).g*3.4;diffuseColor.rgb=ga*(.78+.5*g)*1.05;'},false,GT),3),
 Asphalt:off(M({color:0x3b3d40,roughness:.9},{head:gh,color:'vec3 a1=gt(tp/6.,0.),a2=gt(tp.yx/9.3+.37,0.);diffuseColor.rgb=mix(max(a1,a2),(a1+a2)*.5,.35)*(.5+.4*fbm(tp*.09));'},false,GT),2),
 Paving:M({color:0xbdb8ad,roughness:.8},{head:gh,color:'diffuseColor.rgb=gt(tp/3.1,2.)*vec3(1.5,1.78,2.15)*(.85+.3*fbm(tp*.3));'},false,GT),
 RoadPaint:off(plain(0xe4e6e8,.65),-2),Water:water,Rubber:off(plain(0x357a6e,.92),-1),Edging:off(plain(0xb8a68a,.9),1),Planter:plain(0x77797a,.8),
 Bark:M({color:0x5a4632,roughness:.95},{color:'diffuseColor.rgb*=.6+.7*vn(wP.xz*14.+wP.y*2.);'}),Leaf:leafM(0x587f35),Leaf2:leafM(0x728f3c),Lounger:plain(0xf2f1ec,.85),Umbrella:plain(0xd98a52,.9),
 PlayRed:plain(0xcf4a50,.45),PlayYellow:plain(0xeab53c,.4),PlayBlue:plain(0x3f78c9,.5),LampBulb:lampM,PlainGlass:new THREE.MeshPhysicalMaterial({color:0x16222b,roughness:.05,ior:2}),Tire:plain(0x15171a,.9),CarGlass:plain(0x0b0f14,.05,.2),TailLight:tailM,
 Limestone:cityWall(0xc9bda9,1),Slate:cityWall(0x9a9a98,1),CityGlass:glassCity(0x24384a),UrbanGround:off(M({color:0x80827a,roughness:.95},{color:'float ub=fbm(tp*.02);diffuseColor.rgb=mix(vec3(.17,.2,.11),vec3(.3,.3,.28),smoothstep(.35,.6,ub))*(.8+.35*vn(tp*.35));'}),6)};
const cityMAT={DarkMetal:cityWall(0x2b3036),Concrete:cityWall(0xc8c5be,1),PodiumStone:cityWall(0x8b8e90),Paving:cityWall(0xaaa69d),GlassDark:glassCity(0x1c262e),LobbyGlass:glassCity(0x2a2f33)};
[0xe8ebee,0x222a36,0x7c1f2c,0x2f5a88,0x70767e,0xbdae92,0x17191d].forEach((c,i)=>MAT['CarPaint'+i]=new THREE.MeshPhysicalMaterial({color:c,roughness:.35,metalness:.35,clearcoat:1,clearcoatRoughness:.05}));

/* ---------- load model ---------- */
const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)},grid={};
{const add=(x,z)=>(grid[Math.round(x/40)+','+Math.round(z/40)]??=[]).push([x,z]);
 for(let i=0;i<150;i++){const a=rnd(i+50)*Math.PI*2,d=i<50?95+rnd(i+90)*165:270+rnd(i+90)*450,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.abs(x+72)<24||Math.abs(z+72)<24||(x>25&&z>30&&d<200))continue;add(x,z)}
 for(let gx=-14;gx<15;gx++)for(let gz=-20;gz<8;gz++){const x=gx*46+(rnd(gx*31+gz)-.5)*14,z=gz*46+(rnd(gx+gz*17+5)-.5)*14;if(Math.hypot(x,z)<175||Math.abs(x+72)<24||Math.abs(z+72)<24||rnd(gx*7+gz*3+2)<.18)continue;add(x,z)}}
function centres(g){const p=g.attributes.position,A=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),cx=Math.round(x/40),cz=Math.round(z/40);let b=1e9;for(let a=-1;a<2;a++)for(let c=-1;c<2;c++)for(const q of grid[(cx+a)+','+(cz+c)]||[]){const d=(q[0]-x)**2+(q[1]-z)**2;if(d<b){b=d;A[i*2]=q[0];A[i*2+1]=q[1]}}}g.setAttribute('aC',new THREE.BufferAttribute(A,2))}
const bin=Uint8Array.from(atob(window.TOWER_MODEL),c=>c.charCodeAt(0));window.TOWER_MODEL=null;
const gl=new GLTFLoader();gl.setMeshoptDecoder(MeshoptDecoder);
const gltf=await gl.parseAsync(bin.buffer,'');gltf.scene.updateMatrixWorld(true);bar.style.width='90%';
const fl=g=>{const o=new THREE.BufferGeometry();for(const k of['position','normal']){const a=g.attributes[k],b=new Float32Array(a.count*3);for(let i=0;i<a.count;i++){b[i*3]=a.getX(i);b[i*3+1]=a.getY(i);b[i*3+2]=a.getZ(i)}o.setAttribute(k,new THREE.BufferAttribute(b,3))}o.setIndex(g.index.clone());return o};
const SOC=window.SOCIETY,cityMeshes=[],tower=new THREE.Group();scene.add(tower);const mv=new THREE.Matrix4(),body={},bucket={},inst={},cars=[];
gltf.scene.traverse(o=>{if(!o.isMesh)return;let n=o,root='';while(n&&!root){const m=/^(Tower|Flats|Site|City|TP|T|Car|Park|P)(?:__|_\d+$|\.?\d+$|$)/.exec(n.name);if(m)root=m[1];else n=n.parent}
 const mn=o.material.name.replace(/^X_/,'');
 if(root==='P'){let q=o;while(!/^P__/.test(q.name))q=q.parent;const[,w,kind,side,mt]=q.name.split('__'),g=fl(o.geometry).applyMatrix4(o.matrixWorld),c=g.attributes.position.count,L=new Float32Array(c*3),sd=side==='L'?-1:1,mi=['skin','shirt','pants','hair','shoe'].indexOf(mt);for(let i=0;i<c;i++)L.set([+kind,sd,mi],i*3);if(w==='woman'&&mt==='pants'){const p=g.attributes.position;for(let i=0;i<c;i++)if(p.getY(i)>.57)p.setXYZ(i,p.getX(i)*.84,p.getY(i),p.getZ(i)*.84)}g.setAttribute('aL',new THREE.BufferAttribute(L,3));(body[w]??=[]).push(g);return}
 if(root==='T'||root==='TP'||root==='Car'||root==='Park'){const k=root+o.geometry.uuid;(inst[k]??={g:o.geometry,mn,car:root==='Car',park:root==='Park',tp:root==='TP',m:[]});const q=o.matrixWorld.clone(),qe=q.elements;if(root==='T'&&V(0,0,0).setFromMatrixScale(q).x>1.4){const t=SOC.tree(qe[12],qe[14]);if(!t)return;qe[12]=t[0];qe[14]=t[1]}if(root==='Park'&&Math.abs(qe[12])<4)return;inst[k].m.push(q);return}
 if(root==='City'||mn==='UrbanGround')return;
 const g=fl(o.geometry);
 if(root==='Flats'&&mn.startsWith('Glass')){
  const id=n.userData.flat||n.name.replace(/\D/g,''),u=+String(id).slice(-1)-1,f=+String(id).slice(0,-2)-1,ux=u%2?3.75:-3.75,uz=u<2?-3.75:3.75,q=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),f*TW);
  const gg=g; // local flat space -> room attributes
  gg.applyMatrix4(o.matrixWorld);const inv=new THREE.Matrix4().makeRotationY(-f*TW),c=gg.attributes.position.count,R=new Float32Array(c*4),T=new Float32Array(c*3),p=V(0,0,0),nn=V(0,0,0),y0=BY+f*FH+FH/2-1.18;
  for(let i=0;i<c;i++){p.fromBufferAttribute(gg.attributes.position,i).applyMatrix4(inv);nn.fromBufferAttribute(gg.attributes.normal,i).transformDirection(inv);
   const fz=Math.abs(nn.z)>.5,out=fz?Math.sign(uz):Math.sign(ux);
   nn.set(fz?0:out,0,fz?out:0).applyQuaternion(q);gg.attributes.normal.setXYZ(i,nn.x,nn.y,nn.z);
   R.set([fz?p.x-ux+3.45:p.z-uz+3.45,p.y-y0,f*8+u*2+(fz?1:0),0],i*4);const t=V(fz?1:0,0,fz?0:1).applyQuaternion(q);T.set([t.x,0,t.z],i*3)}
  gg.setAttribute('aR',new THREE.BufferAttribute(R,4));gg.setAttribute('aT',new THREE.BufferAttribute(T,3));(bucket['Flats|Glass']??=[]).push(gg);return}
 g.applyMatrix4(o.matrixWorld);if(root==='Site'){const p=g.attributes.position,ix=g.index.array,I=[];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],m=k=>(p['get'+k](a)+p['get'+k](b)+p['get'+k](c))/3;if(!SOC.replaced(mn,m('X'),m('Y'),m('Z')))I.push(a,b,c)}if(!I.length)return;g.setIndex(I)}(bucket[root+'|'+mn]??=[]).push(g)});
for(const[k,gs]of Object.entries(bucket)){const[r,mn]=k.split('|');const m=k==='Flats|Glass'?glassFlat:(r==='City'&&cityMAT[mn])||(r!=='City'&&/^(CityGlass|GlassDark)$/.test(mn)&&MAT.PlainGlass)||MAT[mn]||MAT.Concrete;if(k==='Flats|Glass')m.side=THREE.DoubleSide;
 const mg=mergeGeometries(gs);if(r==='City')centres(mg);const me=new THREE.Mesh(mg,m),near=r!=='City'&&mn!=='UrbanGround';me.receiveShadow=near;me.castShadow=near&&!['CourtBlue','CourtTerra','LampBulb','RailGlass','Lawn','Asphalt','RoadPaint','Water','Rubber','Edging'].includes(mn);if(mn==='RailGlass')me.renderOrder=2;if(r==='City')cityMeshes.push(me);(r==='Tower'||r==='Flats'?tower:scene).add(me)}
/* towers T2 and T3: same building, fewer floors */
{const RY=BY+FLOORS*FH;for(const[N,X,Z,so]of[[20,50,47,900],[23,-46,55,1900]])for(const[k,gs]of Object.entries(bucket)){const[r,mn]=k.split('|');if(r!=='Tower'&&r!=='Flats'||mn==='Core')continue;
 const g=mergeGeometries(gs),p=g.attributes.position,n=g.attributes.normal,top=BY+N*FH-.03,I=[],a=(N-FLOORS)*TW,c=Math.cos(a),s=Math.sin(a),ix=g.index.array,Y=new Float32Array(p.count);for(let i=0;i<p.count;i++)Y[i]=p.getY(i);
 for(let i=0;i<ix.length;i+=3){const y=[Y[ix[i]],Y[ix[i+1]],Y[ix[i+2]]];if(Math.max(...y)<top||Math.min(...y)>=RY-.068)I.push(ix[i],ix[i+1],ix[i+2])}
 for(let i=0;i<p.count;i++){let x=p.getX(i),z=p.getZ(i),y=Y[i];if(y>=RY-.068){const nx=n.getX(i),nz=n.getZ(i);[x,z]=[x*c+z*s,z*c-x*s];n.setXYZ(i,nx*c+nz*s,n.getY(i),nz*c-nx*s);y-=(FLOORS-N)*FH}p.setXYZ(i,x+X,y,z+Z);if(g.attributes.aR)g.attributes.aR.setZ(i,g.attributes.aR.getZ(i)+so)}
 g.setIndex(I);const me=new THREE.Mesh(g,k==='Flats|Glass'?glassFlat:MAT[mn]||MAT.Concrete);me.castShadow=!['RailGlass','LampBulb'].includes(mn);me.receiveShadow=true;if(mn==='RailGlass')me.renderOrder=2;scene.add(me)}}
{ // replace the solid lobby block of T1 with a furnished one
 const old=tower.children.find(m=>m.material===MAT.LobbyGlass);if(old){const g=old.geometry,p=g.attributes.position,ix=g.index.array,I=[];for(let i=0;i<ix.length;i+=3)if(p.getY(ix[i])>7)I.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(I)}
 const B={},bx=(m,x,y,z,w,h,d,ry=0)=>{const g=new THREE.BoxGeometry(w,h,d);if(ry)g.rotateY(ry);g.translate(x,y,z);(B[m]??=[]).push(g)};
 bx('floor',0,1.62,0,14.6,.04,14.6);bx('ceil',0,5.95,0,14.6,.06,14.6);bx('stone',0,3.8,-1.2,9,4.3,.3);bx('stone',0,3.8,3,9,4.3,.3);for(const s of[-1,1])bx('stone',s*4.4,3.8,.9,.3,4.3,4.2);
 for(let i=0;i<30;i++)bx('wood',-4.35+i*.3,3.8,-1.4,.12,4.2,.12);bx('dark',0,3.9,-1.5,3.2,1,.05);
 bx('wood',0,2.15,-3.1,3.6,1.05,.7);bx('white',0,2.7,-3.1,3.8,.06,.85);bx('glow',0,1.72,-3.47,3.5,.05,.03);
 for(const s of[-1,1]){bx('rug',s*4.8,1.65,-4.7,3.4,.02,3.2);bx('sofa',s*6,1.95,-4.7,.85,.4,2.3);bx('sofa',s*6.35,2.3,-4.7,.2,.55,2.3);bx('teal',s*4.2,1.95,-5.9,.75,.4,.75,s*.4);bx('teal',s*4.2,1.95,-3.5,.75,.4,.75,-s*.4);bx('white',s*4.8,2.0,-4.7,.8,.05,.8);bx('dark',s*4.8,1.82,-4.7,.1,.35,.1);bx('pot',s*2.6,1.95,-6.7,.5,.65,.5)}
 for(let i=0;i<7;i++){const a=i*.9,q=.35+i*.09;bx('glow',Math.cos(a)*q,5.1-i*.16,-4.7+Math.sin(a)*q,.16,.16,.16);bx('dark',Math.cos(a)*q,5.55-i*.08,-4.7+Math.sin(a)*q,.015,.8+i*.16,.015)}
 for(let x=-6;x<=6;x+=2)for(const z of[-6.4,-3,5])bx('glow',x,5.91,z,.18,.02,.18);
 const em=(c,k)=>M({color:c,roughness:.6},{emit:'totalEmissiveRadiance+=diffuseColor.rgb*(uDay*.10+vec3(1.,.74,.48)*('+(.22)+'+uLit*'+k+'));'}),LM={floor:new THREE.MeshPhysicalMaterial({color:0xd9cfbf,roughness:.12,emissive:0x6b4f33,emissiveIntensity:.5}),ceil:em(0xf2ead9,1.3),stone:em(0xd6c3a4,1.2),wood:em(0x8a5a36,1.2),dark:plain(0x2a211b,.4,.4),white:em(0xeee8dc,.8),rug:em(0x9f9482,.8),sofa:em(0xd8cfbf,.8),teal:em(0x2f5a60,.9),pot:em(0xb9b0a2,.8),glow:new THREE.MeshStandardMaterial({color:0xfff1d8,emissive:0xffd49a,emissiveIntensity:2.2})};
 for(const k in B){const m=new THREE.Mesh(mergeGeometries(B[k]),LM[k]);tower.add(m)}
 const gm=new THREE.MeshPhysicalMaterial({color:0xcfe3e6,roughness:.03,ior:1.7,transparent:true,opacity:.16,depthWrite:false});for(const[x,z,w,d]of[[0,-7.3,14.6,.04],[0,7.3,14.6,.04],[-7.3,0,.04,14.6],[7.3,0,.04,14.6]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,4.3,d),gm);m.position.set(x,3.8,z);m.renderOrder=2;tower.add(m)}
 for(const s of[-1,1])for(let k=0;k<3;k++){const im=Object.values(inst).find(e=>/Leaf/.test(e.mn));if(im&&k===0){const g=fl(Object.values(inst).filter(e=>/Leaf/.test(e.mn)).sort((a,b)=>a.g.attributes.position.count-b.g.attributes.position.count)[0].g).applyMatrix4(new THREE.Matrix4().makeScale(1,1,1));g.computeBoundingBox();const z=g.boundingBox.getSize(V(0,0,0)).y||1;g.scale(1.1/z,1.1/z,1.1/z);const m=new THREE.Mesh(g,MAT.Leaf);m.position.set(s*2.6,2.75,-6.7);tower.add(m)}}
}
/* real trees and shrubs in the society, and the city around it */
const city=await window.CITY.make({THREE,V,C,M,U,now,cut,small,renderer,mergeGeometries});GT.uG.value=city.gT;scene.add(city.group);cityMeshes.push(...city.hideAO);
{const E=Object.values(inst),at=m=>m.elements[12].toFixed(1)+','+m.elements[14].toFixed(1),B=E.filter(e=>e.mn==='Bark').flatMap(e=>e.m),bs=new Set(B.map(at)),inS=m=>{const x=m.elements[12],z=m.elements[14];return x>-61&&x<74.5&&z>-60&&z<74.5},done=new Set(),T=[];
 for(const m of B){const k=at(m);if(done.has(k)||!inS(m))continue;done.add(k);T.push([m.elements[12],m.elements[14],1.22+.5*rnd(m.elements[12]*3.1+m.elements[14]),0])}
 const g1=new THREE.Group();scene.add(g1);city.plant(T,true,g1);
 for(const tp of[false,true]){const S=E.filter(e=>/^Leaf/.test(e.mn)&&!!e.tp===tp&&!e.car&&!e.park);const L=[];for(const e of S){e.g.computeBoundingBox();const s=e.g.boundingBox.getSize(V(0,0,0)),c=e.g.boundingBox.getCenter(V(0,0,0)),k=Math.max(s.x,s.z)*1.02;for(const m of e.m){if(bs.has(at(m)))continue;const q=m.clone().multiply(new THREE.Matrix4().makeTranslation(c.x,e.g.boundingBox.min.y,c.z)).multiply(new THREE.Matrix4().makeScale(k,Math.max(s.y*1.05,k*.7),k));L.push(q)}}if(L.length)city.bushes(L,tp?tower:scene)}
 for(const k in inst)if(/^(Bark|Leaf)/.test(inst[k].mn)&&!inst[k].car&&!inst[k].park)delete inst[k];
 for(const m of city.hideAO)if(!cityMeshes.includes(m))cityMeshes.push(m)}
const carRoots=[];
/* which end of the car is the front (tail lights are at the back), then face every car along its lane, keeping left */
const carF=(()=>{const e=Object.values(inst).find(e=>e.car&&e.mn==='TailLight');if(!e)return -1;e.g.computeBoundingBox();return e.g.boundingBox.getCenter(V(0,0,0)).z<-.5?1:-1})();
const faceLane=m=>{const c=m.clone(),e=c.elements,ax=Math.abs(e[14]+72)<8,want=ax?(e[14]+72<0?1:-1):(e[12]+72>0?1:-1);if(carF*Math.sign(ax?e[8]:e[10])!==want)for(const i of[0,1,2,8,9,10])e[i]*=-1;return c};
for(const e of Object.values(inst)){const g=fl(e.g),leaf=/Leaf/.test(e.mn);
 if(leaf){g.computeBoundingBox();const c=g.boundingBox.getCenter(V(0,0,0)),p=g.attributes.position,n=V(0,0,0);for(let i=0;i<p.count;i++){n.fromBufferAttribute(p,i).sub(c).normalize();n.y+=.25;n.normalize();g.attributes.normal.setXYZ(i,n.x,n.y,n.z)}}
 const im=new THREE.InstancedMesh(g,e.park&&e.mn==='LampBulb'?MAT.Chrome:e.park&&e.mn==='TailLight'?MAT.PlayRed:MAT[e.mn]||MAT.Concrete,e.m.length);e.m.forEach((m,i)=>{im.setMatrixAt(i,m);if(leaf){const v=.8+((i*37)%17)/17*.45;im.setColorAt(i,new THREE.Color(v,v*(.95+(i%5)*.03),v*.9))}});
 im.castShadow=!e.car&&!/Flower/.test(e.mn);im.receiveShadow=true;im.frustumCulled=false;(e.tp?tower:scene).add(im);if(e.car)carRoots.push({im,m:e.m.map(faceLane)})}
const carModels=[];for(const c of carRoots){const e=c.m[0].elements,k=e[12].toFixed(1)+','+e[14].toFixed(1);let m=carModels.find(m=>m.k===k);if(!m)carModels.push(m={k,ims:[],m:c.m});m.ims.push(c.im)}
for(const m of carModels){const k=V(0,0,0).setFromMatrixScale(m.m[0]).x,b=new THREE.Box3();for(const im of m.ims){im.geometry.scale(k,k,k);im.geometry.computeBoundingBox();b.union(im.geometry.boundingBox)}const c=b.getCenter(V(0,0,0));for(const im of m.ims)im.geometry.translate(-c.x,-b.min.y,-c.z)}

/* ---------- people ---------- */
const POSE=`attribute vec3 aL;attribute vec4 iA;attribute vec3 iB,cSkin,cShirt,cPants,cHair,cShoe;varying vec3 vCol;
void rx(inout vec3 p,inout vec3 n,vec2 v,float a){float c=cos(a),s=sin(a),y=p.y-v.x,z=p.z-v.y;p.y=v.x+y*c+z*s;p.z=v.y-y*s+z*c;y=n.y;z=n.z;n.y=y*c+z*s;n.z=-y*s+z*c;}
void pose(inout vec3 p,inout vec3 n){float ph=iA.x,am=iA.y,sit=iA.z,sd=aL.y,q=sin(ph)*sd,g=max(0.,cos(ph)*sd);
 if(aL.x>.5&&aL.x<1.5){rx(p,n,vec2(.48,0.),-(am*(.25+1.3*g)+sit*1.5)*(1.-smoothstep(.40,.56,p.y)));rx(p,n,vec2(.9,0.),(am*q*.95+am*.12+sit*1.5)*(1.-smoothstep(.84,.98,p.y)));}
 else if(aL.x>1.5){float up=sd>0.?iB.x:iB.y;rx(p,n,vec2(1.12,0.),(iA.w+(sd>0.?iB.z:0.))*(1.-smoothstep(1.06,1.18,p.y)));rx(p,n,vec2(1.4,0.),(-am*q*.9+up+sit*.5)*(1.-smoothstep(1.36,1.46,p.y)));}
 p.y+=am*.05*abs(cos(ph));}`;
const pplMat=M({color:0xffffff,roughness:.8},{vhead:POSE,nrm:'vec3 pp0=position;pose(pp0,objectNormal);vCol=aL.z<.5?cSkin:aL.z<1.5?cShirt:aL.z<2.5?cPants:aL.z<3.5?cHair:cShoe;',pos:'transformed=pp0;',head:'varying vec3 vCol;',color:'diffuseColor.rgb=vCol;'});
const PPL=[],rr=(()=>{let a=7;return()=>{a=(a*16807)%2147483647;return a/2147483647}})(),pick1=a=>a[Math.floor(rr()*a.length)];
const add=(w,x,z,a,o={})=>{const p={w,x,z,a,y:.09,ph:rr()*6.28,am:0,sit:0,el:.25,up:[0,0,0],...o,s:o.s??(w==='woman'?.95:1)};PPL.push(p);return p};
const soc=SOC.make({THREE,V,C,plain,MAT,scene,PPL,add,rr,carModels});
const SKINC=[0xc08a63,0xa87048,0x8e5a3a,0xc99872,0x7a4c30],SHC=[0x2f5f9e,0xd9d4c8,0xb03a3a,0x2f7d5b,0xe0a63a,0x35373d,0x7d9cc0,0xd9724a,0xeeeae2,0x5b4a86],KUR=[0xc2375f,0xe39a2e,0x2b8a86,0x7b3f86,0xe6dcc6,0xc8553d,0x3d5fa8],PNC=[0x26334a,0x3b3f46,0x8a7a62,0x1d2026,0x55637a],TEAM=[0xd23b3b,0xf2f2ee];
const crowd={};for(const w in body){const g=mergeGeometries(body[w]),L=PPL.filter(p=>(p.kind||p.w)===w),n=L.length,im=new THREE.InstancedMesh(g,pplMat,n);im.frustumCulled=false;im.receiveShadow=true;
 const at=(k,z,f)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*z),z);L.forEach((p,i)=>a.set(f(p,i),i*z));g.setAttribute(k,a);return a},cc=(k,f)=>at(k,3,(p,i)=>{const c=C(f(p,i));return[c.r,c.g,c.b]});
 im.iA=at('iA',4,p=>[p.ph,p.am,p.sit,p.el]);im.iB=at('iB',3,p=>p.up);cc('cSkin',()=>pick1(SKINC));cc('cShirt',p=>p.sh??(w==='woman'?pick1(KUR):pick1(SHC)));cc('cPants',p=>p.pt??(w==='woman'?pick1([0xe9e2d3,0x2b2b33,0x44506a]):pick1(PNC)));cc('cHair',()=>pick1([0x14100e,0x1c1613,0x2a1d16]));cc('cShoe',()=>pick1([0xe9e7e2,0x2a2622,0x5a3e2a]));crowd[w]={im,L};scene.add(im)}
const blobT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),a=g.createRadialGradient(32,32,4,32,32,31);a.addColorStop(0,'rgba(0,0,0,.75)');a.addColorStop(.55,'rgba(0,0,0,.42)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const nCar=carRoots.length?carRoots.reduce((a,c)=>c.im.material===MAT.Tire?a+c.m.length:a,0):0,blob=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:blobT,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-12}),PPL.length+nCar+8);blob.frustumCulled=false;blob.renderOrder=1;scene.add(blob);
const poolT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),a=g.createRadialGradient(64,64,2,64,64,63);a.addColorStop(0,'rgba(255,255,255,.95)');a.addColorStop(.25,'rgba(255,255,255,.55)');a.addColorStop(.6,'rgba(255,255,255,.16)');a.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=a;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const poolM=new THREE.MeshBasicMaterial({map:poolT,color:0xffb870,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-16,fog:false}),flatG=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
const LP=[[-13,-28],[-13,22],[14,31],[30,31],[-10,31],[-26,34],[16,-24],[32,-24],[42,-32],[-34,44],[38,40],[38,18],[8,-34],[-8,-50],[8,-50],[-8,-38],[44,-6],...[-6,6].flatMap(x=>[-26,-34,-44,-54].map(z=>[x,z,5])),...[-120,-85,-42,12,55,105].map(x=>[x,-65,20]),...[-40,-10,24,60,100].map(z=>[-65,z,20]),...[-170,-215,150,200,250].map(x=>[x,-65,20]),[0,-58,20],[0,-14,22],[-28,-12,14],[50,47,30],[-46,55,30]];
const pools=new THREE.InstancedMesh(flatG,poolM,LP.length);{const m=new THREE.Matrix4();LP.forEach(([x,z,d=11],i)=>pools.setMatrixAt(i,m.compose(V(x,.13,z),new THREE.Quaternion(),V(d,1,d))))}pools.frustumCulled=false;pools.renderOrder=1;scene.add(pools);
const beamM=poolM.clone();beamM.color.set(0xffe9c4);const beams=new THREE.InstancedMesh(flatG,beamM,nCar+8);beams.frustumCulled=false;beams.renderOrder=1;scene.add(beams);
{const b=new THREE.Mesh(new THREE.BoxGeometry(14.5,.86,.05),MAT.DarkMetal);b.position.set(0,6.3,-61.21);scene.add(b)}
{const e=new THREE.Euler(0,0,0,'YXZ'),q=new THREE.Quaternion(),q0=new THREE.Quaternion(),m4=new THREE.Matrix4(),sv=V(0,0,0),sc=V(1,1,1);
var people=dt=>{soc.step(dt);let b=0,n=0;const t=soc.T;
 for(const w in crowd){const{im,L}=crowd[w];L.forEach((p,i)=>{im.iA.setXYZW(i,p.idle?t*.7+p.ph:p.ph,p.idle?.03*(1-p.sit):p.am,p.sit,p.el);im.iB.setXYZ(i,p.up[0],p.up[1],p.up[2]);
  m4.compose(sv.set(p.x,p.y,p.z),q.setFromEuler(e.set(p.rx||0,p.a,0)),sc.set(p.s,p.s,p.s));im.setMatrixAt(i,m4);if(p.s>0){m4.compose(sv.set(p.x,Math.max(.125,p.y>1?p.y+.02:0),p.z),q0,sc.set(.95*p.s,1,.95*p.s));blob.setMatrixAt(b++,m4)}});im.instanceMatrix.needsUpdate=true;im.iA.needsUpdate=true;im.iB.needsUpdate=true}
 const car=(x,z,dx,dz)=>{const a=Math.atan2(dx,dz);q.setFromAxisAngle(V(0,1,0),a);m4.compose(sv.set(x,.075,z),q,sc.set(2.9,1,5.6));blob.setMatrixAt(b++,m4);if(beamM.opacity>.01){m4.compose(sv.set(x+dx*6.4,.14,z+dz*6.4),q,sc.set(4.4,1,11));beams.setMatrixAt(n++,m4)}};
 soc.lanes.forEach((A,k)=>{const l=soc.LN[k],dx=l.ax==='x'?l.d:0,dz=l.ax==='z'?l.d:0;for(const c of A)if(!c.f){const x=dx?c.u*l.d:l.c,z=dz?c.u*l.d:l.c;q.setFromAxisAngle(V(0,1,0),Math.atan2(-dx,-dz));m4.compose(sv.set(x,.04,z),q,sc.set(1,1,1));for(const im of carModels[c.mi].ims)im.setMatrixAt(c.i,m4);car(x,z,dx,dz)}});
 for(const c of carModels)for(const im of c.ims)im.instanceMatrix.needsUpdate=true;
 for(const f of soc.fleet)if(f.z<800){m4.compose(sv.set(f.x,.075,f.z),q.setFromAxisAngle(V(0,1,0),f.a),sc.set(2.9,1,5.6));blob.setMatrixAt(b++,m4);if(beamM.opacity>.01&&f.st!=='parked'&&f.st!=='away'){m4.compose(sv.set(f.x+Math.sin(f.a)*6.4,.14,f.z+Math.cos(f.a)*6.4),q,sc.set(4.4,1,11));beams.setMatrixAt(n++,m4)}}
 blob.count=b;blob.instanceMatrix.needsUpdate=true;beams.count=n;beams.instanceMatrix.needsUpdate=true}}

/* ---------- floors, flats, highlights ---------- */
const KEY={available:['Available',0x35c4ff],reserved:['Reserved',0xffc12e],sold:['Sold',0xff5a70]};
const byId=Object.fromEntries(FL.map(f=>[f.flat,f])), flatAt=(f,u)=>byId[`${f}0${u+1}`];
const pickG=new THREE.Group(),fbox=new THREE.BoxGeometry(18.4,FH,18.4);
for(let f=0;f<FLOORS;f++){const m=new THREE.Mesh(fbox);m.position.y=BY+f*FH+FH/2;m.rotation.y=f*TW;m.userData.f=f+1;pickG.add(m)}
const base=new THREE.Mesh(new THREE.BoxGeometry(20,BY,20));base.position.y=BY/2;{const c=new THREE.Mesh(new THREE.BoxGeometry(11,5.3,9));c.position.set(0,2.65,-13);pickG.add(c)}pickG.add(base);pickG.updateMatrixWorld(true);
const hl=new THREE.Group(),hb=new THREE.Mesh(new THREE.BoxGeometry(18.6,FH,18.6),new THREE.MeshBasicMaterial({color:0x6cc0ff,transparent:true,opacity:.2,depthWrite:false,toneMapped:false}));
hl.add(hb,new THREE.LineSegments(new THREE.EdgesGeometry(hb.geometry),new THREE.LineBasicMaterial({color:0xffffff})));hl.visible=false;hl.renderOrder=5;scene.add(hl);
const strips=new THREE.InstancedMesh(new THREE.BoxGeometry(4.5,.26,.12),new THREE.MeshBasicMaterial({color:0xffffff}),112);strips.visible=false;strips.frustumCulled=false;tower.add(strips);
let filter='';
function setFilter(k){filter=k;strips.visible=!!k;let i=0;const m=new THREE.Matrix4(),c=C(0);for(const f of FL){const u=+f.flat.slice(-1)-1,fi=f.floor-1,sx=u%2?1:-1,sz=u<2?-1:1;
  m.makeRotationY(fi*TW).multiply(new THREE.Matrix4().makeTranslation(sx*4.75,0,sz*8.7));m.elements[13]=BY+fi*FH+.42;if(k!==f.status)m.scale(V(0,0,0));strips.setMatrixAt(i,m);strips.setColorAt(i,c.set(KEY[f.status][1]).multiplyScalar(1.6));i++}
 strips.instanceMatrix.needsUpdate=true;strips.instanceColor.needsUpdate=true}
function hiFloor(f){hl.visible=!!f;if(f){hl.position.y=BY+(f-1)*FH+FH/2;hl.rotation.y=(f-1)*TW}}

/* ---------- 360 interiors ---------- */
const pScene=new THREE.Scene(),pU={a:{value:null},b:{value:null},k:{value:1},o:{value:0},F:{value:V(0,0,-1)},R:{value:V(1,0,0)},E:{value:V(0,0,0)}};
const pMesh=new THREE.Mesh(new THREE.SphereGeometry(10,64,40),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,depthTest:false,depthWrite:false,uniforms:pU,
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);}',
 fragmentShader:HALLBOX+'uniform sampler2D a,b;uniform float k,o;uniform vec3 F,R,E;varying vec3 d;void main(){vec3 r=normalize(d);vec3 l=vec3(dot(r,R),r.y,dot(r,F));if(dot(E,E)>1e-6)l=hallDir(E,l+1e-5);vec2 u=hallUV(l);vec4 c=mix(texture2D(a,u),texture2D(b,u),k);gl_FragColor=vec4(c.rgb,c.a*o);}'}));pMesh.frustumCulled=false;pScene.add(pMesh);
const pc={};window.PANO??={};
const pSfx=small||renderer.capabilities.maxTextureSize<6144?'-s':'',pUse=[];
const pano=k=>{const i=pUse.indexOf(k);if(i>=0)pUse.splice(i,1);pUse.push(k);while(pUse.length>4){const o=pUse.shift(),q=pc[o];delete pc[o];q?.then(t=>{if(t!==pU.a.value&&t!==pU.b.value)t.dispose()},()=>{})}return pano1(k)};
const pano1=k=>pc[k]??=(async()=>{const f=k+pSfx;if(!PANO[f])await loadJS('data/pano-'+f+'.js');const im=new Image();im.src=PANO[f];await im.decode();delete PANO[f];const t=new THREE.Texture(im);t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.colorSpace=THREE.NoColorSpace;t.needsUpdate=true;renderer.initTexture(t);return t})().catch(e=>{delete pc[k];throw e});
let pk=0;async function showPano(room,t,cut){const k=pkey(room,t);const tx=await pano(k);if(cut||!pU.b.value){pU.a.value=pU.b.value=tx;pU.k.value=1}else{pU.a.value=pU.b.value;pU.b.value=tx;pU.k.value=0;pk=1}}

/* ---------- camera and stages ---------- */
const ctl=new OrbitControls(cam,cv);ctl.enableDamping=true;ctl.dampingFactor=.06;ctl.enablePan=false;ctl.rotateSpeed=.55;ctl.zoomSpeed=.7;ctl.maxPolarAngle=1.56;
const portrait=()=>innerWidth/innerHeight<1, HOME=()=>portrait()?[V(104,71,-275),V(0,43,0)]:[V(74,44,-176),V(0,47,0)];
let stage='overview',sel=null,room='hall',fly=null,look={y:0,p:0,ty:0,tp:0},auto=null,flr=14;
const ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
function flyTo(p,t,ms,done,fov=40){if(reduce)ms=1;const o=cam.position.clone().sub(ctl.target),q=p.clone().sub(t),a0=Math.atan2(o.x,o.z),a1=Math.atan2(q.x,q.z);
 fly={s:performance.now(),ms,t0:ctl.target.clone(),t1:t.clone(),r0:Math.hypot(o.x,o.z),r1:Math.hypot(q.x,q.z),y0:o.y,y1:q.y,a0,da:Math.atan2(Math.sin(a1-a0),Math.cos(a1-a0)),f0:cam.fov,f1:fov,done};ctl.enabled=false}
const hint=t=>{const h=$('#hint');h.textContent=t;h.style.opacity=t?1:0};
function frame(f,u){ // orientation of a corner flat
 const sx=u%2?1:-1,sz=u<2?-1:1,A=V(sx,0,0),B=V(0,0,sz);let n1=A,n2=B; // n2 = n1 rotated +90deg about Y
 const rot=v=>V(v.z,0,-v.x);if(rot(A).dot(B)<.5){n1=B;n2=A}
 const ax=V(0,1,0),g=(f-1)*TW;return{front:n1.clone().applyAxisAngle(ax,g),right:n2.clone().applyAxisAngle(ax,g),c:V(sx*3.75,0,sz*3.75).applyAxisAngle(ax,g).setY(BY+(f-1)*FH+1.95)}}
function toOverview(){stage='overview';sel=null;leave();hiFloor(0);flyTo(...HOME(),1800,()=>{ctl.autoRotate=!reduce});ui()}
const SPOTS={gate:['Main gate',V(11,5.5,-83),V(0,4.6,-52)],lobby:['Lobby',V(6.5,3.2,-23.5),V(0,3,-10)],court:['Sports court',V(-17.5,4.6,-37.6),V(-28,.8,-46.8)],park:["Kids' park",V(-19,4.2,8.5),V(-33,1,23)],cricket:['Cricket',V(46,5,-27.5),V(58,.9,-11.5)],pool:['Pool',V(43.5,5.5,13.5),V(29,1,1)],parking:['Parking',V(34.8,3.6,-47.6),V(16,1,-45.6)],club:['Clubhouse',V(-14,4.5,-27.5),V(-36,2.4,-13)]};
let spot='';
function toSpot(k){stage='society';spot=k;sel=null;leave();hiFloor(0);const[,p,t]=SPOTS[k],q=portrait()?t.clone().add(p.clone().sub(t).multiplyScalar(1.25)):p;flyTo(q,t,2200,()=>{ctl.autoRotate=!reduce&&k!=='lobby'},50);ui()}
function toBuilding(f){const was=stage;stage='building';sel=null;leave();if(f)flr=f;const y=BY+(flr-1)*FH+1.6;const o=cam.position.clone().setY(0);if(o.length()<20&&was==='inside'){const q=frame(flr,0);}
 const asp=innerWidth/innerHeight,dist=portrait()?(asp<.55?62:54):42;
 const a=was==='inside'&&lastOut?lastOut:o.normalize();flyTo(a.clone().multiplyScalar(dist).setY(y+7),V(0,y,0),1700);hiFloor(f?flr:0);preload();ui()}
let lastOut=null,walk=null;
function leave(){ctl.autoRotate=false;walk=null;U.pk.value=0;pU.E.value.set(0,0,0);if(pU.o.value>0){pU.o.value=0;tower.visible=true;U.cut.value=1;if(lastIn){cam.position.copy(lastIn.c).addScaledVector(lastOut,9);ctl.target.copy(lastIn.c)}cam.fov=40;cam.updateProjectionMatrix()}ctl.enableZoom=true}
let lastIn=null,token=0;
/* stand at the 360 point of the flat, with the building hidden */
function settle(){walk=fly=null;U.pk.value=0;pU.E.value.set(0,0,0);pU.F.value.copy(lastIn.front).negate();pU.R.value.copy(lastIn.right);pU.o.value=1;tower.visible=false;U.cut.value=0;cam.position.copy(lastIn.o)}
/* walk straight in through the balcony window; z is the distance still to go to the 360 point */
function walkIn(t){const k=clamp((t-walk.s)/3400,0,1),e=k*k*(3-2*k),z=lerp(-14.55,0,e),w=clamp((z+3.3)/3.3,0,1),x=lerp(-1.02,0,w*w*(3-2*w)),y0=Math.atan2(-pU.F.value.x,-pU.F.value.z);
 U.pk.value=Math.max(U.pk.value,clamp(k*5,0,1));pU.E.value.set(x,0,z);pU.o.value=clamp((z+6)/1.3,0,1);if(pU.o.value>=1)tower.visible=false;
 cam.position.copy(lastIn.o).addScaledVector(pU.R.value,x).addScaledVector(pU.F.value,z);cam.fov=lerp(46,portrait()?86:74,e);cam.updateProjectionMatrix();cam.rotation.set(0,y0,0,'YXZ');
 if(k>=1){settle();dn=null;look={y:y0,p:0,ty:y0-1.15,tp:-.1};auto=true;hint('Drag to look around')}}
async function toInside(id){const f=byId[id];if(!f)return;const from=stage,me=++token;stage='inside';sel=f;flr=f.floor;if(from!=='inside'||!roomsOf(f).includes(room))room='hall';const q=frame(f.floor,+id.slice(-1)-1);q.o=q.c.clone().addScaledVector(q.front,-.1).addScaledVector(q.right,-.7);lastIn=q;lastOut=q.front.clone().addScaledVector(q.right,.25).normalize();walk=null;ui();hiFloor(0);ctl.autoRotate=false;
 const load=showPano(room,tname,from!=='inside');
 const byWindow=from!=='inside'&&!reduce;
 const go=async()=>{if(!byWindow)$('#shade').style.opacity=1;hint('');try{await Promise.all([load,new Promise(r=>setTimeout(r,byWindow?0:320))])}catch(e){console.error(e);if(me!==token)return;$('#shade').style.opacity=0;toBuilding(flr);hint('This room could not load. Please try again.');return}
  if(me!==token)return;if(byWindow){pU.F.value.copy(q.front).negate();pU.R.value.copy(q.right);U.pO.value.copy(q.o);U.pF.value.copy(pU.F.value);U.pR.value.copy(q.right);walk={s:performance.now()};return}
  settle();cam.fov=portrait()?86:74;cam.updateProjectionMatrix();
  const y0=Math.atan2(-pU.F.value.x,-pU.F.value.z);look={y:y0+.35,p:-.08,ty:y0-1.15,tp:-.1};auto=!reduce;if(reduce)look.y=look.ty;$('#shade').style.opacity=0;hint('Drag to look around')};
 if(from==='inside')go();else{const g=q.o.clone().addScaledVector(q.right,-1.02).addScaledVector(q.front,3.55);flyTo(g.clone().addScaledVector(q.front,11),g,1700,go,46)}}
/* rooms of the sample flat: camera point and doorways in metres (x right, y away from the front windows) */
const ROOMS={hall:{n:'Hall',c:[6.75,3.55],a:.45,b:[4.45,0,10.65,5.4],d:{kitchen:[5.25,5.4],bed2:[7.17,5.4],bed1:[4.0,4.75],bath:[3.3,4.95]},v:4},kitchen:{n:'Kitchen',c:[5.2,7.45],a:-.45,f:84,b:[3.95,5.4,6.55,9.25],d:{hall:[5.25,5.4]}},bed1:{n:'Master bedroom',s:'Bedroom 1',c:[3.0,2.5],a:-1.15,b:[0,0,4.45,4.25],d:{hall:[4.1,4.3],bath:[3.5,4.3]},v:4},bed2:{n:'Bedroom 2',c:[8.1,6.55],a:.3,b:[6.55,5.4,10.65,9.25],d:{hall:[7.17,5.4]}},bath:{n:'Bathroom',c:[1.35,6.3],a:.7,f:86,b:[0,5.4,2.45,7.65],d:{bed1:[1.7,5.4],hall:[2.05,5.4]}},bed3:{n:'Bedroom 3',c:[-1.35,2.5],a:-1.2,b:[-4.25,0,-.05,4.25],d:{hall:[-.79,4.25]},m:3},bed4:{n:'Bedroom 4',c:[-1.75,6.6],a:-.2,b:[-4.25,5.4,-.05,9.25],d:{hall:[-.79,5.4]},m:4}};
const roomsOf=f=>Object.keys(ROOMS).filter(k=>(ROOMS[k].m||0)<=f.bhk),rn=k=>ROOMS[k].s||ROOMS[k].n;
const pkey=(k,t)=>k+'-'+(ROOMS[k].v?t:t==='morning'||t==='noon'?'day':'night');
const preload=()=>pano(pkey('hall',tname)).catch(()=>{});
const PB={x:-4.6,y:-2.3,w:15.6,h:11.856},planBox=f=>f.bhk<3?[-.25,-2.05,11.15,11.5]:[-4.55,-2.05,15.45,11.5];
const planSrc={};function planURL(b){return planSrc[b]??=(async()=>{const k='plan-'+b;if(!PANO[k])await loadJS('data/pano-'+k+'.js');return PANO[k]})().catch(e=>{delete planSrc[b];throw e})}
function planSVG(f,big){const[x,y,w,h]=planBox(f),Y=v=>-v;return`<svg class="plan" viewBox="${x} ${-y-h} ${w} ${h}" role="group" aria-label="Floor plan of this ${f.bhk} BHK flat"><image data-plan="${Math.min(4,Math.max(2,f.bhk))}" x="${3.2-7.8}" y="${-3.7-7.8*.76}" width="15.6" height="${15.6*.76}"/>${roomsOf(f).map(k=>{const b=ROOMS[k].b,cx=(b[0]+b[2])/2,cy=-(b[1]+b[3])/2+.95;return`<g data-room="${k}" role="button" tabindex="0" aria-label="${ROOMS[k].n}" class="${k===room?'on':''}"><rect x="${b[0]}" y="${-b[3]}" width="${b[2]-b[0]}" height="${b[3]-b[1]}"/>${big?`<rect class="tag" x="${cx-(rn(k).length*.14+.18)}" y="${cy-.29}" width="${rn(k).length*.28+.36}" height=".58" rx=".12"/><text x="${cx}" y="${cy+.15}">${rn(k)}</text>`:''}</g>`}).join('')}<g id="me"><path d="M0 0L-.75-1.5A1.7 1.7 0 0 1 .75-1.5Z"/><circle r=".24"/></g></svg>`}
function fillPlan(){document.querySelectorAll('image[data-plan]').forEach(i=>planURL(i.dataset.plan).then(u=>i.setAttribute('href',u)).catch(()=>{}))}
async function goRoom(k){if(stage!=='inside'||k===room)return;const me=++token;room=k;closePlan();ui();$('#shade').style.opacity=1;try{await Promise.all([showPano(k,tname,true),new Promise(r=>setTimeout(r,260))])}catch(e){hint('This room could not load. Please try again.')}if(me===token){settle();auto=false;look.y=look.ty=Math.atan2(-pU.F.value.x,-pU.F.value.z)-ROOMS[k].a;look.p=look.tp=-.16;cam.fov=portrait()?86:ROOMS[k].f||74;cam.updateProjectionMatrix();$('#shade').style.opacity=0}}
function openPlan(){const d=$('#plan'),R=roomsOf(sel);d.innerHTML=`<div class="plan-head"><h1 id="plan-title">Flat ${esc(sel.flat)}, ${sel.bhk} BHK</h1><button type="button" data-close autofocus>Close</button></div>${planSVG(sel,1)}<div class="plan-rooms" role="group" aria-label="Rooms">${R.map(k=>`<button type="button" data-room="${k}" aria-pressed="${k===room}">${rn(k)}</button>`).join('')}</div><p>Choose a room to step inside. Sample layout, sizes are indicative.</p>`;fillPlan();d.showModal()}
const closePlan=()=>{const d=$('#plan');if(d.open)d.close()};
const doorsEl=$('#doors'),dv=V(0,0,0);
function doorsUI(){const L=stage==='inside'&&sel?Object.keys(ROOMS[room].d).filter(k=>roomsOf(sel).includes(k)):[];if(stage==='inside'&&room==='hall')for(const k of['bed3','bed4'])if(roomsOf(sel).includes(k))L.push(k);
 doorsEl.innerHTML=L.map(k=>`<button type="button" data-room="${k}">${rn(k)}</button>`).join('')}
function doorsPos(){const on=stage==='inside'&&pU.o.value>0&&!walk;doorsEl.hidden=!on;if(!on)return;
 const R0=ROOMS[room],W=innerWidth,H=innerHeight,hdr=$('header'),pnl=$('#panel'),sheet=isSheetLayout();
 const topSafe=(hdr?hdr.getBoundingClientRect().bottom:60)+36;
 const botSafe=sheet&&pnl?Math.max(24,H-pnl.getBoundingClientRect().top+28):28;
 const rightSafe=!sheet&&pnl&&!collapsed?Math.max(24,W-pnl.getBoundingClientRect().left+24):28;
 const used=[],minGap=W<420?115:148;[...doorsEl.children].forEach((b,i)=>{const k=b.dataset.room,p=R0.d[k]||[3.2+i*.02,4.8],dx=p[0]-R0.c[0],dy=p[1]-R0.c[1],l=Math.hypot(dx,dy);dv.copy(pU.R.value).multiplyScalar(dx/l*5).addScaledVector(pU.F.value,dy/l*5);dv.y=-.35;dv.add(cam.position).project(cam);
  let sx=(dv.x+1)/2*W,sy=(1-dv.y)/2*H;const vis=dv.z<1&&sx>56&&sx<W-rightSafe-40&&sy>topSafe&&sy<H-botSafe;
  while(vis&&used.some(u=>Math.abs(u[0]-sx)<minGap&&Math.abs(u[1]-sy)<50))sy+=52;
  const vis2=vis&&sy<H-botSafe;if(vis2)used.push([sx,sy]);b.style.transform=`translate(-50%,-50%) translate(${sx}px,${sy}px)`;b.style.visibility=vis2?'visible':'hidden'});
 const f=cam.getWorldDirection(dv),ang=Math.atan2(f.dot(pU.R.value),f.dot(pU.F.value))*180/Math.PI;document.querySelectorAll('#me').forEach(g=>g.setAttribute('transform',`translate(${R0.c[0]} ${-R0.c[1]}) rotate(${ang})`))}

/* ---------- UI ---------- */
const isSheetLayout=()=>innerWidth<=860&&!(innerHeight<=560&&innerWidth>innerHeight);
let collapsed=false;
const chevronSVG='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
const cnt=k=>FL.filter(f=>f.status===k).length, esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const tapw=matchMedia('(pointer:coarse)').matches?'Tap':'Click',css=k=>`--c:var(--${k})`;
const spots=()=>`<div class="spots">${Object.entries(SPOTS).map(([k,v])=>`<button type="button" data-spot="${k}" aria-pressed="${stage==='society'&&spot===k}">${v[0]}</button>`).join('')}</div>`;
function panelShell(title,sub,body){
 const lbl=collapsed?'Show':'Hide';
 return`<div class="panel-head"><div class="panel-title"><h1>${title}</h1>${sub?`<p class="subtitle">${sub}</p>`:''}</div><button type="button" class="panel-toggle" data-toggle-panel aria-expanded="${!collapsed}" aria-controls="panel-body" aria-label="${collapsed?'Show details':'Hide details'}"><span class="lbl">${lbl}</span>${chevronSVG}</button></div><div class="panel-body" id="panel-body">${body}</div>`}
function setCollapsed(v){collapsed=!!v;document.body.classList.toggle('panel-collapsed',collapsed);const t=$('[data-toggle-panel]');if(t){t.setAttribute('aria-expanded',String(!collapsed));t.setAttribute('aria-label',collapsed?'Show details':'Hide details');const l=t.querySelector('.lbl');if(l)l.textContent=collapsed?'Show':'Hide'}size()}
function ui(){document.body.dataset.stage=stage;$('#back').hidden=stage==='overview';$('#back').textContent=stage==='inside'?'Back to building':'Full view';let title='',sub='',body='';
 if(stage==='overview'){title=`Tower ${esc(P.tower)}`;sub=`${FLOORS} floors, ${FL.length} flats`;body=`<div class="sts">`+Object.keys(KEY).map(k=>`<button type="button" class="st" style="${css(k)}" data-filter="${k}" aria-pressed="${filter===k}">${KEY[k][0]}<b>${cnt(k)}</b></button>`).join('')+`</div><button type="button" class="wide main" data-go="b">Go to building</button><h2>Walk around the society</h2>${spots()}`;hint(tapw+' the building to go closer')}
 if(stage==='society'){title=SPOTS[spot][0];sub='Drag to look around, pinch or scroll to zoom.';body=`${spots()}<button type="button" class="wide main" data-go="b">Go to building</button>`;hint('')}
 if(stage==='building'){title='Choose a floor';sub=`${tapw} a floor on the building, or pick a number.`;body=`<div class="floors"><button type="button" class="lob" data-spot="lobby">Lobby</button>${Array.from({length:FLOORS},(_,i)=>`<button type="button" data-floor="${i+1}" aria-label="Floor ${i+1}">${i+1}</button>`).join('')}</div><h2>Show on building</h2>`+`<div class="row">${Object.keys(KEY).map(k=>`<button type="button" data-filter="${k}" aria-pressed="${filter===k}">${KEY[k][0]}</button>`).join('')}</div>`;hint(tapw+' a floor to step inside')}
 if(stage==='inside'){const f=sel;title=`Flat ${esc(f.flat)}`;sub=`<span class="dot" style="${css(f.status)}">${KEY[f.status][0]}</span>`;
  body=`${planSVG(f)}<button type="button" class="wide" data-plan-open>Open full plan</button><div class="rooms">${roomsOf(f).map(k=>`<button type="button" data-room="${k}" aria-pressed="${k===room}">${rn(k)}</button>`).join('')}</div>
  <dl><div><dt>Layout</dt><dd>${f.bhk} BHK</dd></div><div><dt>Carpet area</dt><dd>${f.area} m²</dd></div><div><dt>Price</dt><dd>₹ ${f.price.toFixed(2)} Cr</dd></div><div><dt>Facing</dt><dd>${esc(f.facing)}</dd></div></dl>
  <h2>Flats on floor ${f.floor}</h2><div class="row">${[0,1,2,3].map(u=>flatAt(f.floor,u)).filter(Boolean).map(x=>`<button type="button" data-flat="${x.flat}" aria-pressed="${x===f}">${x.flat}</button>`).join('')}</div>
  <div class="row" style="margin-top:6px"><button type="button" data-step="-1" ${f.floor<2?'disabled':''}>Floor down</button><button type="button" data-step="1" ${f.floor>=FLOORS?'disabled':''}>Floor up</button></div>
  ${f.status==='sold'?'':`<button type="button" class="wide main" data-enq>${P.whatsapp?'Enquire on WhatsApp':'Copy enquiry text'}</button>`}<p class="note">Sample interior and layout. The view outside changes with the floor and side.</p>`}
 $('#panel').innerHTML=panelShell(title,sub,body);if(stage==='inside')fillPlan();doorsUI();updateOffset()}
$('#panel').addEventListener('click',async e=>{const b=e.target.closest('button,[data-room]');if(!b)return;const d=b.dataset;
 if('togglePanel'in d){setCollapsed(!collapsed);return}
 if(d.filter){setFilter(filter===d.filter?'':d.filter);ui()}else if(d.go)toBuilding();else if(d.spot)toSpot(d.spot);else if(d.floor)enterFloor(+d.floor);else if(d.flat)toInside(d.flat);
 else if(d.step)toInside(`${sel.floor+ +d.step}${sel.flat.slice(-2)}`);
 else if(d.room)goRoom(d.room);else if('planOpen'in d)openPlan();
 else if('enq'in d){const t=`Hi, I am interested in flat ${sel.flat} (floor ${sel.floor}, ${sel.bhk} BHK, ${sel.area} m²) in ${P.name} ${P.tower}. Please share details.`;
  if(P.whatsapp)open(`https://wa.me/${P.whatsapp}?text=${encodeURIComponent(t)}`,'_blank');else navigator.clipboard?.writeText(t).then(()=>b.textContent='Copied',()=>b.textContent=t)}});
$('#panel').addEventListener('pointerover',e=>{const f=e.target.dataset?.floor;if(f)hiFloor(+f)});$('#panel').addEventListener('pointerleave',()=>stage==='building'&&hiFloor(0));
function enterFloor(f,p){let u=3;const d=(p||cam.position).clone().applyAxisAngle(V(0,1,0),-(f-1)*TW);u=(d.z>0?2:0)+(d.x>0?1:0);toInside(`${f}0${u+1}`)}
const roomKey=e=>{const g=e.target.closest('g[data-room]');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();goRoom(g.dataset.room)}};$('#panel').addEventListener('keydown',roomKey);$('#plan').addEventListener('keydown',roomKey);
doorsEl.addEventListener('click',e=>{const b=e.target.closest('button');if(b)goRoom(b.dataset.room)});
$('#plan').addEventListener('click',e=>{const g=e.target.closest('[data-room]');if(g){if(g.dataset.room===room)closePlan();else goRoom(g.dataset.room)}else if(e.target.closest('[data-close]'))closePlan()});
if(!('closedBy'in HTMLDialogElement.prototype)){const dlg=$('#plan');let out=false;const isOut=e=>{const r=dlg.getBoundingClientRect();return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom};dlg.addEventListener('pointerdown',e=>{out=isOut(e)});dlg.addEventListener('pointerup',e=>{if(out&&isOut(e))dlg.close()})}
$('#back').onclick=()=>{token++;$('#shade').style.opacity=0;stage==='inside'?toBuilding(flr):toOverview()};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#plan').open&&stage!=='overview')$('#back').click()});
/* time switch */
let tw=null;const tb=[...document.querySelectorAll('#times button')];
function setTime(n){tname=n;tb.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===n));tw={s:performance.now(),a:copy(now),b:TIMES[n],e:0};if(stage==='inside')showPano(room,n).catch(()=>hint('This room could not load. Please try again.'));else if(stage==='building')preload()}
tb.forEach(b=>b.onclick=()=>setTime(b.dataset.t));
function apply(){scene.fog.density=now.fog;scene.fog.color.copy(now.hor2).lerp(now.hor,.25).lerp(now.top,.12);skyU.star.value=now.star;skyU.cov.value=now.cov;renderer.toneMappingExposure=now.exp;scene.environmentIntensity=now.env;glassFlat.envMapIntensity=now.env*(1-.72*now.star);
 sun.color.copy(now.col);sun.intensity=now.sunI;sun.position.copy(now.sun).multiplyScalar(300);sun.target.position.set(0,30,0);sun.position.y+=30;bounce.intensity=.22*now.env+.25*now.star;
 U.lit.value=now.lit;U.px.value=.95/now.exp;const d=now.top.clone().lerp(now.hor,.6);U.day.value.set(d.r,d.g,d.b).multiplyScalar(1-now.star*.93);lampM.emissiveIntensity=.05+now.lamp*2.6;tailM.emissiveIntensity=.1+now.lamp*3;ledM.emissiveIntensity=.1+now.lamp*1.5;pts.forEach(l=>{l.intensity=l.userData.i*now.lamp;l.visible=now.lamp>.01});poolM.opacity=.34*now.lamp;beamM.opacity=.42*now.lamp;pools.visible=beams.visible=now.lamp>.01;hb.material.opacity=.2-.13*now.star;if(bloom)bloom.strength=now.bloom;city.apply()}

/* ---------- picking ---------- */
const ray=new THREE.Raycaster(),mp=new THREE.Vector2();const pick=e=>{mp.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2);ray.setFromCamera(mp,cam);return ray.intersectObjects(pickG.children,false)[0]};
let dn=null,pinch0=0,fov0=74;const pts2=new Map();const tip=$('#tip');
const pinchDist=()=>{const v=[...pts2.values()];return v.length>=2?Math.hypot(v[0].x-v[1].x,v[0].y-v[1].y):0};
cv.addEventListener('pointerdown',e=>{if(stage==='inside'){pts2.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);if(pts2.size===2){pinch0=pinchDist();fov0=cam.fov;dn=null;return}}
 dn={x:e.clientX,y:e.clientY,ly:look.ty,lp:look.tp};auto=false;ctl.autoRotate=false;look.ty=look.y;look.tp=look.p;dn.ly=look.y;dn.lp=look.p});
cv.addEventListener('pointermove',e=>{
 if(stage==='inside'){
  if(pts2.has(e.pointerId))pts2.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts2.size>=2&&pinch0>0){const d=pinchDist();if(d>0){cam.fov=clamp(fov0*(pinch0/d),38,95);cam.updateProjectionMatrix()}tip.style.opacity=0;return}
  if(dn){const k=cam.fov/innerHeight*Math.PI/180*1.15;look.ty=dn.ly+(e.clientX-dn.x)*k;look.tp=clamp(dn.lp+(e.clientY-dn.y)*k,-1.1,1.1)}tip.style.opacity=0;return}
 if(dn||fly||e.pointerType!=='mouse'){tip.style.opacity=0;return}const h=pick(e);cv.style.cursor=h?'pointer':'grab';const f=h?.object.userData.f;hiFloor(stage==='building'?f:0);
 if(h){tip.textContent=!f?'Lobby':stage!=='building'?`${P.name} ${P.tower}`:`Floor ${f}, ${FL.filter(x=>x.floor===f&&x.status==='available').length} available`;tip.style.transform=`translate(${Math.min(e.clientX+16,innerWidth-190)}px,${e.clientY+16}px)`}tip.style.opacity=h?1:0});
addEventListener('pointerup',e=>{pts2.delete(e.pointerId);if(pts2.size<2)pinch0=0;const d=dn;dn=null;if(!d||e.target!==cv||fly||stage==='inside'||Math.hypot(e.clientX-d.x,e.clientY-d.y)>6)return;const h=pick(e);tip.style.opacity=0;if(!h){return}if(!h.object.userData.f)toSpot('lobby');else if(stage==='overview'||stage==='society')toBuilding();else enterFloor(h.object.userData.f,h.point)});
addEventListener('pointercancel',e=>{pts2.delete(e.pointerId);if(pts2.size<2)pinch0=0;dn=null});
cv.addEventListener('wheel',e=>{if(stage==='inside'){e.preventDefault();cam.fov=clamp(cam.fov+e.deltaY*.03,35,90);cam.updateProjectionMatrix()}},{passive:false});

/* ---------- post ---------- */
const comp=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4,stencilBuffer:true}));comp.addPass(new RenderPass(scene,cam));
let ao=null;if(!small){ao=new GTAOPass(scene,cam,4,4);ao.updateGtaoMaterial({radius:2.2,distanceExponent:1.4,thickness:2,scale:1.1,samples:12});ao.blendIntensity=.9;const ov=ao.overrideVisibility.bind(ao);ao.overrideVisibility=()=>{ov();cityMeshes.forEach(m=>m.visible=false)};comp.addPass(ao)}
const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.2,.5,1);comp.addPass(bloom);comp.addPass(new OutputPass());
let pr=Math.min(devicePixelRatio||1,small?1.6:1.5);
const room360=()=>stage==='inside'&&pU.o.value>0&&!walk;
let lastW=0,lastH=0,lastIn3=null,lastPR=0,lastOx=-1,lastOy=-1,lastOffSt='';
function updateOffset(){const w=innerWidth,h=innerHeight,shortLand=h<=560&&w>h,sheet=isSheetLayout();
 if(collapsed&&!sheet&&!shortLand){collapsed=false;document.body.classList.remove('panel-collapsed')}
 if(stage==='inside'){if(lastOx!==0||lastOy!==0||lastOffSt!==stage){lastOx=0;lastOy=0;lastOffSt=stage;cam.clearViewOffset()}return}
 const pnl=$('#panel'),r=pnl?pnl.getBoundingClientRect():null;
 const ox=sheet?0:Math.round(r&&!collapsed?Math.min(r.width*0.42,w*0.16):0);
 const oy=sheet?Math.round(r&&!collapsed?Math.min(r.height*0.36,h*0.18):0):0;
 if(ox!==lastOx||oy!==lastOy||lastOffSt!==stage||w!==lastW||h!==lastH){lastOx=ox;lastOy=oy;lastOffSt=stage;cam.setViewOffset(w,h,ox,oy,w,h)}}
function size(){const w=innerWidth,h=innerHeight,in3=room360(),dpr=in3?Math.min(devicePixelRatio||1,2):pr;
 const resized=w!==lastW||h!==lastH||in3!==lastIn3||dpr!==lastPR;
 if(resized){lastW=w;lastH=h;lastIn3=in3;lastPR=dpr;lastOx=-1;lastOy=-1;renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);comp.setPixelRatio(in3?Math.min(pr,1):pr);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()}
 updateOffset()}
addEventListener('resize',size);
addEventListener('orientationchange',()=>setTimeout(size,150));
if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(innerWidth!==lastW||innerHeight!==lastH)size()});

/* ---------- loop ---------- */
let ppl0=0,last=performance.now(),slow=0,frames=0,lvl=0,vs='';
function step(t){const dt=Math.min(.05,(t-last)/1000);U.cut.value=tower.visible&&Math.hypot(cam.position.x,cam.position.z)>100?1:0;U.T.value+=dt;skyU.T.value+=dt;
 if(vs!==stage+room360()){vs=stage+room360();size()}
 city.step(U.T.value);
 if(tw){const k=clamp((t-tw.s)/(reduce?1:1400),0,1),e=ease(k);for(const n in now){const a=tw.a[n],b=tw.b[n];if(b.isVector3)now[n].copy(a).lerp(b,e).normalize();else if(b.isColor)now[n].copy(a).lerp(b,e);else now[n]=lerp(a,b,e)}apply();if(k>=1||++tw.e%8===0){bakeEnv()}renderer.shadowMap.needsUpdate=true;if(k>=1)tw=null}
 if(pk&&pU.k.value<1)pU.k.value=Math.min(1,pU.k.value+dt/1.2);
 if(!ppl0){for(let i=0;i<40;i++)soc.step(.05);ppl0=1;people(0)}else if(!reduce)people(dt)
 if(walk)walkIn(t);
 else if(stage==='inside'&&pU.o.value>0){const r=auto?1.1:9;look.y+=(look.ty-look.y)*Math.min(1,dt*r);look.p+=(look.tp-look.p)*Math.min(1,dt*r);cam.rotation.set(look.p,look.y,0,'YXZ')}
 else if(fly){const k=clamp((t-fly.s)/fly.ms,0,1),e=ease(k),a=fly.a0+fly.da*e,r=lerp(fly.r0,fly.r1,e);ctl.target.lerpVectors(fly.t0,fly.t1,e);cam.position.set(ctl.target.x+Math.sin(a)*r,ctl.target.y+lerp(fly.y0,fly.y1,e),ctl.target.z+Math.cos(a)*r);cam.fov=lerp(fly.f0,fly.f1,e);cam.updateProjectionMatrix();cam.lookAt(ctl.target);if(k>=1){const d=fly.done;fly=null;if(stage!=='inside'){ctl.enabled=true;ctl.minDistance=stage==='building'?24:stage==='society'?5:60;ctl.maxDistance=stage==='building'?56:stage==='society'?48:portrait()?325:220}d?.()}}
 else if(stage!=='inside'){ctl.update(dt);if(cam.position.y<2.2)cam.position.y=2.2}
 last=t}
function draw(){doorsPos();comp.render();if(pU.o.value>0){renderer.setRenderTarget(null);renderer.autoClear=false;renderer.render(pScene,cam);renderer.autoClear=true}}
let stop=false;function loop(t){if(stop)return;requestAnimationFrame(loop);const d=t-last;step(t);draw();
 if(!document.hidden&&d<400&&++frames>20){slow=slow*.95+d*.05;if(frames>90&&slow>36&&lvl<3){lvl++;frames=0;slow=16;if(lvl===1&&ao)ao.enabled=false;else pr=Math.max(Math.min(devicePixelRatio||1,1)*.8,pr*.8);size()}}}
apply();bakeEnv();tb.forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===tname));setFilter('');ui();
{const[p,t]=HOME();ctl.autoRotateSpeed=.35;ctl.target.copy(t);cam.position.copy(p).multiplyScalar(1.35).setY(105);cam.lookAt(t);size();flyTo(p,t,3200,()=>{ctl.autoRotate=!reduce&&stage==='overview'})}
renderer.shadowMap.needsUpdate=true;
if(window.__TEST)window.__api={soc,scene,sim:(n,f)=>{for(let i=0;i<n*20;i++){soc.step(.05);f&&f()}people(0)},toSpot,goRoom,openPlan,step,draw,setTime,toBuilding,toInside,toOverview,enterFloor,cam,ctl,pano,get stage(){return stage},get fly(){return fly},info:renderer.info,finish(){for(let i=0;i<2;i++){const t=performance.now()+1e5*(i+1);last=t-16;step(t);}last=performance.now()},spin(y,p){auto=false;look.y=look.ty=y;look.p=look.tp=p},look:()=>look};
else requestAnimationFrame(loop);
bar.style.width='100%';$('#load').style.opacity=0;setTimeout(()=>$('#load').remove(),900);
})();
