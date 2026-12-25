/* The city around the society: blocks, streets, traffic and trees. Facades, trees and ground come from pictures made in Blender (data/city-tex.js). */
window.CITY={async make({THREE,V,C,M,U,now,cut,small,renderer,mergeGeometries}){
const X=window.CITYTEX,rr=(()=>{let a=91;return()=>{a=(a*16807)%2147483647;return a/2147483647}})(),pick=a=>a[Math.floor(rr()*a.length)],R=(a,b)=>a+(b-a)*rr();
const img=async u=>{const i=new Image();i.src=u;await i.decode();return i},aniso=Math.min(small?2:8,renderer.capabilities.getMaxAnisotropy());
const px=(i,s)=>{const c=document.createElement('canvas');c.width=c.height=s;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0,s,s);return g.getImageData(0,0,s,s).data};
const arr=(d,s,n,srgb)=>{const t=new THREE.DataArrayTexture(d,s,s,n);t.format=THREE.RGBAFormat;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=aniso;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
/* facade pictures: colour + depth, then relief + tint area + glass */
const S1=small?512:1024,S2=512,fi=await Promise.all(X.fc.map(img)),mi=await Promise.all(X.fm.map(img)),A1=new Uint8Array(S1*S1*4*8),A2=new Uint8Array(S2*S2*4*8);
for(let l=0;l<8;l++){const a=px(fi[l],S1),b=px(mi[l],S1),c=px(mi[l],S2),o1=l*S1*S1*4,o2=l*S2*S2*4;for(let i=0;i<S1*S1*4;i+=4){A1[o1+i]=a[i];A1[o1+i+1]=a[i+1];A1[o1+i+2]=a[i+2];A1[o1+i+3]=b[i+2]}
 const h=(x,y)=>c[(((y+S2)%S2)*S2+(x+S2)%S2)*4+2];for(let y=0;y<S2;y++)for(let x=0;x<S2;x++){const i=(y*S2+x)*4,dx=Math.max(-90,Math.min(90,(h(x-1,y)-h(x+1,y))*1.1)),dy=Math.max(-90,Math.min(90,(h(x,y+1)-h(x,y-1))*1.1));A2[o2+i]=128+dx;A2[o2+i+1]=128+dy;A2[o2+i+2]=c[i+1];A2[o2+i+3]=c[i]}}
const fC=arr(A1,S1,8,true),fM=arr(A2,S2,8,false);
const gs=small?512:1024,gi=await Promise.all(X.gr.map(img)),G=new Uint8Array(gs*gs*16);gi.forEach((i,l)=>G.set(px(i,gs),l*gs*gs*4));const gT=arr(G,gs,4,true);
const atlas=new THREE.Texture(await img(X.at));atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=aniso;atlas.needsUpdate=true;
const bark=await Promise.all(X.bk.map(async u=>{const t=new THREE.Texture(await img(u));t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t}));
X.fc=X.fm=X.gr=X.at=X.bk=null;
const uni={uFC:{value:fC},uFM:{value:fM},uG:{value:gT},uAt:{value:atlas},uSun:{value:now.sun},uSk:{value:1}},out=new THREE.Group(),hideAO=[];

/* ---------- plan of the blocks ---------- */
const N=13,P=116,cell=i=>i===0?[-72,92]:i>0?[92+(i-1)*P,92+i*P]:[-72+i*P,-72+(i+1)*P],types=new Uint8Array(64*64*4);
const B=[],tanks=[],trees=[],lamps=[];/* B: x,z,w,h,d,layer,tint,shop,rot */
const TINT=[0xf3e6cf,0xefd9b4,0xf0cfae,0xe9c3a0,0xf4ecd8,0xdfe6d2,0xcfe0df,0xd7dfea,0xf1d9d2,0xffffff,0xf7f3ea,0xe6dccb,0xd9b99a,0xe8e2b8],TC=TINT.map(h=>C(h)),W=C(0xffffff);
const add=(x,z,w,h,d,l,t,shop=0,rot=0)=>{const bay=l===4||l===5?3:3.4;if(l<8){w=Math.max(2,Math.round(w/bay))*bay;d=Math.max(2,Math.round(d/bay))*bay;const fh=l===4||l===5?3.8:3.2;h=Math.max(1,Math.round((h-shop*4)/fh))*fh+shop*4}B.push([x,z,w,h,d,l,t,shop,rot]);return[w,h,d]};
const roof=(x,z,w,h,d,t,big)=>{const a=R(3,4.5),c=R(3,4.2),ox=R(-.25,.25)*w,oz=R(-.25,.25)*d;B.push([x+ox,z+oz,a,h+2.9,c,8,t,0,0]);const n=big?4:1+Math.floor(rr()*3);for(let i=0;i<n;i++)tanks.push([x+R(-.38,.38)*w,h,z+R(-.38,.38)*d,rr()<.62?0:1,R(.85,1.25)])};
const lowrise=(x,z,w,d,far)=>{const t=pick(TC),fl=2+Math.floor(rr()*rr()*4.2+rr()),shop=rr()<.45?1:0,l=rr()<.62?2:rr()<.5?0:rr()<.6?6:1,q=add(x,z,w,fl*3.2+shop*4*.9,d,l,l===6?W:t,shop);if(!far)roof(x,z,q[0],q[1],q[2],t)};
const tower=(x,z,h,l,t,far)=>{const w=R(17,24),d=R(15,20),q=add(x,z,w,h,d,l,t,0);if(rr()<.75)add(x,z,q[0]*.55,h*.985,q[2]+R(4,8),l,t,0);if(rr()<.5)add(x,z,q[0]+R(4,8),h*.96,q[2]*.5,l,t,0);if(!far){roof(x,z,q[0],q[1],q[2],t,1);B.push([x,z,q[0]*.4,q[1]+4.4,q[2]*.4,8,t,0,0])}};
for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++){const[x0,x1]=cell(i),[z0,z1]=cell(j),ring=Math.max(Math.abs(i),Math.abs(j)),cx=(x0+x1)/2,cz=(z0+z1)/2;let ty;const k=((j+32)*64+i+32)*4,far=ring>5;
 if(!ring){types.set([1,0,0,255],k);continue}
 const q=rr();
 if(ring===1)ty=j===-1&&i===0?4:i===1&&j===0?3:i===-1&&j===0?1:3;else if(ring===2)ty=q<.3?0:q<.7?3:q<.84?1:5;else ty=q<.36?0:q<.66?3:q<.8?5:q<.9?1:2;
 types.set([ty,Math.floor(rr()*255),0,255],k);
 const a=x0+10,b=x1-10,c=z0+10,d=z1-10;
 if(ty===3){for(const z of far?[c+9,cz,d-9]:[c+8,c+26,d-26,d-8]){let x=a;while(x<b-9){const w=R(9,17);if(x+w<b+3&&rr()<.94)lowrise(x+w/2,z+R(-1,1),w-R(.4,1.6),far?R(14,22):R(11,15),far);x+=w}}for(let n=0;n<(far?3:9);n++)trees.push([R(a,b),R(cz-5,cz+5),R(1.3,1.9)])}
 else if(ty===0){const n=2+Math.floor(rr()*3),t=pick(TC),l=pick([0,0,1,1,3,6]),h=(ring<3?R(24,46):R(30,88)),ps=[[cx-26,cz-24],[cx+26,cz+24],[cx+26,cz-24],[cx-26,cz+24]];for(let m=0;m<n;m++)tower(ps[m][0]+R(-4,4),ps[m][1]+R(-4,4),h*R(.92,1.05),l,l===6?W:t,far);for(let m=0;m<(far?6:22);m++)trees.push([pick([R(a,b),pick([a,b])]),pick([R(c,d),pick([c,d])]),R(1.4,2.1)])}
 else if(ty===5){const n=ring<3?2:1+Math.floor(rr()*3);for(let m=0;m<n;m++){const x=cx+(m-(n-1)/2)*32+R(-3,3),z=cz+R(-14,14),h=ring<3?R(20,34):R(34,128),l=rr()<.6?4:5,t=l===4?C(pick([0xffffff,0xd6e6f2,0xe2f0ea,0xcfd6e2])):pick(TC),w=R(24,34),e=R(20,30),q=add(x,z,w,h,e,l,t,0);B.push([x,z,q[0]*.6,q[1]+4,q[2]*.55,8,t,0,0]);if(rr()<.5)add(x+R(-4,4),z+R(-4,4),w+9,R(9,16),e+9,l===4?5:4,t,0)}for(let m=0;m<(far?4:12);m++)trees.push([pick([a,b,R(a,b)]),pick([c,d]),R(1.2,1.8)])}
 else if(ty===1||ty===4){for(let m=0;m<(far?16:ring===1?62:44);m++){const x=R(a-2,b+2),z=R(c-2,d+2),r=Math.hypot(x-cx,(z-cz)*1.25);if(ty===4&&r<41||Math.abs(r-(ty===4?44:30))<3||(ty===1&&r<11))continue;trees.push([x,z,R(1.5,2.5)])}}
 else for(let m=0;m<8;m++)trees.push([R(a,b),R(c,d),R(1.1,1.9)])}
/* street trees and lamps */
const lines=[];for(let k=0;k<=N;k++){lines.push(92+k*P,-72-k*P)}const gap=c=>lines.some(l=>Math.abs(l-c)<13);
for(const l of lines)for(const s of[-1,1])for(const ax of[0,1]){const main=l===-72,o=l+s*(main?11.5:7.2);for(let u=-1000;u<1000;u+=R(11,17)){const x=ax?o:u,z=ax?u:o,r=Math.hypot(x,z);if(gap(u)||r>950||(x>-66&&x<80&&z>-66&&z<80)||rr()<.18+r/2400)continue;trees.push([x,z,R(1.25,1.95)])}
 if(!main)for(let u=-464;u<=464;u+=29){const x=ax?o:u,z=ax?u:o;if(gap(u)||(s<0)===(Math.round(u/29)%2===0)||(x>-66&&x<86&&z>-66&&z<86))continue;lamps.push([x,z,ax?-s:0,ax?0:-s])}}

/* ---------- buildings ---------- */
const HEAD=`precision highp sampler2DArray;uniform sampler2DArray uFC,uFM;uniform vec3 uSun;varying vec2 vC;varying vec3 vF,vBT;varying vec4 vD,vI;varying vec3 vG;varying vec2 vR2;vec4 gM=vec4(.5,.5,0.,0.);vec2 gCell=vec2(0.);float gShop=0.;`;
const facade=M({color:0xffffff,roughness:.86},{vhead:'attribute vec4 iD,iT;attribute vec4 iC;varying vec2 vC;varying vec3 vF,vBT;varying vec4 vD,vI;varying vec3 vG;varying vec2 vR2;',
 vert:'vec3 lp=position*iD.xyz,n0=normal;vec3 Tl=vec3(n0.z,0.,-n0.x);float hw=abs(n0.x)>.5?iD.z:iD.x;vF=vec3(dot(lp,Tl)+hw*.5,lp.y,abs(n0.y));vBT=mat3(instanceMatrix[0].xyz/iD.x,vec3(0.,1.,0.),instanceMatrix[2].xyz/iD.z)*Tl;vD=iD;vI=iT;vC=iC.xy;vG=vec3(iC.zw,0.);vR2=lp.xz;',
 head:HEAD,color:`if(vG.y>.5){${cut}}
 float L=vD.w,sd=vI.a;vec3 tint=vI.rgb;
 if(vF.z>.5){vec2 e=vD.xz*.5-abs(vR2);float m=min(e.x,e.y);float rn=fbm(vR2*.35+sd*50.);diffuseColor.rgb=mix(vec3(.44,.42,.39),mix(vec3(.50,.47,.43),vec3(.42,.24,.18),step(.72,sd)),smoothstep(.3,.7,rn))*(.72+.5*vn(vR2*2.));diffuseColor.rgb=mix(diffuseColor.rgb*(.5+.5*smoothstep(.3,1.7,m)),tint*.62,1.-smoothstep(.26,.32,m));}
 else if(L>7.5){diffuseColor.rgb=tint*.62*(.8+.3*fbm(vec2(vF.x*1.5,vF.y*.4)+sd*9.));}
 else{vec2 p=vF.xy,ts=(L>3.5&&L<5.5)?vec2(12.,15.2):vec2(13.6,12.8);vec2 dx=dFdx(p),dy=dFdy(p);float off4=floor(sd*4.)*.25;
  if(vG.x>.5){if(p.y<4.){L=7.;ts=vec2(16.,4.);gShop=1.;off4=floor(sd*8.)*.25;}else p.y-=4.;}
  vec2 s2=vec2(1.,-1.)/ts,uv=p*s2+vec2(off4,gShop>.5?0.:off4);dx*=s2;dy*=s2;
  vec4 c=textureGrad(uFC,vec3(uv,L),dx,dy);gM=textureGrad(uFM,vec3(uv,L),dx,dy);gCell=floor(p/(ts*.25))+floor(sd*vec2(971.,577.));
  float dist=distance(wP,cameraPosition),sh=1.;
  if(dist<520.){vec3 S=normalize(uSun);float sz=dot(S,N0);if(sz>.06){vec2 st=vec2(dot(S,normalize(vBT)),S.y)/sz;st*=min(1.,2.6/length(st));for(int i=0;i<3;i++){float dz=i==0?.28:i==1?.62:1.15;vec4 o=textureGrad(uFC,vec3(uv+st*dz*s2,L),dx,dy);sh*=1.-smoothstep(.72,.95,(o.a-c.a)*2.6/dz)*.62;}}sh=mix(sh,1.,smoothstep(380.,520.,dist));}
  diffuseColor.rgb=c.rgb*mix(vec3(1.),tint,gM.b)*sh*1.04;diffuseColor.rgb*=.86+.2*fbm(vec2(vF.x*.12+sd*40.,vF.y*.07));diffuseColor.rgb*=1.-.35*exp(-vF.y*1.1)*(1.-gShop);}`,
 rough:'roughnessFactor=mix(roughnessFactor,.1,smoothstep(.75,.95,gM.a));',
 normal:'metalnessFactor=smoothstep(.75,.95,gM.a)*(vD.w>3.5&&vD.w<4.5?.62:.28);if(vF.z<.5&&vD.w<7.5){vec2 nn=(gM.rg*2.-1.)*1.1;normal=normalize((viewMatrix*vec4(N0+normalize(vBT)*nn.x+vec3(0.,nn.y,0.)+(vec3(h1(gCell+3.),h1(gCell+5.),h1(gCell+8.))-.5)*.03*gM.a,0.)).xyz);}',
 emit:'if(vF.z<.5&&vD.w<7.5){float r=h1(gCell+17.),of=step(3.5,vD.w)*step(vD.w,5.5);float on=gShop>.5?smoothstep(.15,.5,uLit):step(r,uLit*(.55+.5*h1(floor(vC*.1)))*(1.-.5*of))*smoothstep(.12,.45,uLit);vec3 lc=mix(vec3(1.,.63,.31),vec3(.86,.92,1.),step(.72-.3*of,h1(gCell+5.)));totalEmissiveRadiance+=on*lc*smoothstep(.3,.65,gM.a)*(.25+pow(h1(gCell+23.),1.6))*(gShop>.5?1.1*diffuseColor.rgb+.25:vec3(1.15-.45*of));}'},false,uni);
{const n=B.length,g=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);{const p=g.attributes.normal,ix=g.index.array,I=[];for(let i=0;i<ix.length;i+=3)if(p.getY(ix[i])>-.5)I.push(ix[i],ix[i+1],ix[i+2]);g.setIndex(I)}
 const D=new Float32Array(n*4),T=new Float32Array(n*4),K=new Float32Array(n*4),im=new THREE.InstancedMesh(g,facade,n),m=new THREE.Matrix4(),q=new THREE.Quaternion();
 B.forEach(([x,z,w,h,d,l,t,s,r],i)=>{D.set([w,h,d,l],i*4);T.set([t.r,t.g,t.b,rr()],i*4);K.set([x,z,s,h>21&&Math.hypot(x,z)<345?1:0],i*4);im.setMatrixAt(i,m.compose(V(x,0,z),q.setFromAxisAngle(V(0,1,0),r),V(w,h,d)))});
 g.setAttribute('iD',new THREE.InstancedBufferAttribute(D,4));g.setAttribute('iT',new THREE.InstancedBufferAttribute(T,4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(K,4));im.frustumCulled=false;out.add(im);hideAO.push(im);
 /* shadows on the ground: every box pressed flat along the sun direction, drawn once per pixel with the stencil */
 const nb=B.filter(b=>Math.hypot(b[0],b[1])<760).length,sg=g.clone(),sm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uSun:uni.uSun,uSk:uni.uSk,uCut:U.cut},polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,stencilWrite:true,stencilFunc:THREE.EqualStencilFunc,stencilRef:0,stencilZPass:THREE.IncrementStencilOp,side:THREE.DoubleSide,
  vertexShader:'attribute vec4 iC;uniform vec3 uSun;varying float vd;varying vec2 vC;varying float vk;void main(){vec4 w=instanceMatrix*vec4(position,1.);vec2 s=uSun.xz/max(uSun.y,.16);w.xz-=s*w.y;w.y=.012;vd=length(w.xz);vC=iC.xy;vk=iC.w;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform float uSk;varying float vd;void main(){gl_FragColor=vec4(.012,.02,.045,uSk*(1.-smoothstep(420.,760.,vd)));}'});
 const si=new THREE.InstancedMesh(sg,sm,n);si.instanceMatrix=im.instanceMatrix;si.frustumCulled=false;si.renderOrder=-2;out.add(si);hideAO.push(si)}
{const m=new THREE.Matrix4(),mk=(g,mat,L,f)=>{const im=new THREE.InstancedMesh(g,mat,L.length);L.forEach((l,i)=>im.setMatrixAt(i,f(l,m)));im.frustumCulled=false;out.add(im);hideAO.push(im);return im},q=new THREE.Quaternion();
 const cyl=new THREE.CylinderGeometry(.62,.66,1.35,9).translate(0,.95,0),leg=new THREE.BoxGeometry(1,.3,1).translate(0,.15,0),tg=mergeGeometries([cyl,leg]);const ti=mk(tg,M({color:0xffffff,roughness:.6}),tanks,([x,y,z,b,s])=>m.compose(V(x,y,z),q.identity(),V(s,s,s)));tanks.forEach((t,i)=>ti.setColorAt(i,C(t[3]?0xdcdcd4:0x17181a)));
 const pole=new THREE.CylinderGeometry(.07,.1,7.4,5).translate(0,3.7,0),arm=new THREE.BoxGeometry(.08,.08,1.9).translate(0,7.4,.85),hd=new THREE.BoxGeometry(.26,.1,.7).translate(0,7.38,1.9);
 const lm=([x,z,a,b])=>m.compose(V(x,0,z),q.setFromAxisAngle(V(0,1,0),Math.atan2(a,b)),V(1,1,1));mk(mergeGeometries([pole,arm]),M({color:0x4b4f52,roughness:.5,metalness:.5}),lamps,lm);mk(hd,M({color:0xe8e4da,roughness:.4},{emit:'totalEmissiveRadiance+=vec3(1.,.72,.42)*uLit*5.;'}),lamps,lm)}

/* ---------- ground ---------- */
const tyT=new THREE.DataTexture(types,64,64);tyT.needsUpdate=true;uni.uTy={value:tyT};
const ground=M({color:0xffffff,roughness:.93},{head:`precision highp sampler2DArray;uniform sampler2DArray uG;uniform sampler2D uTy;float gW=0.;
 float rd(float c){return c>10.?abs(mod(c-92.+58.,116.)-58.):abs(mod(-72.-c+58.,116.)-58.);}
 float ci(float c){return c>92.?1.+floor((c-92.)/116.):c<-72.?-1.-floor((-72.-c)/116.):0.;}
 float cc(float c){float i=ci(c);return i>0.?92.+(i-.5)*116.:i<0.?-72.+(i+.5)*116.:10.;}
 vec3 gt(vec2 p,float l){return texture(uG,vec3(p,l)).rgb;}`,
 color:`vec2 q=wP.xz;vec2 r=vec2(rd(q.x),rd(q.y));vec2 hw=vec2(q.x<10.&&q.x>-130.?8.:5.5,q.y<10.&&q.y>-130.?8.:5.5);vec2 k=r-hw;float d=min(k.x,k.y),aa=max(fwidth(q.x),fwidth(q.y))*.8+.02;
 vec4 ty=texture2D(uTy,(vec2(ci(q.x),ci(q.y))+32.5)/64.)*255.;float t=floor(ty.r+.5);vec2 l=q-vec2(cc(q.x),cc(q.y));float n=fbm(q*.045),n2=fbm(q*.31);
 vec3 gr=gt(q/7.,1.)*vec3(.62,1.02,.38)*(.72+.6*n)*1.15,grF=gt(q/2.1,1.);gr*=.6+grF.g*3.2;vec3 pv=gt(q/3.1,2.)*vec3(1.35,1.6,1.93),co=gt(q/5.,3.)*vec3(1.05,1.1,1.15)*(.7+.5*n2),a1=gt(q/6.,0.),a2=gt(q.yx/9.3+.37,0.),as=mix(max(a1,a2),(a1+a2)*.5,.35)*(.5+.4*fbm(q*.09));
 vec3 dirt=mix(gt(q/6.,1.)*vec3(1.5,1.2,1.05),gr,smoothstep(.45,.6,n));vec3 lot;
 if(t<.5){float g=smoothstep(.47,.5,n);lot=mix(pv*.9,gr,g);}
 else if(t<1.5||t>3.5&&t<4.5){lot=gr;vec2 e=vec2(l.x,l.y*1.25);float a=length(e);float pr=t<2.?30.:44.;float pth=1.-smoothstep(1.4,1.6+aa,abs(a-pr));if(t<2.)pth=max(pth,(1.-smoothstep(1.1,1.3+aa,min(abs(l.x+l.y),abs(l.x-l.y))*.707)))*step(8.,a),pth=max(pth,1.-smoothstep(9.,9.2,a));lot=mix(lot,pv*1.05,pth);if(t>2.){float wv=a+4.*fbm(q*.05)-2.;gW=1.-smoothstep(38.,38.4,wv);lot=mix(lot,mix(vec3(.05,.10,.09),vec3(.03,.07,.08),n),gW);lot*=1.-.3*smoothstep(40.,38.4,wv)*(1.-gW);}}
 else if(t<2.5)lot=dirt;else if(t<3.5)lot=mix(co*.8,dirt*.9,smoothstep(.5,.62,n));else lot=mix(as*1.25,pv,step(.5,fract(ty.g*.13)));
 vec3 side=pv*(.92+.2*n2);vec3 col=mix(side,lot,smoothstep(3.2,3.2+aa,d));col*=1.-.4*(1.-smoothstep(.0,.16+aa,abs(d-3.2)))*step(aa,.6);
 float road=1.-smoothstep(-aa,aa,d);vec3 rc=as;bool inter=k.x<0.&&k.y<0.;
 if(!inter){float a=k.x<k.y?q.x:q.y,b=k.x<k.y?q.y:q.x,ac=k.x<k.y?r.x:r.y,oc=k.x<k.y?k.y:k.x,w=k.x<k.y?hw.x:hw.y;float al=max(fwidth(b),.01);
  float ln=(1.-smoothstep(.07,.09+aa,ac))*step(fract(b/9.),.42)*step(7.,oc);ln=max(ln,1.-smoothstep(.06,.08+aa,abs(ac-w+.45)));float z=step(1.2,oc)*step(oc,4.2)*smoothstep(.0,al,abs(fract((k.x<k.y?q.x:q.y)/1.1)-.5)-.25);ln=max(ln*step(4.6,oc),z*step(ac,w-.5));ln=max(ln,step(4.9,oc)*step(oc,5.3)*step(ac,w-.4));rc=mix(rc,vec3(.62,.62,.6),ln*(.55+.4*n2)*min(1.,.25/aa));}
 rc*=1.-.35*smoothstep(-.7,0.,d);col=mix(col,rc,road);col=mix(col,col*vec3(1.45,1.38,1.25),(1.-smoothstep(.1,.12+aa,abs(d-.12)))*step(aa,.5));diffuseColor.rgb=col;`,
 rough:'roughnessFactor=mix(roughnessFactor,.06,gW);',normal:'if(gW>.5){vec2 wq=wP.xz*.6;normal=normalize((viewMatrix*vec4((vn(wq+uT*.3)-.5)*.05,1.,(vn(wq.yx-uT*.27)-.5)*.05,0.)).xyz);}',
 emit:'{vec2 q2=wP.xz;vec2 r3=vec2(rd(q2.x),rd(q2.y));float w1=min(r3.x,r3.y),al2=r3.x<r3.y?q2.y:q2.x;float s2=length(vec2(abs(w1)-4.,abs(mod(al2,29.)-14.5)-14.5));totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.62,.32)*uLit*(2.6*exp(-s2*s2*.018)+.25*exp(-w1*.16))*step(150.,max(abs(q2.x-10.),abs(q2.y-10.))+70.);}'},false,uni);
ground.polygonOffset=true;ground.polygonOffsetFactor=7;ground.polygonOffsetUnits=30;
{const g=new THREE.PlaneGeometry(5600,5600,1,1).rotateX(-Math.PI/2),m=new THREE.Mesh(g,ground);m.position.y=-.055;m.receiveShadow=false;m.renderOrder=-3;out.add(m);hideAO.push(m)}

/* ---------- trees made of real leaf pictures ---------- */
const TILE=(s,k)=>[k*.25,.5-s*.5],card=(P,No,UV,I,c,a,b,s,k,nf)=>{const[u,v]=TILE(s,k),o=P.length/3;for(const[x,y]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const p=c.clone().addScaledVector(a,x).addScaledVector(b,y);P.push(p.x,p.y,p.z);const n=nf(p);No.push(n.x,n.y,n.z);UV.push(u+(x*.495+.5)*.25,v+(y*.495+.5)*.5)}I.push(o,o+1,o+2,o,o+2,o+3)};
const geo=(P,No,UV,I)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(No,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(I);return g};
const leafMat=M({color:0xffffff,roughness:.8,side:THREE.DoubleSide,alphaToCoverage:true},{vhead:'varying vec2 vU;',vert:'vU=uv;',head:'uniform sampler2D uAt;varying vec2 vU;',color:'vec4 lf=texture2D(uAt,vU);float la=(lf.a-.42)/max(fwidth(lf.a),.02)+.5;if(la<.06)discard;diffuseColor.a=clamp(la,0.,1.);diffuseColor.rgb*=lf.rgb*vec3(1.12,1.32,1.15);',
 normal:'normal=normalize((viewMatrix*vec4(N0,0.)).xyz);',emit:'totalEmissiveRadiance+=diffuseColor.rgb*uDay*.13;'},false,uni);
const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:atlas,alphaMap:null,alphaTest:.5,side:THREE.DoubleSide});
const barkMat=bark.map(t=>M({color:0xffffff,map:t,roughness:.95}));
const crown=X.trees.map((T,s)=>{const P=[],No=[],UV=[],I=[],c=V(0,0,0);T.k.forEach(k=>c.add(V(k[0],k[2],-k[1])));c.multiplyScalar(1/T.k.length);c.y-=.5;const nf=p=>p.clone().sub(c).normalize().add(V(0,.35,0)).normalize();
 T.k.forEach((k,i)=>{const p=V(k[0],k[2],-k[1]),sz=Math.max(.32,k[3]*1.65)*(s?1.12:1);for(let j=0;j<2;j++){const e=new THREE.Euler(R(-.5,.5)+(j?1.25:0),rr()*6.28,R(-.6,.6),'YXZ');card(P,No,UV,I,p,V(sz,0,0).applyEuler(e),V(0,sz,0).applyEuler(e),s,i&1,nf)}});
 const t=new THREE.BufferGeometry(),a=[],b=[];T.p.forEach((q,i)=>{a.push(q[0],q[2],-q[1]);b.push(T.n[i][0],T.n[i][2],-T.n[i][1])});t.setAttribute('position',new THREE.Float32BufferAttribute(a,3));t.setAttribute('normal',new THREE.Float32BufferAttribute(b,3));t.setAttribute('uv',new THREE.Float32BufferAttribute(T.uv.flat(),2));t.setIndex(T.i);
 const F=[[],[],[],[]],h=T.S/2,up=p=>V(p.x*.25,1,p.z*.25).normalize(),m=V(0,h-.01,0);card(...F,m,V(h,0,0),V(0,h,0),s,2,up);card(...F,m,V(0,0,h),V(0,h,0),s,2,up);card(...F,V(0,T.H*.74,0),V(h,0,0),V(0,0,-h),s,3,()=>V(0,1,0));
 return{leaf:geo(P,No,UV,I),trunk:t,far:geo(...F),H:T.H}});
const m4=new THREE.Matrix4(),qq=new THREE.Quaternion(),TCOL=()=>{const v=R(.82,1.18);return new THREE.Color(v*R(.92,1.12),v,v*R(.8,1.0))};
/* list of [x,z,height scale,y] -> instanced trees; near ones have a trunk and leaf clusters */
function plant(L,near,grp=out){for(let s=0;s<2;s++){const l=L.filter((t,i)=>(t[4]??(Math.abs(Math.round(t[0]*7+t[1]*3))%5<3?0:1))===s);if(!l.length)continue;const c=crown[s],gsz=near?[[c.leaf,leafMat],[c.trunk,barkMat[s]]]:[[c.far,leafMat]],mats=l.map(t=>{const k=t[2]*(s?1.2:1);return new THREE.Matrix4().compose(V(t[0],t[3]||0,t[1]),qq.setFromAxisAngle(V(0,1,0),rr()*6.28),V(k,k*R(.94,1.08),k))}),cols=l.map(TCOL);
 for(const[g,mt]of gsz){const im=new THREE.InstancedMesh(g,mt,l.length);l.forEach((t,i)=>{im.setMatrixAt(i,mats[i]);if(mt===leafMat)im.setColorAt(i,cols[i])});im.frustumCulled=false;if(near){im.castShadow=true;im.receiveShadow=true;if(mt===leafMat)im.customDepthMaterial=leafDepth}grp.add(im);if(mt===leafMat||!near)hideAO.push(im)}}}
for(let i=trees.length;i--;){const[x,z]=trees[i];if(x>-16&&x<27&&z<-76&&z>-100)trees.splice(i,1)}
const isN=t=>Math.hypot(t[0],t[1])<(small?120:165)||(t[1]<-60&&t[1]>-150&&Math.abs(t[0])<130);plant(trees.filter(isN),true);plant(trees.filter(t=>!isN(t)),false);
/* shrubs: a small ball of the same leaf pictures */
const bushG=(()=>{const F=[[],[],[],[]],nf=p=>V(p.x,p.y+.15,p.z).normalize();for(let i=0;i<16;i++){const e=new THREE.Euler(R(-.7,.7),i*2.4,R(-.5,.5),'YXZ'),a=i*2.4,r=i<4?0:.26,c=V(Math.cos(a)*r,.34+(i%4)*.11,Math.sin(a)*r);card(...F,c,V(.42,0,0).applyEuler(e),V(0,.42,0).applyEuler(e),0,i&1,nf)}return geo(...F)})();
function bushes(ms,grp){const im=new THREE.InstancedMesh(bushG,leafMat,ms.length);ms.forEach((m,i)=>{im.setMatrixAt(i,m);im.setColorAt(i,TCOL())});im.castShadow=im.receiveShadow=true;im.customDepthMaterial=leafDepth;im.frustumCulled=false;grp.add(im);hideAO.push(im)}

/* ---------- traffic on the city streets (moves on the graphics card) ---------- */
{const bx=(w,h,d,x,y,z,k,tp)=>{const g=new THREE.BoxGeometry(w,h,d);if(tp){const p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setZ(i,p.getZ(i)*tp);p.setX(i,p.getX(i)*.86)}g.computeVertexNormals()}g.translate(x,y,z);const a=new Float32Array(g.attributes.position.count).fill(k);g.setAttribute('aK',new THREE.BufferAttribute(a,1));return g};
 const g=mergeGeometries([bx(1.74,.62,4.1,0,.66,0,0),bx(1.6,.56,2.5,0,1.23,-.15,1,.66),bx(1.36,.05,1.55,0,1.52,-.15,0),bx(1.8,.42,.62,0,.32,1.25,2),bx(1.8,.42,.62,0,.32,-1.25,2),bx(1.5,.16,.06,0,.78,2.04,3),bx(1.5,.14,.06,0,.82,-2.04,4)]);
 const L=[],col=[0xf2f2f0,0xf2f2f0,0xb9bcc0,0x33363b,0x8f1d22,0x274b7a,0x5d6166,0xcabb9d];for(const l of lines){if(l===-72||Math.abs(l)>700)continue;for(const ax of[0,1])for(const d of[-1,1]){const n=small?7:13;for(let i=0;i<n;i++){const bus=rr()<.1,au=!bus&&rr()<.22;L.push([ax,l+(ax?-d:d)*2.7,(i+R(.1,.8))*1800/n,d*R(7,11),bus?C(pick([0xc8432f,0x2f6fa8,0xe3b02c])):au?C(0xe0b21c):C(pick(col)),bus?[1.35,1.9,2.5]:au?[.78,1.12,.66]:[1,1,1]])}}}
 const im=new THREE.InstancedMesh(g,M({color:0xffffff,roughness:.35},{vhead:'attribute float aK;attribute vec4 iR;attribute vec3 iK,iS;varying float vK;varying vec3 vP;uniform float uT2;',nrm:'float dr=sign(iR.w);objectNormal=vec3(objectNormal.x*dr,objectNormal.y,objectNormal.z*dr);if(iR.x<.5)objectNormal=vec3(objectNormal.z,objectNormal.y,-objectNormal.x);',
  pos:'vec3 cp=position*iS*vec3(sign(iR.w),1.,sign(iR.w));if(iR.x<.5)cp=vec3(cp.z,cp.y,-cp.x);float cu=mod(iR.z+iR.w*uT2+9000.,1800.)-900.;cp+=iR.x<.5?vec3(cu,0.,iR.y):vec3(iR.y,0.,cu);transformed=cp;vK=aK;vP=iK;',head:'varying float vK;varying vec3 vP;',
  color:'diffuseColor.rgb=vK<.5?vP:vK<1.5?vec3(.02,.025,.03):vK<2.5?vec3(.02):vK<3.5?vec3(.8):vec3(.35,.02,.02);',rough:'roughnessFactor=vK>.5&&vK<1.5?.06:vK>1.5&&vK<2.5?.9:.35;',emit:'totalEmissiveRadiance+=(vK>3.5?vec3(1.,.05,.03)*2.:vK>2.5?vec3(1.,.9,.72)*5.:vec3(0.))*smoothstep(.1,.4,uLit);'},false,{uT2:U.T}),L.length);
 const A=new Float32Array(L.length*4),K=new Float32Array(L.length*3),S=new Float32Array(L.length*3);L.forEach((l,i)=>{A.set(l.slice(0,4),i*4);K.set([l[4].r,l[4].g,l[4].b],i*3);S.set(l[5],i*3);im.setMatrixAt(i,m4.identity())});g.setAttribute('iR',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iK',new THREE.InstancedBufferAttribute(K,3));g.setAttribute('iS',new THREE.InstancedBufferAttribute(S,3));im.frustumCulled=false;out.add(im);hideAO.push(im)}

/* ---------- metro line behind the society ---------- */
{const z=92+P,cm=M({color:0xb9b6ae,roughness:.85},{color:'diffuseColor.rgb*=.78+.35*fbm(tp*vec2(.5,.16));'}),G=[new THREE.BoxGeometry(2600,1.5,8.6).translate(0,10,z),new THREE.BoxGeometry(2600,1.1,.25).translate(0,11.3,z-4.2),new THREE.BoxGeometry(2600,1.1,.25).translate(0,11.3,z+4.2)];
 for(let x=-1282;x<1300;x+=29){if(gap(x))continue;G.push(new THREE.CylinderGeometry(.95,1.05,9.4,10).translate(x,4.7,z),new THREE.BoxGeometry(2.2,1.2,7).translate(x,8.9,z))}const m=new THREE.Mesh(mergeGeometries(G),cm);out.add(m);hideAO.push(m);
 const tg=[];for(let i=0;i<6;i++)tg.push(new THREE.BoxGeometry(21.4,3.3,2.9).translate(i*22-55,0,0));const tm=M({color:0xdfe3e6,roughness:.3,metalness:.3},{vhead:'varying vec3 vL;',vert:'vL=position;',head:'varying vec3 vL;',color:'float wb=step(.1,vL.y)*step(vL.y,1.05)*step(.16,fract(vL.x/2.2));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.04,.05),wb);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.30,.52),step(-.75,vL.y)*step(vL.y,-.35));',emit:'totalEmissiveRadiance+=vec3(1.,.93,.8)*step(.1,vL.y)*step(vL.y,1.05)*step(.16,fract(vL.x/2.2))*smoothstep(.1,.4,uLit)*1.1;'});
 const tr=[-1,1].map(s=>{const t=new THREE.Mesh(mergeGeometries(tg),tm);t.position.set(0,12.6,z+s*2);t.frustumCulled=false;out.add(t);hideAO.push(t);return t});var train=t=>{tr[0].position.x=((t*19+400)%2600)-1300;tr[1].position.x=1300-((t*17+1500)%2600)}}
train(0);
return{group:out,hideAO,plant,bushes,gT,uni,step(t){train(t)},apply(){const s=now.sun.y;uni.uSk.value=(1-now.star)*.5*Math.min(1,Math.max(0,(s-.1)*6)+.35)}}}};
