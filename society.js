/* Society life: walkers, basketball, cricket, kids' park, road traffic, gate and parking. x = right, z = away from the road, metres. */
window.SOCIETY=(()=>{
const N={h:[0,-19.5],p1:[5.8,-21.2],p2:[-5.8,-21.2],a1:[17.5,-17.5],b1:[17.8,-8.4],b2:[17.8,6],c1:[17.5,17.5],c2:[19,20.4],d:[0,18],e:[-17.5,17.5],f:[-17.8,6],f2:[-17.8,-8.4],g:[-17.5,-17.5],
 i:[24,-8.7],P2:[38,-8.7],P3:[38,16.9],P4:[24.5,20.4],Q2:[41,-21],Q3:[42.5,-7],NE:[21,-26.2],D1:[5.8,-26.6],D2:[4.55,-30.5],D3:[4.55,-45.8],D4:[6.4,-50],D5:[7,-57],D6:[7,-60.6],F1:[7,-62.4],F2:[40,-62.4],F5:[90,-62.4],
 E1:[-5.8,-26.6],E2:[-4.55,-30.5],E3:[-4.55,-45.8],E4:[-6.4,-50],E5:[-7,-57],E6:[-7,-60.6],F0:[-7,-62.4],F3:[-35,-62.4],F4:[-54,-62.4],S1:[-10.3,-48.6],
 R0:[0,26],R1:[0,33.5],R2:[18,33.5],R3:[33,33.5],R4:[36,41],R8:[18,43.6],R5:[-17,33.5],R6:[-31,33.5],R7:[-34.5,39.6],W1:[-24.2,6],PK:[-23.6,11.4],C1:[-25,-8.4],C2:[-27.2,-13],C3:[-29.6,-20.5]};
const E='h-p1 h-p2 p1-a1 a1-b1 b1-b2 b2-c1 c1-d d-e e-f f-f2 f2-g g-p2 b1-i i-P2 P2-P3 P3-P4 P4-c2 c2-c1 P2-Q3 Q3-Q2 Q2-NE NE-D1 p1-D1 D1-D2 D2-D3 D3-D4 D4-D5 D5-D6 D6-F1 F1-F2 F2-F5 p2-E1 E1-E2 E2-E3 E3-E4 E4-E5 E5-E6 E6-F0 F0-F3 F3-F4 F0-F1 E4-S1 d-R0 R0-R1 R1-R2 R2-R3 R3-R4 R2-R8 R1-R5 R5-R6 R6-R7 f-W1 W1-PK f2-C1 C1-C2 C2-C3 D1-E1'.split(' ').map(s=>s.split('-'));
const adj={};for(const[a,b]of E){(adj[a]??=[]).push(b);(adj[b]??=[]).push(a)}
const CR=[58,-13]; // cricket pitch centre
/* keep trees off the paths and the cricket ground */
function tree(x,z){let dx=x-CR[0],dz=z-CR[1],d=Math.hypot(dx/14.5,dz/18);if(d<1||(x>40&&x<73&&z>-35&&z<-4&&d<1.45))return null;
 for(const[a,b]of E){const A=N[a],B=N[b],ex=B[0]-A[0],ez=B[1]-A[1],l=Math.hypot(ex,ez),t=Math.max(0,Math.min(1,((x-A[0])*ex+(z-A[1])*ez)/l/l)),px=x-A[0]-ex*t,pz=z-A[1]-ez*t,q=Math.hypot(px,pz);if(q<1.5){const s=((x-A[0])*-ez+(z-A[1])*ex)>=0?1:-1;x+=-ez/l*s*(2.1-q);z+=ex/l*s*(2.1-q)}}return[x,z]}
/* parts of the still model that are rebuilt here as moving things */
function replaced(mn,x,y,z){const park=x>-44&&x<-23&&z>12.5&&z<31.5;
 if(park&&y>.1&&/^(PlayRed|PlayYellow|PlayBlue|Chrome)$/.test(mn))return true;
 if(mn==='DarkMetal'&&z>17.2&&z<17.8&&x>-29&&x<-25.4&&y>.8)return true;
 return /^(PlayRed|RoadPaint)$/.test(mn)&&Math.abs(x)<7&&y>.9&&z>-59.1&&z<-58.5}

function make(X){
const{THREE,V,C,plain,MAT,scene,PPL,add,rr,carModels}=X,PI=Math.PI,cl=(v,a,b)=>Math.min(b,Math.max(a,v)),rnd=(a,b)=>a+rr()*(b-a),pick=a=>a[Math.floor(rr()*a.length)],hyp=Math.hypot,ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),mix=(a,b,t)=>a+(b-a)*t;
const mesh=(g,m,x=0,y=0,z=0,p=scene)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o},box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(r,h,n=10)=>new THREE.CylinderGeometry(r,r,h,n);
let T=0;
/* ---- one person moving towards a point; returns the distance left */
function go(p,x,z,vm,dt,acc=5,face){p.vx??=0;p.vz??=0;const dx=x-p.x,dz=z-p.z,d=hyp(dx,dz),v=Math.min(vm,d*2.6),tx=d>1e-3?dx/d*v:0,tz=d>1e-3?dz/d*v:0,k=Math.min(1,acc*dt);
 p.vx+=(tx-p.vx)*k;p.vz+=(tz-p.vz)*k;p.x+=p.vx*dt;p.z+=p.vz*dt;const s=hyp(p.vx,p.vz),ta=s>.35?Math.atan2(p.vx,p.vz):face;if(ta!=null)p.a+=ang(ta,p.a)*Math.min(1,dt*9);
 p.ph+=dt*s*(s>2?2.9:4.3)/Math.sqrt(p.s||1);p.am=cl(s*.3,0,.88);p.el=s>2?1.3:.3;return d}
const still=(p,face,dt)=>{p.vx=p.vz=0;p.am=Math.max(0,(p.am||0)-dt*3);p.el=.25;if(face!=null)p.a+=ang(face,p.a)*Math.min(1,dt*6)};
const to=(p,x,z)=>Math.atan2(x-p.x,z-p.z);

/* ================= WALKERS: pick a place, walk there, stop for a while, go somewhere else */
function route(a,b){const q=[a],from={[a]:null};while(q.length){const n=q.shift();if(n===b)break;for(const m of adj[n].slice().sort(()=>rr()-.5))if(!(m in from)){from[m]=n;q.push(m)}}const r=[];for(let n=b;n;n=from[n])r.unshift(n);return r}
const names=Object.keys(N),walk=[];
for(let i=0;i<22;i++){const w=i%5===1||i%5===3?'woman':'man',n=names[(i*7+3)%names.length],p=add(w,N[n][0],N[n][1],rr()*6,{mv:1});walk.push({p,n,r:[],off:rnd(-.45,.45),v:i%9===4?2.7:rnd(.95,1.4),jog:i%9===4,w:rnd(0,2)});
 if(i%4===2){const kid=i%8===6,f=add(w==='man'?'woman':'man',N[n][0]+.8,N[n][1],0,{mv:1,s:kid?.68:undefined});walk[walk.length-1].f=f}}
function walkers(dt){for(const k of walk){const p=k.p;
 if(k.w>0){k.w-=dt;still(p,k.face,dt);if(!k.jog&&k.phone){p.up=[.4,.05,1.8]}if(k.f){still(k.f,to(k.f,p.x,p.z),dt);k.face=to(p,k.f.x,k.f.z);const g=Math.sin(T*2.1+k.off*9);p.up=[.25+.25*Math.max(0,g),.05,.9*Math.max(0,g)];k.f.up=[.2+.25*Math.max(0,-g),.05,.9*Math.max(0,-g)]}
  if(k.w<=0){p.up=[.03,.03,0];if(k.f)k.f.up=[.03,.03,0];let b;do b=pick(names);while(b===k.n);k.r=route(k.n,b).slice(1)}continue}
 const t=k.r[0];if(!t){k.w=k.jog?.4:rnd(3,11);k.phone=rr()<.45&&!k.f;k.face=p.a+rnd(-1.2,1.2);continue}
 const A=N[k.n],B=N[t],l=hyp(B[0]-A[0],B[1]-A[1])||1,ox=-(B[1]-A[1])/l*k.off,oz=(B[0]-A[0])/l*k.off,tx=B[0]+ox,tz=B[1]+oz,d=hyp(tx-p.x,tz-p.z),last=k.r.length===1;
 let sx=0,sz=0;for(const o of walk)if(o!==k){const ex=p.x-o.p.x,ez=p.z-o.p.z,e=hyp(ex,ez);if(e<1.1&&e>.01){sx+=(-ez/e*.5+ex/e)*.8;sz+=(ex/e*.5+ez/e)*.8}}
 const q=Math.min(1,2.5/Math.max(d,.1));go(p,last?tx+sx:p.x+(tx-p.x)*q*1.2+sx,last?tz+sz:p.z+(tz-p.z)*q*1.2+sz,k.v,dt,4);if(d<(last?.35:.7)){k.n=t;k.r.shift()}
 if(k.f)go(k.f,p.x+Math.cos(p.a)*.78-Math.sin(p.a)*.1,p.z-Math.sin(p.a)*.78-Math.cos(p.a)*.1,k.v*1.6,dt,6)}}

/* ================= BASKETBALL: 4 against 4, full court */
const HX=[-14.85,-39.15],HZ=-46,ball=mesh(new THREE.SphereGeometry(.15,18,14),plain(0xd4621f,.75)),B=ball.position,bp=[];
for(let i=0;i<8;i++){const t=i>>2;bp.push({p:add('man',-27+(t?-1:1)*rnd(1,6),HZ+rnd(-5,5),0,{sh:t?0xf2f0ea:0xc8322f,pt:t?0x22304a:0x1c1c20,s:rnd(.93,1.03)}),t,i:i&3,j:0,sx:0,sz:0,sw:0})}
const G={h:0,m:'drib',t:0,think:1.5,drive:0,off:0,score:[0,0]};
const spots=[[7.4,.2],[5.4,4.7],[5.4,-4.7],[2.6,-2.6]],hs=t=>t?-1:1; // team 0 attacks +x hoop
const arc=(a,b,h,u)=>B.set(mix(a[0],b[0],u),mix(a[1],b[1],u)+4*h*u*(1-u),mix(a[2],b[2],u));
const hand=(p,y=1.2,f=.42,l=.24)=>[p.x+Math.sin(p.a)*f+Math.cos(p.a)*l,y*p.s,p.z+Math.cos(p.a)*f-Math.sin(p.a)*l];
function fly(m,a,b,h,d){G.m=m;G.a=a;G.b=b;G.hh=h;G.d=d;G.t=0}
function take(k){G.h=k;G.off=bp[k].t;G.m='drib';G.think=rnd(.9,2);G.drive=0}
function basket(dt){G.t+=dt;const o=G.off,s=hs(o),gx=HX[o],H=bp[G.h];
 for(const q of bp){q.sw-=dt;if(q.sw<=0){q.sw=rnd(1.4,3.4);q.sx=rnd(-1.5,1.5);q.sz=rnd(-1.6,1.6)}}
 if(G.m==='fall')B.y=Math.max(.15,B.y-(G.fv=(G.fv||0)+9.8*dt)*dt);
 if(G.m==='pass'||G.m==='shot'||G.m==='reb'){const u=Math.min(1,G.t/G.d);if(G.m==='pass'){const r=bp[G.to].p;G.b=hand(r)}arc(G.a,G.b,G.hh,u);
  if(u>=1){if(G.m==='pass')take(G.to);else if(G.m==='shot'){if(G.in){G.m='fall';G.fv=1.5;G.score[o]+=2;G.t=0}else{const a=rnd(-1.1,1.1);fly('reb',[gx,3.1,HZ],[gx-s*Math.cos(a)*rnd(1.6,3.6),.15,HZ+Math.sin(a)*3],.7,.75)}}else{G.m='loose';G.t=0}}}
 if(G.m==='fall'&&G.t>.75){G.m='loose';G.only=1-o;G.t=0}
 const free=G.m==='loose'||G.m==='reb'||G.m==='fall',fx=G.m==='reb'?G.b[0]:B.x,fz=G.m==='reb'?G.b[2]:B.z;
 const near=t=>bp.map((q,i)=>[hyp(q.p.x-fx,q.p.z-fz),i]).filter(e=>bp[e[1]].t===t).sort((a,b)=>a[0]-b[0])[0][1];
 const ch=free?[G.only===1||G.m==='fall'&&o===1?-1:near(0),G.only===0||G.m==='fall'&&o===0?-1:near(1)]:[];
 bp.forEach((q,i)=>{const p=q.p;let x,z,v,face=to(p,B.x,B.z);
  if(ch.includes(i)){x=fx;z=fz;v=4.4}
  else if(q.t===o){const c=spots[(q.i+(G.rot||0))&3],han=i===G.h&&G.m==='drib';if(han){x=G.drive?gx-s*1.5:gx-s*(7.2+q.sx*.5);z=G.drive?HZ+G.dz:HZ+q.sz*1.6;v=G.drive?4.3:3.2}else{x=gx-s*(c[0]+q.sx);z=HZ+c[1]+q.sz;v=3.9}}
  else{const m=bp.find(r=>r.t===o&&r.i===q.i).p,g=HX[o],w=bp[G.h].p===m?.17:.3;x=mix(m.x,g,w);z=mix(m.z,HZ,w);v=4.05}
  for(const r of bp)if(r!==q){const ex=p.x-r.p.x,ez=p.z-r.p.z,e=hyp(ex,ez);if(e<.95&&e>.01){p.x+=ex/e*(.95-e)*Math.min(1,dt*7);p.z+=ez/e*(.95-e)*Math.min(1,dt*7)}}
  go(p,cl(x,-39.3,-14.7),cl(z,-52.4,-39.6),v,dt,5.5,face);p.x=cl(p.x,-39.6,-14.4);p.z=cl(p.z,-52.7,-39.3);
  const slow=hyp(p.vx,p.vz)<1.6;p.up=[.05,.05,0];
  if(q.t!==o&&!free&&hyp(p.x-H.p.x,p.z-H.p.z)<3){p.up=[slow?1.25:.5,slow?1.25:.5,0];if(slow)p.el=.35}
  if(q.j>0){q.j-=dt;const u=1-q.j/.7;p.y=.09+Math.max(0,1.5*u*(1-u));p.up=[2.75,2.75,0];p.el=.25;p.am=.12;p.a+=ang(to(p,q.t===o||G.m==='reb'?gx:B.x,HZ),p.a)*Math.min(1,dt*14)}else p.y=.09});
 if(free&&G.m==='loose'){for(const i of ch)if(i>=0&&hyp(bp[i].p.x-B.x,bp[i].p.z-B.z)<.75){G.only=null;G.rot=Math.floor(rr()*4);take(i);break}}
 if(G.m==='drib'){const p=H.p,f=G.t*(G.drive?11:8.6),b=Math.abs(Math.sin(f/1.0)),c=hand(p,0,.4,.3);B.set(c[0],.15+b*(.78*p.s),c[2]);p.up=[.55+.18*b,.1,-.55+.35*b];p.el=1.1;G.think-=dt;const d=hyp(p.x-gx,p.z-HZ);
  const shoot=()=>{H.j=.7;G.in=rr()<(d<3?.72:.46);p.a=to(p,gx,HZ);fly('shot',[p.x+Math.sin(p.a)*.3,2.45*p.s,p.z+Math.cos(p.a)*.3],G.in?[gx,3.05,HZ]:[gx+s*.12,3.18,HZ+.2],.55+d*.17,.62+d*.055);for(const q of bp)if(q!==H&&hyp(q.p.x-p.x,q.p.z-p.z)<1.7&&q.t!==o)q.j=.7};
  if(G.drive&&d<2.3)shoot();
  else if(G.think<=0&&d<9.5){const r=rr();if(!G.drive&&r<.25){G.drive=1;G.dz=rnd(-1.1,1.1);G.think=2.4}else if(r<.5&&d<7.6)shoot();else{const m=bp.map((q,i)=>i).filter(i=>i!==G.h&&bp[i].t===o&&Math.abs(bp[i].p.x-p.x)<13);G.to=pick(m);const e=bp[G.to].p,l=hyp(e.x-p.x,e.z-p.z);p.a=to(p,e.x,e.z);
     if(rr()<.09)G.to=bp.findIndex(q=>q.t!==o&&q.i===bp[G.to].i);fly('pass',hand(p,1.25),hand(bp[G.to].p),.25+l*.03,.22+l*.065)}}}
 B.x=cl(B.x,-41.5,-12.5);ball.rotation.x+=dt*6}

/* ================= CRICKET on the lawn */
const cx=CR[0],cz=CR[1],S0=cz+8.6,S1=cz-8.6; // batting and bowling stumps
{const g=mesh(new THREE.PlaneGeometry(2.9,20).rotateX(-PI/2),plain(0xc2a878,.95),cx,.02,cz);g.receiveShadow=true;g.material.polygonOffset=true;g.material.polygonOffsetFactor=-1;g.material.polygonOffsetUnits=-4;
 const wh=plain(0xf4f2ec,.7),wd=plain(0xe0bd7c,.6);for(const s of[S0,S1]){for(const d of[-.13,0,.13])mesh(cyl(.024,.76,8),wd,cx+d,.38,s).castShadow=true;mesh(box(.34,.03,.03),wd,cx,.77,s)}for(const s of[S0-1.2,S1+1.2])mesh(box(2.7,.012,.06),wh,cx,.03,s)}
const cb=mesh(new THREE.SphereGeometry(.075,14,10),plain(0xa81f22,.5)),K=cb.position,bat=()=>{const g=new THREE.Group(),w=plain(0xdcb778,.55);mesh(box(.11,.56,.05),w,0,-.55,0,g);mesh(cyl(.02,.3,8),plain(0x222222,.8),0,-.14,0,g);scene.add(g);return g};
const man=(x,z,a,sh,o={})=>add('man',x,z,a,{sh,pt:0xeae6db,s:rnd(.9,1),y:.01,...o}),WA=0xf4f1e8,WB=0x3f79b8;
const bowl=man(cx+.7,S1-9,0,WB),keep=man(cx,S0+2.6,PI,WB),bm=[man(cx+.45,S0-1.1,PI,WA),man(cx-1.6,S1+1.4,0,WA)],bats=[bat(),bat()],home=[[-9.5,-3],[10,-6],[-7,9],[8.5,8.5],[-2,-15.5]],fld=home.map(h=>man(cx+h[0],cz+h[1],0,WB));
const Q={m:'ready',t:0};let striker=0;
function holdBat(i,sw){const p=bm[i],g=bats[i],r=hyp(p.vx||0,p.vz||0)>.8,a=p.a;g.position.set(p.x+Math.sin(a)*(r?.2:.36)+Math.cos(a)*(r?.28:.05),(r?.98:.98)*p.s,p.z+Math.cos(a)*(r?.2:.36)-Math.sin(a)*(r?.28:.05));g.rotation.set(sw!=null?sw:r?-1.2:.12,a,0,'YXZ');if(!r){p.up=[.75+(sw?-sw*.35:0),.75+(sw?-sw*.35:0),0];p.el=.35}else p.up=[.2,.1,.7]}
function cricket(dt){Q.t+=dt;const st=bm[striker],ns=bm[1-striker];let sw=null;
 const watch=(p,hx,hz)=>{if(hyp(p.x-hx,p.z-hz)>.4)go(p,hx,hz,1.5,dt,4,to(p,K.x,K.z));else still(p,to(p,K.x,K.z),dt)};
 if(Q.m==='ready'){const d=go(bowl,cx+.7,S1-8.5,1.7,dt,4,0);bowl.up=[.7,.1,.5];const c=hand(bowl,.98,.25);K.set(...c);for(const[i,p]of bm.entries()){const z=i===striker?S0-1.15:S1+1.35;if(hyp(p.x-(i===striker?cx+.45:cx-1.6),p.z-z)>.3)go(p,i===striker?cx+.45:cx-1.6,z,1.5,dt,4);else still(p,i===striker?PI:0,dt)}
  fld.forEach((p,i)=>watch(p,cx+home[i][0],cz+home[i][1]));watch(keep,cx,S0+2.6);if(d<.6&&Q.t>3.4){Q.m='run';Q.t=0}}
 else if(Q.m==='run'){go(bowl,cx+.7,S1+3,4.7,dt,3);const u=cl((bowl.z-(S1-2.2))/2.2,0,1);bowl.up=[u>0?mix(-1.2,3,u):.6,u>0?1.3:.1,0];K.set(...(u>.5?hand(bowl,2.1,.2):hand(bowl,1,.2)));still(st,PI,dt);still(ns,0,dt);for(const p of fld)still(p,to(p,cx,S0),dt);still(keep,PI,dt);keep.up=[.8,.8,0];keep.el=.5;
  if(bowl.z>S1+.2){Q.m='ball';Q.t=0;Q.a=[K.x,K.y,K.z];Q.hit=rr()<.85;Q.bz=S0-rnd(3.4,5.5)}}
 else if(Q.m==='ball'){bowl.up=[mix(3,.4,cl(Q.t*3,0,1)),.2,0];go(bowl,cx+1.1,S1+3.4,2.2,dt,4);const D=.82,u=Q.t/D,zb=(Q.bz-Q.a[2])/(S0-.75-Q.a[2]),z=mix(Q.a[2],S0-.75,u);K.set(mix(Q.a[0],cx+.12,u),u<zb?mix(Q.a[1],.08,(u/zb)**1.5):.08+.62*Math.sin(Math.min(1,(u-zb)/(1-zb))*PI*.55),z);still(st,PI,dt);const w=Q.t-(D-.3);sw=w<0?.45*cl(Q.t*2,0,1):mix(.45,-1.75,cl(w/.36,0,1));
  if(u>=1&&Q.hit){const s=rnd(-1.25,1.25),l=rnd(6,16);let x=cx+Math.sin(s)*l,z2=S0-Math.cos(s)*l;x=cl(x,45.5,70.5);Q.m='hit';Q.t=0;Q.a=[K.x,.6,K.z];Q.b=[x,.075,z2];Q.d=.7+l*.085;Q.h=rnd(.1,2.6);Q.run=l>9.5;Q.f=null}
  else if(!Q.hit&&Q.t>D+.17){Q.m='back';Q.t=0;Q.who=keep}}
 else if(Q.m==='hit'){sw=Q.t<.5?mix(-1.75,-2.1,Q.t*2):null;const u=cl(Q.t/Q.d,0,1),e=1-(1-u)**1.7,b=Math.abs(Math.sin(Math.min(1,u*1.0)*PI*(u<.55?1/.55:0)+(u>=.55?(u-.55)/.45*PI:0)))*(u<.55?Q.h:Q.h*.22);K.set(mix(Q.a[0],Q.b[0],e),Math.max(.075,mix(Q.a[1],.075,Math.min(1,u*2.2))+b),mix(Q.a[2],Q.b[2],e));
  const all=[...fld,bowl];Q.f??=all.map(p=>[hyp(p.x-Q.b[0],p.z-Q.b[2]),p]).sort((a,b)=>a[0]-b[0])[0][1];for(const p of all)if(p===Q.f)go(p,Q.b[0],Q.b[2],5,dt,5);else still(p,to(p,K.x,K.z),dt);still(keep,to(keep,K.x,K.z),dt);
  if(Q.run)run(dt);else{still(st,PI,dt);still(ns,0,dt)}if(u>=1&&hyp(Q.f.x-K.x,Q.f.z-K.z)<.8){Q.m='pick';Q.t=0}}
 else if(Q.m==='pick'){const p=Q.f;still(p,to(p,cx,S0+1),dt);K.set(...hand(p,mix(.4,1.9,cl(Q.t/.5,0,1)),.2));p.up=[mix(.5,2.9,cl(Q.t/.5,0,1)),.2,0];if(Q.run)run(dt);if(Q.t>.55){Q.m='throw';Q.t=0;Q.a=[K.x,K.y,K.z];Q.d=.35+hyp(K.x-keep.x,K.z-keep.z)*.05}}
 else if(Q.m==='throw'){const u=Math.min(1,Q.t/Q.d),c=hand(keep,1.15);K.set(mix(Q.a[0],c[0],u),mix(Q.a[1],c[1],u)+u*(1-u)*Q.d*3.4,mix(Q.a[2],c[2],u));Q.f.up=[mix(2.9,.6,u),.1,0];still(keep,to(keep,Q.f.x,Q.f.z),dt);keep.up=[1.3,1.3,0];if(Q.run)run(dt);if(u>=1){Q.m='back';Q.t=0;Q.who=keep}}
 else if(Q.m==='back'){const p=keep,u=cl((Q.t-.9)/1.1,0,1);if(Q.run)Q.run=!run(dt);still(p,to(p,bowl.x,bowl.z),dt);if(u<=0){K.set(...hand(p,1.1));p.up=[.9,.9,0];p.el=.5}else{const b=hand(bowl,1.1);const a=hand(p,1.7);K.set(mix(a[0],b[0],u),mix(a[1],b[1],u)+u*(1-u)*7,mix(a[2],b[2],u));p.up=[2.2*(1-u),.1,0]}still(bowl,to(bowl,p.x,p.z),dt);bowl.up=[1.2,1.2,0];for(const q of fld)still(q,to(q,cx,cz),dt);if(u>=1&&!Q.run){Q.m='ready';Q.t=0}}
 function run(dt){const a=go(st,cx+.9,S1+1.3,4.6,dt,5),b=go(ns,cx-1.3,S0-1.2,4.6,dt,5);if(a<.5&&b<.5){striker=1-striker;return true}return false}
 holdBat(striker,sw);holdBat(1-striker,null);for(const p of fld)if(Q.m==='ready'||Q.m==='run'||Q.m==='ball'){const r=hyp(p.vx||0,p.vz||0)<.4;p.up=r&&Q.m!=='ready'?[.6,.6,0]:[.05,.05,0]}}

/* ================= KIDS' PARK */
const red=plain(0xd2463f,.45),yel=plain(0xf0b429,.4),blu=plain(0x2f7fd0,.45),grn=plain(0x3d9a5b,.5),ch=plain(0xd5dbe2,.25,.9),KC=[0xf2b632,0xe85d5d,0x43b0a6,0x7a6ad8,0x5aa9e6,0xef8a3c,0x62b45f];
const kid=(i,o={})=>add(i%3===1?'woman':'man',-33,22,0,{sh:KC[i%7],pt:[0x2f4a78,0x5b4636,0x33363c][i%3],s:.6+(i%4)*.035,y:.09,...o});
const SW=[-28.7,17.5],sw=[];{for(const s of[-1,1])for(const e of[-1,1]){const m=mesh(cyl(.065,3.95),red,SW[0]+s*2.05,1.93,SW[1]+e*.62);m.rotation.x=-e*.32;m.castShadow=true}mesh(cyl(.07,4.3),red,SW[0],3.82,SW[1]).rotation.z=PI/2;
 for(const s of[-1,1]){const g=new THREE.Group();g.position.set(SW[0]+s*.98,3.8,SW[1]);for(const r of[-.24,.24])mesh(cyl(.014,2.85,6),ch,r,-1.42,0,g);mesh(box(.56,.05,.26),yel,0,-2.86,0,g);scene.add(g);sw.push({g,k:kid(s+4,{sit:1}),ph:s*1.1,A:s>0?.62:.48})}}
const mum=add('woman',SW[0]+.98,SW[1]-2.3,0,{idle:1}),dad=add('man',-41,20.6,1.4,{idle:1}),
 SL=-38;{for(const s of[-1,1]){mesh(cyl(.045,1.95),blu,SL+s*.5,.97,17.1).castShadow=true;mesh(cyl(.045,2.65),blu,SL+s*.5,1.32,16.0).castShadow=true;mesh(box(.06,.06,1.2),blu,SL+s*.5,2.55,16.5)}mesh(box(1.05,.08,1.25),blu,SL,1.72,16.5).castShadow=true;for(let i=0;i<6;i++)mesh(box(.95,.05,.08),ch,SL,.28+i*.28,15.35+i*.11);for(const s of[-1,1]){const m=mesh(cyl(.035,1.85),blu,SL+s*.48,.9,15.62);m.rotation.x=.37}
 const c=mesh(box(.8,.06,3.75),yel,SL,1.03,18.85);c.rotation.x=.385;c.castShadow=true;for(const s of[-1,1]){const r=mesh(box(.06,.22,3.75),red,SL+s*.42,1.12,18.85);r.rotation.x=.385}mesh(box(.8,.06,.9),yel,SL,.33,20.98)}
const slide=[0,1,2].map(i=>({k:kid(i),st:'q',q:i,t:0})),MG=[-33,25.6],mg=new THREE.Group();{mg.position.set(MG[0],0,MG[1]);scene.add(mg);mesh(new THREE.CylinderGeometry(1.95,1.95,.12,36),blu,0,.32,0,mg).castShadow=true;mesh(new THREE.CylinderGeometry(1.4,1.4,.125,36),yel,0,.325,0,mg);mesh(cyl(.09,1.1),red,0,.85,0,mg);for(let i=0;i<4;i++){const a=i*PI/2+PI/4;mesh(cyl(.03,.8),ch,Math.cos(a)*1.75,.75,Math.sin(a)*1.75,mg);const b=mesh(cyl(.03,1.7),ch,Math.cos(a)*.88,1.14,Math.sin(a)*.88,mg);b.rotation.set(0,-a,PI/2)}}
const mk=[0,1,2].map(i=>({k:kid(i+2,{sit:1}),a:i*2.09})),push=kid(6),SS=[-27.4,24.6],ss=new THREE.Group();{ss.position.set(SS[0],.72,SS[1]);scene.add(ss);mesh(box(.28,.07,3.9),grn,0,0,0,ss).castShadow=true;for(const e of[-1,1]){mesh(box(.38,.05,.42),yel,0,.06,e*1.68,ss);mesh(cyl(.02,.4),ch,0,.24,e*1.36,ss);mesh(cyl(.02,.36),ch,0,.43,e*1.36,ss).rotation.z=PI/2}mesh(new THREE.ConeGeometry(.32,.7,4),red,SS[0],.36,SS[1])}
const sk=[-1,1].map(e=>({k:kid(e+3,{sit:1}),e})),tag=[0,1,2,3].map(i=>({k:kid(i+1),x:0,z:0,t:0}));tag.forEach((q,i)=>{q.k.x=-40+i;q.k.z=25+i});let it=0,itT=0,mw=1.1;
function park(dt){
 for(const s of sw){const a=s.A*Math.sin(T*1.86+s.ph),k=s.k,h=0,L=2.83+.86*k.s;s.g.rotation.x=-a;k.x=s.g.position.x;k.z=s.g.position.z+Math.sin(a)*(L+h);k.y=3.8-Math.cos(a)*(L+h)+.02;k.a=0;k.rx=-a*.9;k.sit=.72+.38*Math.sin(T*1.86+s.ph+1.2);k.up=[1.25,1.25,0];k.el=.9;k.y-=0}
 {const s=sw[1],u=Math.sin(T*1.86+s.ph);mum.up=u<-.55?[1.35,1.35,0]:[.7,.7,0];mum.el=u<-.55?.1:.8}
 /* slide: queue, climb, slide, run back */
 for(const s of slide){const k=s.k;k.rx=0;if(s.st==='q'){const n=slide.filter(o=>o.st==='q'&&o.q<s.q).length;const d=go(k,SL+(n?.25*(n%2?1:-1):0),14.75-n*.72,1.7,dt,5,0);k.y=.09;k.sit=0;if(!n&&d<.15&&!slide.some(o=>o.st==='c'||o.st==='s')){s.st='c';s.t=0}}
  else if(s.st==='c'){s.t+=dt;const u=Math.min(1,s.t/2.3);k.x=SL;k.z=mix(14.95,16.0,u);k.y=mix(.09,1.76,u);k.a=0;k.ph+=dt*6;k.am=.5;k.up=[1.7+.5*Math.sin(k.ph),1.7-.5*Math.sin(k.ph),0];k.el=.6;if(u>=1){s.st='s';s.t=0}}
  else if(s.st==='s'){s.t+=dt;const w=.9;k.am=0;k.x=SL;if(s.t<w){const u=s.t/w;k.z=mix(16,17.15,u);k.sit=u;k.y=1.76-.55*k.s*1.0*u*1.5;k.up=[.4,.4,0]}else{const v=s.t-w,g=Math.min(4.05,.5*2.9*v*v+.5*v),z=17.15+g*.93,sy=z<20.55?1.79-(z-17.1)*.405:.4;k.z=z;k.sit=1;k.y=sy-.86*k.s+.04;k.rx=z<20.4?.25:0;k.up=[1.9,1.9,0];if(g>=4.05){s.st='r';s.t=0}}}
  else{s.t+=dt;k.rx=0;k.sit=Math.max(0,1-s.t*3);k.y=mix(.4-.86*k.s+.04,.09,Math.min(1,s.t*3));if(s.t>.35){k.y=.09;k.up=[.05,.05,0];const P=[[-38,22.1],[-36.2,21.2],[-36.1,14.4]];s.w??=0;if(go(k,...P[s.w],2.7,dt,6)<.5&&++s.w>2){s.w=null;s.st='q';s.q=1+Math.max(...slide.map(o=>o.q))}}}}
 /* merry-go-round with one kid pushing */
 mw+=((Math.sin(T*.21)>-.2?1.35:.35)-mw)*Math.min(1,dt*.5);mg.rotation.y-=mw*dt;for(const m of mk){const a=m.a-mg.rotation.y,k=m.k;k.x=MG[0]+Math.cos(a)*1.45;k.z=MG[1]+Math.sin(a)*1.45;k.y=.4-.86*k.s+.03;k.a=Math.atan2(Math.cos(a),Math.sin(a));k.up=[.9,.9,0];k.el=.4;k.am=0}
 {const a=-mg.rotation.y+.4;push.x=MG[0]+Math.cos(a)*2.35;push.z=MG[1]+Math.sin(a)*2.35;push.a=Math.atan2(-Math.sin(a),Math.cos(a));push.ph+=dt*mw*2.35*3.4;push.am=cl(mw*.6,.1,.8);push.up=[1.25,1.25,0];push.el=.2}
 /* seesaw */
 {const a=.24*Math.sin(T*1.9);ss.rotation.x=a;for(const s of sk){const k=s.k;k.x=SS[0];k.z=SS[1]+s.e*1.68*Math.cos(a);k.y=.78-s.e*1.68*Math.sin(a)-.86*k.s+.03;k.a=s.e>0?PI:0;k.rx=s.e>0?-a:a;k.up=[1.05,1.05,0];k.el=.25;k.am=0;k.sit=.75}}
 /* tag */
 itT-=dt;const I=tag[it].k;tag.forEach((q,i)=>{const k=q.k;if(i===it){const v=tag.filter(o=>o!==q).map(o=>[hyp(o.k.x-k.x,o.k.z-k.z),o]).sort((a,b)=>a[0]-b[0])[0];go(k,v[1].k.x,v[1].k.z,itT>0?.6:3.1,dt,5);k.up=itT>0?[.05,.05,0]:[1.1,.3,0];if(v[0]<.6&&itT<=0){it=tag.indexOf(v[1]);itT=1.4}}
  else{q.t-=dt;if(q.t<=0||hyp(q.x-I.x,q.z-I.z)<2){q.t=rnd(.7,1.8);let b=-1;for(let n=0;n<6;n++){const x=rnd(-42,-36.8),z=rnd(22.8,30.2),d=hyp(x-I.x,z-I.z);if(d>b){b=d;q.x=x;q.z=z}}}go(k,q.x,q.z,2.75,dt,5);k.up=[.05,.05,0]}})}

/* ================= TRAFFIC: signal at the crossing, cars that visit the society */
const LN=[{d:-1,ax:'x',c:-68},{d:1,ax:'x',c:-76},{d:1,ax:'z',c:-68},{d:-1,ax:'z',c:-76}],lanes=[[],[],[],[]];
carModels.forEach((m,mi)=>m.m.forEach((M4,i)=>{const e=M4.elements,x=e[12],z=e[14],ax=Math.abs(z+72)<8,k=ax?(z>-72?0:1):(x>-72?2:3);lanes[k].push({u:LN[k].d*(ax?x:z),v:9,mi,i})}));
lanes.forEach((L,k)=>L.forEach((c,i)=>{c.u=-380+i*(760/L.length)+rr()*18;c.v0=rnd(9.5,12)}));
const sig={x:1,z:0},sm={};for(const k of['x','z'])for(const c of['r','g'])sm[k+c]=new THREE.MeshStandardMaterial({color:c==='r'?0x5a1512:0x12401f,emissive:c==='r'?0xff3020:0x28ff70,emissiveIntensity:0});
for(const[x,z,k,a]of[[-62.8,-63.4,'x',PI/2],[-81.2,-80.6,'x',-PI/2],[-63.4,-81.2,'z',PI],[-80.6,-62.8,'z',0]]){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=a;mesh(cyl(.08,4),MAT.DarkMetal,0,2,0,g);mesh(box(.4,1,.3),MAT.DarkMetal,0,3.9,0,g);const s=new THREE.SphereGeometry(.13,14,10);mesh(s,sm[k+'r'],0,4.15,.16,g);mesh(s,sm[k+'g'],0,3.7,.16,g);scene.add(g)}
const idm=(v,v0,gap,dv)=>{const s=2.2+v*1.15+v*dv/4.4;return 2.1*(1-(v/v0)**4-(Math.max(0,s)/Math.max(gap,.3))**2)};
/* gate barriers */
const boom=[1,-1].map(s=>{const g=new THREE.Group();g.position.set(s*1.55,1.05,-58.8);mesh(box(5.1,.1,.07),MAT.RoadPaint,s*2.6,0,0,g);for(let i=0;i<5;i++)mesh(box(.45,.11,.08),red,s*(.75+i),0,0,g);scene.add(g);return{g,s,o:0,t:0}});
/* visiting cars */
const slots=[[18.9,-53.4],[31.9,-53.4],[13.7,-38.6],[26.7,-38.6]].map(([x,z])=>({x,z,c:null})),curve=P=>{const c=new THREE.CatmullRomCurve3(P.map(p=>V(p[0],0,p[1])),false,'centripetal');c.L=c.getLength();return c};
const fleet=[0,1,2,3,4].map(i=>{const m=carModels[(i*2+1)%carModels.length],g=new THREE.Group();for(const im of m.ims){const o=new THREE.Mesh(im.geometry,im.material);g.add(o)}scene.add(g);return{g,st:'away',t:4+i*13,v:0,x:0,z:900,a:0,d:add(i%3===2?'woman':'man',0,0,0,{s:0}),i}});
let busy=null;const seat=(f,s)=>{f.slot=s;s.c=f;f.x=s.x;f.z=s.z;f.a=s.z<-46?PI:0;f.st='parked'};
seat(fleet[1],slots[0]);fleet[1].t=9;seat(fleet[2],slots[3]);fleet[2].t=48;seat(fleet[3],slots[2]);fleet[3].t=85;
{const f=fleet[0];f.st='road';f.want=1;f.lane={u:-75,v:9,v0:10.5,f};lanes[0].push(f.lane)}
function follow(f,dt,vm,end=1){const C0=f.c,left=C0.L-f.s;let vt=Math.min(vm,end?Math.sqrt(2*1.7*Math.max(0,left-.02))+.12:vm);const fx=Math.sin(f.a)*(f.rev?-1:1),fz=Math.cos(f.a)*(f.rev?-1:1);
 for(const p of PPL)if(p.mv&&p.s>0&&p!==f.d){const ex=p.x-f.x,ez=p.z-f.z,l=ex*fx+ez*fz;if(l>1.2&&l<6.4&&Math.abs(ex*fz-ez*fx)<1.3){vt=0;break}}
 f.v+=cl(vt-f.v,-5*dt,1.9*dt);f.v=Math.max(0,f.v);f.s=Math.min(C0.L,f.s+f.v*dt);const u=f.s/C0.L,P=C0.getPointAt(u),D=C0.getTangentAt(cl(u,.001,.999));f.x=P.x;f.z=P.z;f.a=Math.atan2(D.x,D.z)+(f.rev?PI:0);return left<.06}
const path=(f,P,rev)=>{f.c=curve(P);f.s=0;f.rev=rev;};
/* the driver's walk between the car and the lobby */
const foot=s=>[[s.x+1.5,s.z],[s.x+1.4,s.z<-46?-49.6:-42.6],[9.5,-47],[6.6,-46.6],[4.6,-45.4],[4.55,-30.5],[5.8,-26.6],[5.4,-21.4],[1.6,-17.4],[.66,-14.4],[.66,-9],[.66,-5]];
const lobbyY=(x,z)=>Math.abs(x)<4.6&&z>-14.1&&z<-4?1.62*cl((z+13.9)/1.75,0,1):.1;
function trip(p,P,dt){const t=P[p.w];if(!t)return true;const last=p.w===P.length-1,n=hyp(t[0]-p.x,t[1]-p.z);go(p,p.x+(t[0]-p.x)*(last?1:Math.min(1.6,3/Math.max(n,.1))),p.z+(t[1]-p.z)*(last?1:Math.min(1.6,3/Math.max(n,.1))),1.45,dt,4);p.y=lobbyY(p.x,p.z);if(n<(last?.3:.45))p.w++;return p.w>=P.length}
function traffic(dt){
 const c=T%28;sig.x=c<12;sig.z=c>=14.5&&c<25;for(const k of['x','z']){sm[k+'g'].emissiveIntensity=sig[k]?2.4:.03;sm[k+'r'].emissiveIntensity=sig[k]?.03:2.4}
 lanes.forEach((L,k)=>{const ln=LN[k];L.sort((a,b)=>a.u-b.u);const n=L.length,stop=ln.d*-72-11;for(let i=0;i<n;i++){const q=L[i],h=L[(i+1)%n];let gap=n>1?h.u-q.u:900;if(gap<=0)gap+=800;let a=idm(q.v,q.v0,gap-5,q.v-(n>1?h.v:q.v));const r=stop-q.u;if(!sig[ln.ax]&&r>-.5&&(r>q.v*q.v/9||q.v<1.5))a=Math.min(a,idm(q.v,q.v0,r+1.2,q.v));if(q.f&&q.f.want){const b=-10-q.u;if(b<40)a=Math.min(a,(Math.sqrt(Math.max(0,2*1.6*b))+3.4-q.v)*2)}q.a=cl(a,-7,2.2)}
  for(const q of L){q.v=Math.max(0,q.v+q.a*dt);q.u+=q.v*dt;if(!q.f&&q.u>400)q.u-=800}});
 for(const b of boom){b.o+=cl(b.t-b.o,-dt*.8,dt*.9);b.g.rotation.z=b.s*1.38*(b.o*b.o*(3-2*b.o))}
 for(const f of fleet){const L=lanes[0],q=f.lane,s=f.slot,d=f.d;f.t-=dt;
  if(f.st==='away'){f.z=900;if(f.t<=0&&!fleet.some(o=>o.want)&&L.every(o=>Math.abs(o.u+230)>16)){const fr=slots.filter(o=>!o.c);if(fr.length){f.slot=pick(fr);f.slot.c=f;f.st='road';f.want=1;f.lane={u:-230,v:9,v0:10.5,f};L.push(f.lane)}else f.t=5}}
  else if(f.st==='road'){f.x=-q.u;f.z=-68;f.a=-PI/2;f.v=q.v;if(f.want&&q.u>=-10){if(!f.slot){f.slot=slots.find(o=>!o.c);if(f.slot)f.slot.c=f}L.splice(L.indexOf(q),1);path(f,[[f.x,-68],[6.2,-67.5],[3.7,-65.4],[3,-63.2],[3,-61.3]]);f.st='in1'}else if(!f.want&&q.u>215){L.splice(L.indexOf(q),1);f.st='away';f.t=rnd(8,26);f.slot=null}}
  else if(f.st==='in1'){if(follow(f,dt,3.4)){f.want=0;f.st='ask';f.t=1.1}}
  else if(f.st==='ask'){f.v=0;if(f.t<=0&&!busy){busy=f;boom[0].t=1}if(busy===f&&boom[0].o>.92){const x=f.slot.x,up=f.slot.z<-46;path(f,[[3,-61.3],[3,-55],[3.6,-50.6],[6.4,-47.6],[9,-47],[x-6.4,-46.6],...(up?[[x-2.6,-47.2],[x-.4,-49.4]]:[[x-2.6,-45.6],[x-.4,-43.2]]),[x,up?-51.4:-40.8],[x,f.slot.z]]);f.st='in2'}}
  else if(f.st==='in2'){if(f.z>-54)boom[0].t=0;if(follow(f,dt,f.z>-56&&f.x>8?3.1:4)){f.st='parked';f.v=0;busy=null;f.t=rnd(26,60);d.x=s.x+1.3;d.z=s.z;d.w=0;d.s=d.s0;d.st='out';d.vx=d.vz=0;d.mv=1}}
  else if(f.st==='parked'){f.v=0;if(d.st==='out'&&trip(d,foot(s),dt)){d.s=0;d.st=null}if(f.t<=0&&!d.st){d.st='in';const P=foot(s).reverse();d.x=P[0][0];d.z=P[0][1];d.w=1;d.s=d.s0;d.mv=1;f.back=P}if(d.st==='in'&&trip(d,f.back,dt)){d.s=0;d.st='seat'}if(d.st==='seat'&&!busy){busy=f;d.st=null;const up=s.z<-46;path(f,[[s.x,s.z],[s.x,up?-51:-41],[s.x+.5,up?-48.6:-43.4],[s.x+2.4,-46],[s.x+5,-45.7]],1);f.st='rev'}}
  else if(f.st==='rev'){if(follow(f,dt,1.7)){s.c=null;path(f,[[f.x,f.z],[f.x-3,-45.7],[Math.max(9,Math.min(f.x-6,12)),-45.9],[6,-46.6],[.5,-47.6],[-2.4,-50],[-3,-53],[-3,-55.4]]);f.st='out1'}}
  else if(f.st==='out1'){if(follow(f,dt,3.4)){boom[1].t=1;f.st='wait'}}
  else if(f.st==='wait'){if(boom[1].o>.92){path(f,[[-3,-55.4],[-3,-60],[-3,-63.6]]);f.st='out2'}}
  else if(f.st==='out2'){if(f.z<-61){boom[1].t=0;if(busy===f)busy=null}if(follow(f,dt,3.2)){f.st='merge'}}
  else if(f.st==='merge'){if(L.every(o=>{const g=o.u-6;return g>15||g<-34||(o.v<1&&g<-14)})){path(f,[[-3,-63.6],[-3.5,-65.6],[-5.8,-67.5],[-9.5,-68]]);f.st='join';f.lane={u:6,v:3,v0:10.5,f};L.push(f.lane)}}
  else if(f.st==='join'){if(follow(f,dt,5,0)||f.s>=f.c.L-.05){f.lane.u=-f.x;f.lane.v=f.v;f.st='road';f.want=0}else{f.lane.u=-f.x;f.lane.v=f.v}}
  f.g.visible=f.z<800;f.g.position.set(f.x,.05,f.z);f.g.rotation.y=f.a+PI}}
/* guard and people standing around */
const guard=add('man',1.62,-56.9,PI,{sh:0x2f4468,pt:0x1d2430,idle:1});
[[-7.4,-29.4,.9,'man'],[-6.7,-28.7,-2.3,'man'],[-28.6,-21.6,.7,'woman'],[-27.8,-21,-2.2,'man'],[-41.6,18.2,1.2,'woman'],[21.5,8.5,1.5,'woman'],[23,-44.9,2,'man'],[-10.6,-44.6,-PI/2,'man'],[-10.7,-43.4,-PI/2,'man'],[-10.6,-50,-PI/2,'woman'],[43.4,-17.5,1.4,'man'],[43.3,-16.4,1.4,'man'],[-1.6,-4.0,PI,'woman']].forEach(([x,z,a,w],i)=>add(w,x,z,a,{idle:1,cheer:i>6&&i<12,y:i===12?1.63:.09,up:i%3===0?[.35,.05,1.9]:[.05,.05,0],el:i%3===1?.9:.25}));
[[-24.4,39.85],[-23.6,39.85],[12.3,31.85],[-21.6,-26.15],[22.3,34.85],[-36.4,37.85]].forEach(([x,z],i)=>add(i%2?'woman':'man',x,z,PI,{sit:1,y:-.4,el:.7,idle:1}));
[[-30.4,-17.85],[-30.4,-11.85]].forEach(([x,z])=>{add('man',x+.85,z,-1.57,{sit:1,y:-.38,el:.8,idle:1});add('woman',x-.45,z+.75,2.6,{sit:1,y:-.38,el:.8,idle:1})});
for(const p of PPL)p.s0=p.s||1;for(const f of fleet)f.d.s0=f.d.w==='woman'?.95:1,f.d.kind=f.d.w,f.d.w=0;
function idle(){for(const p of PPL)if(p.idle&&p!==mum){const g=Math.sin(T*(p.cheer?2.6:1.3)+p.ph*3);if(p.cheer){const c=Math.sin(T*.35+p.ph)>.55;p.up=c?[2.5+.3*g,2.5-.3*g,0]:[.7,.7,0];p.el=c?.4:1.2;p.y=.09+(c?Math.max(0,g)*.12:0)}else if(!p.sit&&p.up[2]<1.5)p.up=[.2+.2*Math.max(0,g),.06,.8*Math.max(0,g)]}
 const o=Math.max(boom[0].o,boom[1].o);guard.up=o>.05?[.1,1.9,0]:[.05,.05,0];guard.el=.3;guard.a+=ang(boom[0].o>.05?-2.4:PI,guard.a)*.05}
function step(dt){if(dt>0)T+=dt;walkers(dt);basket(dt);cricket(dt);park(dt);traffic(dt);idle()}
return{step,lanes,LN,fleet,PPL,G,Q,slots,boom,sig,get T(){return T}}}
return{N,E,tree,replaced,make}})();
