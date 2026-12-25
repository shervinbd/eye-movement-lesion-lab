const S=require('../sim.js'),Q=require('../lesions.js');let bad=0,n=0;
const ok=(c,m,x)=>{n++;if(!c){bad++;console.log('FAIL',m,x===undefined?'':x)}};
const P=(id,side='R',k=1)=>Q.build(Q.byId(id),side,k);
const C=(id,h,v,o)=>S.chart(P(id),h,v,o);
// run dynamics with a script fn(t,s) and log
function run(id,T,fn,side,k){const s=new S.Sim(id?P(id,side,k):S.healthy(),5),L=[];for(let t=0;t<T;t+=.004){fn&&fn(t,s);s.step(.004);L.push({t,R:{...s.pos.R},L:{...s.pos.L},c:{...s.c},p:{...s.pupil},lid:s.lid('R').pto,b:s.eye.R.back})}return L}
const at=(L,t)=>L.find(x=>x.t>=t);const step=(h,v)=>(t,s)=>{if(t>1){s.target.h=h;s.target.v=v}};
const headTurn=(yaw,pitch,dur)=>(t,s)=>{const x=S.clamp((t-1)/dur,0,1),on=t>1&&t<1+dur;s.head.yaw=yaw*x;s.head.pitch=pitch*x;s.vel.yaw=on?yaw/dur:0;s.vel.pitch=on?pitch/dur:0};
const peak=(L,e,k,a,b)=>Math.max(...L.filter(x=>x.t>a&&x.t<b).map((x,i,r)=>i?Math.abs(x[e][k]-r[i-1][e][k])/.004:0));
const slow=(L,e,k,a,b)=>{const v=L.filter(x=>x.t>a&&x.t<b).map((x,i,r)=>i?(x[e][k]-r[i-1][e][k])/.004:0).sort((p,q)=>p-q);return v[v.length>>1]};
// all finite, both sides mirrored
for(const l of Q.L)for(const sd of ['R','L']){const L=run(l.id,4,(t,s)=>{s.target.h=20*Math.sin(t*2);s.target.v=10*Math.cos(t);s.head.roll=t>2?30:0},sd,.8);ok(L.every(x=>isFinite(x.R.h+x.L.v+x.R.t)),'finite '+l.id)}
let a=S.chart(P('cn6','R'),20,0),b=S.chart(P('cn6','L'),-20,0);ok(Math.abs(a.R.h+b.L.h)<.3,'mirror');
// healthy
let L=run(null,3,step(20,10));ok(Math.abs(at(L,2.5).R.h-20)<1&&Math.abs(at(L,2.5).L.v-10)<1,'healthy saccade');let pk=peak(L,'R','h',1,2.5);ok(pk>280&&pk<650,'main sequence',pk);
L=run(null,3,headTurn(15,0,.15));ok(Math.abs(at(L,1.16).R.h+15)<1.5,'healthy VOR',at(L,1.16).R.h);
// nerves
let c=C('cn3',0,0);ok(c.R.h>12&&c.R.v<-2&&c.R.t<-3,'III down out intorted');ok(C('cn3',0,-20).R.t<c.R.t-2,'III intorts on downgaze');
c=C('cn6',0,0);ok(c.R.h<-12,'VI eso');const inc=(id,k,x,y)=>{const f=q=>q.R[k]-q.L[k];return [f(C(id,...x)),f(C(id,...y))]};let i=inc('cn6','h',[25,0],[-25,0]);ok(i[0]<i[1]-15,'VI worse right',i);
i=inc('cn4','v',[-25,0],[25,0]);ok(i[0]>i[1]+3,'IV worse left',i);const t1=C('cn4',0,0,{roll:40}),t2=C('cn4',0,0,{roll:-40});ok(t1.R.v-t1.L.v>t2.R.v-t2.L.v+3,'BHTT');ok(C('cn4',0,0).R.t>3,'IV extorted');
c=C('cavs',25,20);ok(Math.hypot(c.R.h,c.R.v)<8,'cav frozen',[c.R.h,c.R.v]);c=C('cavs',0,0);ok(Math.abs(c.R.h)<7,'cav near centre',c.R.h);
c=C('nuc3',0,20);ok(c.L.v<13,'nuc III L SR weak',c.L.v);c=C('nuc3',-25,0);ok(Math.abs(c.L.h+25)<2,'nuc III L otherwise full',c.L.h);
c=C('ted',0,20);ok(c.R.v<11,'TED upgaze',c.R.v);ok(C('ted',0,0).R.v<-1,'TED hypotropia',C('ted',0,0).R.v);ok(C('ted',0,-20).R.v<-14,'TED down ok',C('ted',0,-20).R.v);
c=C('duane',25,0);ok(c.R.h<8,'duane no abd',c.R.h);c=C('duane',0,0);ok(Math.abs(c.R.h)<9,'duane near straight',c.R.h);ok(C('duane',-25,0).R.back>1&&C('duane',25,0).R.back<.6,'duane retraction',[C('duane',-25,0).R.back,C('duane',25,0).R.back]);
L=run('mg',12,(t,s)=>{s.target.v=t>1?22:0});ok(at(L,11).lid>at(L,1).lid+.3,'MG fatigue lid');ok(at(L,11).R.v<at(L,2).R.v-3,'MG eye sinks',[at(L,2).R.v,at(L,11).R.v]);
// INO family
c=C('ino',-25,0);ok(c.R.h>-6&&c.L.h<-20,'INO left gaze',[c.R.h,c.L.h]);c=C('ino',25,0);ok(Math.abs(c.R.h-25)<2.5&&Math.abs(c.L.h-25)<2.5,'INO right gaze ok',[c.R.h,c.L.h]);
c=C('ino',0,0);const cn=C('ino',0,0,{near:1});ok(cn.R.h<-7,'INO converges',cn.R.h);
c=C('webino',0,0);ok(c.R.h-c.L.h>12,'WEBINO exo',[c.R.h,c.L.h]);
c=C('oneh',25,0);ok(c.R.h<4&&c.L.h<4,'1.5 right',[c.R.h,c.L.h]);c=C('oneh',-25,0);ok(c.R.h>-6&&c.L.h<-20,'1.5 left',[c.R.h,c.L.h]);
c=C('nuc6',25,0);ok(c.R.h<3&&c.L.h<3,'VI nuc');L=run('nuc6',3.5,headTurn(-25,0,1));ok(at(L,2).R.h<4,'VI nuc doll fails',at(L,2).R.h);
c=C('pprf',25,0);ok(c.R.h<4,'PPRF');L=run('pprf',3.5,headTurn(-25,0,1));ok(at(L,2).R.h>22,'PPRF doll works',at(L,2).R.h);
c=C('fef',0,0);ok(c.R.h>6&&c.L.h>6,'FEF dev right',c.R.h);c=C('fef',-25,0);ok(c.R.h>5,'FEF no left');L=run('fef',3.5,headTurn(25,0,1));ok(at(L,2).R.h<-10,'FEF doll left',at(L,2).R.h);
// vertical
c=C('rimlf',0,20);ok(c.R.v<8);L=run('rimlf',3.5,headTurn(0,-20,1));ok(at(L,2).R.v>18,'riMLF doll',at(L,2).R.v);
L=run('psp',4,step(0,14));const q=peak(L,'R','v',1,3.8);ok(q<120,'PSP slow',q);L=run('pd',4,step(0,14));ok(peak(L,'R','v',1,3)>150,'PD speed');
L=run('pd',3,step(20,0));ok(at(L,1.45).R.h<15&&at(L,2.8).R.h>17,'PD staircase',[at(L,1.45).R.h,at(L,2.8).R.h]);
L=run('pari',4,step(0,20));ok(Math.max(...L.filter(x=>x.t>1.5).map(x=>x.L.h-x.R.h))>6,'CRN converge',Math.max(...L.map(x=>x.L.h-x.R.h)));ok(at(L,3.5).R.v<8,'pari up');
L=run('pari',3,(t,s)=>{s.light=t>1});ok(at(L,2.9).p.R>4.8,'pari no light');L=run('pari',3,(t,s)=>{s.target.near=t>1?1:0});ok(at(L,2.9).p.R<4.4,'pari near');
c=C('thal',0,0);ok(c.R.h<-5&&c.L.h>-1&&c.R.v<-8,'thal down in',[c.R.h,c.L.h,c.R.v]);
// nystagmus slow phase directions
const sl=(id,k,sd)=>slow(run(id,8,null,sd),'L',k,1,8);
ok(sl('vn','h')>2,'VN slow right',sl('vn','h'));ok(sl('vn','h','L')<-2,'VN L');ok(sl('upbeat','v')<-3,'UBN');ok(sl('floc','v')>2,'DBN');ok(sl('wall','h')>1.5,'wall',sl('wall','h'));
for(const [tx,sg] of [[20,-1],[-20,1]]){const l=run('nph',5,(t,s)=>{s.target.h=t>1?tx:0});ok(slow(l,'L','h',2,5)*sg>3,'GEN '+tx,slow(l,'L','h',2,5))}
const pan=run('nod',40);ok(slow(pan,'L','h',8,12)>4&&slow(pan,'L','h',28,32)<-4,'PAN reverses');
// head impulse
const imp=(id,y)=>{const l=run(id,3,headTurn(y,0,.12));return [at(l,1.125).R.h+y,at(l,2.5).R.h+y]};
let z=imp('vn',14);ok(z[0]>7&&Math.abs(z[1])<3.5,'HIT right',z);z=imp('vn',-14);ok(Math.abs(z[0])<4,'HIT left',z);ok(imp('bvp',14)[0]>8&&imp('bvp',-14)[0]<-8,'BVP');
// saccade gains
const first=(id,h)=>{const l=run(id,4,step(h,0));let i=l.findIndex(x=>x.t>1.05&&Math.abs(x.c.h-l[260].c.h)>1.5);while(Math.abs(l[i+3].c.h-l[i].c.h)>.12&&i<l.length-5)i++;return l[i].c.h};
ok(first('fast',20)>23,'fastigial over',first('fast',20));ok(first('fast',-20)>-16,'under',first('fast',-20));ok(first('verm',20)<14,'vermis',first('verm',20));
c=C('skew',0,0);ok(c.L.v-c.R.v>6&&c.R.t>4&&c.L.t>4,'skew',[c.R,c.L].map(x=>[x.v,x.t]));
const pu=(id,d)=>{const s=(t,s)=>{if(t>1){s.target.vh=12*d;s.target.h=12*d*(t-1)}};return slow(run(id,2.8,s),'R','h',1.3,2.7)};ok(pu('mt',1)<6&&pu('mt',-1)<-10,'MT pursuit',[pu('mt',1),pu('mt',-1)]);

// ---- version 2 ----
c=S.chart(S.healthy(),46,0);ok(c.R.h>43&&c.L.h>43,'healthy full right',[c.R.h,c.L.h]);
c=C('cn3s',0,20);ok(c.R.v<c.L.v-10,'III sup: no upgaze',[c.R.v,c.L.v]);c=C('cn3s',-40,0);ok(Math.abs(c.R.h-c.L.h)<7,'III sup adducts',[c.R.h,c.L.h]);
c=C('cn3i',-30,0);ok(c.R.h>c.L.h+20,'III inf no adduction',[c.R.h,c.L.h]);{const p=Q.build(Q.byId('cn3i'),'R',1);ok(p.pup.R.base>6&&p.pto.R<.1,'III inf pupil, no ptosis',[p.pup.R,p.pto.R])}
c=C('cn3i',0,20);ok(c.R.v>5,'III inf still rises',c.R.v);
for(const [h,v,k] of [[40,0,'h'],[-40,0,'h'],[0,20,'v'],[0,-24,'v']]){c=C('mfs',h,v);ok(Math.abs(c.R[k])<26&&Math.abs(c.L[k])<26,'MFS '+h+','+v,[c.R[k],c.L[k]])}
{const v=(id)=>{const l=run(id,9);let d=0,u=0;for(let i=1;i<l.length;i++){const x=(l[i].R.v-l[i-1].R.v)/(l[i].t-l[i-1].t);if(isFinite(x)){d=Math.min(d,x);u=Math.max(u,x)}}return [-d,u]};let a=v('bob');ok(a[0]>3*a[1],'bobbing fast down',a);a=v('dip');ok(a[1]>3*a[0],'dipping fast up',a)}
ok(Math.abs(at(run('bob',3.5,headTurn(-25,0,1)),2).R.h)<4,'bobbing doll absent');ok(at(run('dip',3.5,headTurn(-25,0,1)),2).R.h>18,'dipping doll present');
c=C('thalpl',0,0);ok(c.R.h>4&&c.L.h>4,'thal posterolateral toward lesion',c.R.h);ok(at(run('thalpl',3.5,headTurn(25,0,1)),2).R.h<-10,'thalpl doll');
c=C('thalww',0,0);ok(c.R.h<-5&&c.L.h<-5,'wrong way',c.R.h);c=C('thales',0,0);ok(c.L.h-c.R.h>8,'thal esotropia',[c.R.h,c.L.h]);c=C('thalad',40,0);ok(c.R.h>36,'thalad full');
const E=require('../ear.js'),eye=(id,side,prog,ps,step)=>{const s=new S.Sim(Q.build(Q.byId(id),side,1),5);s.ear.treating=E.PROG[prog].kind==='treat';let o=null,a=[0,0,0],n=0;for(let t=0;t<E.length(prog);t+=.004){const b=E.at(prog,ps,t);s.body=b.body;if(b.loosen)s.ear.loosen();s.step(.004);const r=[s.eye.L.h,s.eye.L.v,s.eye.L.t];if(o&&b.i===step&&!b.moving){const v=r.map((x,i)=>(x-o[i])/.004);if(Math.hypot(...v)<60){a=a.map((x,i)=>x+v[i]);n++}}o=r}return {v:a.map(x=>x/n),ear:s.ear}};
for(const sd of ['R','L']){const m=sd==='R'?1:-1,ot=sd==='R'?'L':'R';let r=eye('bppvp',sd,'dh',sd,1);ok(r.v[1]<-1.5&&r.v[2]*m<-1.5,'PC DH slow down, away '+sd,r.v);r=eye('bppvp',sd,'dh',ot,1);ok(Math.hypot(...r.v)<.4,'PC other side silent',r.v);
 r=eye('bppvh',sd,'roll','R',1);let q=eye('bppvh',sd,'roll','R',3);ok(r.v[0]<-1&&q.v[0]>1,'geotropic',[r.v,q.v]);ok((Math.abs(r.v[0])-Math.abs(q.v[0]))*m>0,'geotropic stronger affected',[r.v[0],q.v[0]]);
 r=eye('bppva',sd,'roll','R',1);q=eye('bppva',sd,'roll','R',3);ok(r.v[0]>1&&q.v[0]<-1&&(Math.abs(r.v[0])-Math.abs(q.v[0]))*m<0,'apogeotropic',[r.v[0],q.v[0]]);
 r=eye('bppvh',sd,'bow','R',1);ok(r.v[0]*m<-.5,'bow beats to affected',r.v);r=eye('bppva',sd,'bow','R',1);ok(r.v[0]*m>.5,'bow apogeo',r.v);
 r=eye('bppvs',sd,'hang','R',1);ok(r.v[1]>1.5,'AC downbeat',r.v);
 for(const [id,p] of [['bppvp','epley'],['bppvp','semont'],['bppvh','lempert'],['bppvh','gufoni'],['bppvs','yacovino']]){ok(eye(id,sd,p,sd,0).ear.gone,id+' '+p+' clears');if(p!=='yacovino')ok(!eye(id,sd,p,ot,0).ear.gone,id+' '+p+' wrong side')}
 for(const p of ['gufonia','shake']){const e=eye('bppva',sd,p,sd,0).ear;ok(!e.stuck&&!e.gone,'freed '+p);e.settle();e.treating=true;for(let t=0;t<E.length('lempert');t+=.01)e.step(.01,E.at('lempert',sd,t).body);ok(e.gone,p+' then lempert')}}
for(const l of Q.L){ok('PC'.includes(l.loc),'loc '+l.id);if(l.loc==='C'&&!['aica'].includes(l.id))ok(l.tracts&&l.tracts.length,'tracts '+l.id)}
{const src=require('fs').readFileSync(require.resolve('../lesions.js'),'utf8'),keys=[...src.matchAll(/^  (\w+): \[(?=['"][^\n]*?, (?:19|20)\d\d, )/gm)].map(m=>m[1]);ok(keys.length>70&&new Set(keys).size===keys.length,'duplicate reference keys',keys.filter((k,i)=>keys.indexOf(k)!==i))}
/* expected eye movement named for each maneuver step */
{const W=(c,st,id,sd,lo)=>E.expected({side:sd,canal:c,stuck:st,amp:1.8},id,sd,lo).map(E.beatWords),o=x=>x==='R'?'right':'left';
for(const sd of ['R','L']){const n=o(sd),f=o(sd==='R'?'L':'R'),up=`Upbeat, top of the eyes beats toward the ${n} ear`,dn=`Downbeat, top of the eyes beats toward the ${n} ear`;
 const e=W('posterior',0,'epley',sd);ok(e[1]===up&&e[2]===up&&e[3]===up&&e[0]==='No nystagmus'&&e[5]==='No nystagmus','epley eyes',e);
 const s=W('posterior',0,'semont',sd);ok(s[1]===up&&s[2]===up,'semont eyes',s);const y=W('anterior',0,'yacovino',sd);ok(y[1]===dn&&y[0]==='No nystagmus','yacovino eyes',y);
 ok(W('horizontal',0,'lempert',sd)[1]==='Beats '+f,'barbecue eyes');ok(W('horizontal',0,'gufoni',sd)[1]==='Beats '+f,'gufoni eyes');ok(W('horizontal',1,'gufonia',sd)[1]==='Beats '+f,'apogeotropic gufoni eyes');ok(W('horizontal',1,'lempert',sd,true)[1]==='Beats '+f,'barbecue after freeing');}}
for(const l of Q.L)ok(!l.treat===!/^bppv/.test(l.id),'treatment only for BPPV',l.id);
for(const l of Q.L)ok(!/\b(CTA|MRA|urgent\w*|thiamine|next step)\b/i.test([l.see,l.tell,l.causes,l.note].join(' ')),'no work-up or treatment advice',l.id);
// ---- forms: each card's alternative patterns ----
{const F=(id,f,k=1,side='R')=>Q.build(Q.byId(id),side,k,f),dyn=(id,f,T,fn,side)=>{const s=new S.Sim(F(id,f,1,side),5),L=[];for(let t=0;t<T;t+=.004){fn&&fn(t,s);s.step(.004);L.push({t,R:{...s.pos.R},L:{...s.pos.L},c:{...s.c}})}return L};
 const land=(f,h)=>{const l=dyn('wall',f,4,step(h,0)),i=l.findIndex(x=>x.t>1.05&&Math.abs(x.c.h-l[260].c.h)>3);let j=i;while(Math.abs(l[j+3].c.h-l[j].c.h)>.12)j++;return l[j].c.h},hold=(id,f,h,side)=>slow(dyn(id,f,5,(t,s)=>{s.target.h=h;},side),'L','h',2,5);
 ok(Math.abs(land(0,20)-20)<3,'wall form 0 lands',land(0,20));ok(land(1,20)>23,'wall form 1 overshoots',land(1,20));ok(land(0,-20)>-16,'wall left short',land(0,-20));
 ok(hold('wall',0,-20)>7&&Math.abs(hold('wall',0,19))<1.5&&hold('wall',0,38)<-1,'wall drift by gaze',[-20,0,19,38].map(h=>hold('wall',0,h)));ok(hold('wall',0,20,'L')<-7,'wall mirrored');
 {const s=new S.Sim(F('wall',0),5);s.dark=true;for(let i=0;i<1000;i++)s.step(.004);ok(s.pos.L.h>11&&s.pos.L.h<22,'wall dark deviates to lesion',s.pos.L.h)}
 const b=(f,side)=>[28,0,-28].map(h=>hold('pica',f,h,side));let q=b(0);ok(q[0]<-2&&q[1]<-2&&q[2]>2,'pica changes',q);q=b(1);ok(q.every(x=>x<-1.5),'pica one way',q);q=b(2);ok(q[0]<-2&&Math.abs(q[1])<.7&&Math.abs(q[2])<.7,'pica right gaze only',q);q=b(2,'L');ok(q[2]>2&&Math.abs(q[0])<.7,'pica mirrored',q);
 const ch=(id,f,h,v)=>S.chart(F(id,f),h,v);let c=ch('ino',1,0,0);ok(c.R.v-c.L.v>3&&c.R.t<-2,'ino skew',c.R);c=ch('thal',1,0,20);ok(c.R.v<8,'thal up');c=ch('thal',1,0,0);ok(Math.abs(c.R.h-c.L.h)<2,'thal straight');c=ch('thal',2,0,20);ok(c.R.v>18,'thal small normal');
 c=ch('thalpl',1,0,0);ok(c.R.v-c.L.v>2.5&&Math.abs(c.R.h)<2,'thalpl skew');{const m=S.chart(F('thalpl',1,1,'L'),0,0);ok(m.L.v-m.R.v>2.5,'thalpl skew, left bleed: right eye lower',[m.R.v,m.L.v])}c=ch('thalpl',2,-40,0);ok(c.R.h<-36,'thalpl small full');c=ch('thalad',1,0,20);ok(c.R.v<8,'thalad up');c=ch('skew',1,0,0);ok(c.R.t>4&&Math.abs(c.L.t)<1.5&&c.L.v-c.R.v>6,'skew one eye',[c.R.t,c.L.t]);
 for(const l of Q.L)if(l.forms)l.forms.forEach((f,i)=>{ok(f[1]&&(l.forms.length<2||f[0]),'form text '+l.id);for(const sd of ['R','L']){const s=new S.Sim(Q.build(l,sd,.6,i),5);for(let t=0;t<3;t+=.01){s.target.h=30*Math.sin(t*3);s.step(.01)}ok(isFinite(s.pos.R.h+s.pos.L.v+s.pos.R.t),'finite form '+l.id+i)}});
 const e=new E.Ear({side:'R',canal:'horizontal',stuck:1}),bd=E.at('roll','R',10).body,y=[];for(let i=0;i<3000;i++)y.push(Math.abs(e.step(.01,bd).h));const pk=y.indexOf(Math.max(...y));ok(pk>300&&pk<800&&y[2900]<.75*y[pk]&&y[1000]>.6*y[pk],'cupula builds then fades',[pk,y[pk],y[1200],y[2900]])}
console.log(n,'checks,',bad,'failed');
