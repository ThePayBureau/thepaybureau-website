import Lenis from './lenis.mjs';
import {town} from './town.js';
import {$,$$,reduce,wait,ic,add,key,back,fmt,num,DM,LONG,T,face,chip,tag,ST,MRR,MON,mrr,DECL,dueNote,payDate,product} from './product.js';
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),gbp=n=>'£'+Math.round(n).toLocaleString('en-GB'),today=T;

/* ---------- the live product previews ---------- */
const demo=product($('#demo'),{start:'pay',label:'Interactive preview of BureauFlow',script:[['status','Elm & Oak Interiors','work'],['status','Calderbrook Estates','done'],['go','dash'],['member',0],['go','met'],['rest',2600]]});
const dash=product($('#dash2'),{start:'dash',label:'Interactive preview of the BureauFlow management dashboard',script:[['member',0],['member',1],['status','Fernhill Vets','run'],['rest',2600]]});

/* ---------- platform layers ---------- */
const row=(a,b,t)=>`<div><b>${a}</b><span>${b}</span>${t}</div>`,run=(who,n,s)=>`<div>${face(who)}<b>${n}</b><span>${fmt(payDate(n))}</span>${chip(s)}</div>`;
$('#stack').innerHTML=[['base','pound-sterling','Your payroll software',`<div class="ll">${[['Gross pay','Calculated'],['Tax and NI','Calculated'],['Payslips','Produced'],['FPS','Submitted to HMRC']].map(r=>`<div><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div>`],
 ['','users','Clients and pensions',`<div class="ll">${DECL.filter((_,i)=>[0,1,2,4].includes(i)).map(d=>row(d[0],d[1],tag(d[6],d[7]))).join('')}</div>`],
 ['','calendar-days','Deadlines and checklists',`<div class="ll">${run('tom','Kestrel Logistics','hold')+run('priya','Elm & Oak Interiors','wait')+run('marcus','Northgate Dental','work')+run('sara','Pennywell Architects','appr')}</div>`],
 ['','trending-up','Bureau metrics',mrr()]].map((l,i)=>`<div class="lay ${l[0]}" data-l="${i}"><h4>${ic(l[1])}${l[2]}</h4>${l[3]}</div>`).join('');
const lays=$$('.lay'),lis=$$('#layers li').reverse(),plat=$('.plat'),stack=$('#stack');let pp=0,pv=-1;
function layers(d){const r=plat.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const goal=clamp(-r.top/(r.height-innerHeight));pp=reduce?goal:pp+(goal-pp)*(1-Math.exp(-d*8));if(Math.abs(pp-pv)<.0002)return;pv=pp;
  const s=t=>t*t*(3-2*t),tilt=s(clamp(pp/.16));stack.style.setProperty('--t',tilt.toFixed(4));let on=0;
  lays.forEach((l,i)=>{const k=i?s(clamp((pp-.1-(i-1)*.25)/.26)):1;l.style.transform=`translateZ(${(i*7.4*tilt+(1-k)*16).toFixed(2)}em)`;l.style.opacity=i?clamp(k*2.2):1;if(k>.35)on=i});
  lis.forEach((l,i)=>l.classList.toggle('on',small()?i===on:i<=on))}
const small=()=>innerWidth<=820;if(small())document.documentElement.classList.add('sm');

/* ---------- features ---------- */
const M0=new Date(today.getFullYear(),today.getMonth()+(today.getDate()>15?1:0),1),mx=new Date(M0.getFullYear(),M0.getMonth()+1,0);
const RULE={lwd:['Last working day',()=>back(mx)],lfri:['Last Friday',()=>{let d=mx;while(d.getDay()!==5)d=add(d,-1);return back(d)}],d25:['The 25th',()=>back(new Date(M0.getFullYear(),M0.getMonth(),25))]};
const epsFor=p=>new Date(p.getFullYear(),p.getMonth()+(p.getDate()<=5?0:1),19),days=[];
for(let d=add(M0,-((M0.getDay()+6)%7)),e=add(new Date(M0.getFullYear(),M0.getMonth()+1,19),7);d<=e||d.getDay()!==1;d=add(d,1))if(d.getDay()%6)days.push(d);
$('#u1').innerHTML=`<div class="seg" role="group" aria-label="Pay date">${Object.entries(RULE).map(([k,v])=>`<button data-k="${k}">${v[0]}</button>`).join('')}</div><div class="dg"><div class="cal" aria-hidden="true">${['Mon','Tue','Wed','Thu','Fri'].map(d=>`<span>${d}</span>`).join('')}${days.map(d=>`<i data-d="${key(d)}" class="${d.getMonth()!==M0.getMonth()?'o':''}">${d.getDate()}</i>`).join('')}</div><div class="due" aria-live="polite"></div></div>`;
function setCal(k){const p=RULE[k][1](),e=epsFor(p);$$('#u1 .seg button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));let ew=e;while(ew.getDay()%6===0)ew=add(ew,-1);
  $$('#u1 .cal i').forEach(i=>{i.classList.toggle('pay',i.dataset.d===key(p));i.classList.toggle('eps',i.dataset.d===key(ew))});
  $('#u1 .due').innerHTML=[['Pay','#D2214A',fmt(p,LONG),'Employees paid'],['FPS','#D2214A','By '+fmt(p,{day:'numeric',month:'long'}),'On or before pay day'],['EPS','#5B34C4',fmt(e,LONG),'If there’s anything to claim or report']].map(r=>`<div style="--k:${r[1]}"><em>${r[0]}</em><p><b>${r[2]}</b><span>${r[3]}</span></p></div>`).join('')}
$('#u1 .seg').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setCal(b.dataset.k)});setCal('lwd');
const CK=['Hours and changes received','New starters and leavers added','Payroll processed','Draft sent to client','Client approved','FPS submitted'];let done=0;
$('#u2').innerHTML=`<div class="ckh">${face('tom')}<div><h4>Oakmere Joinery, monthly payroll</h4><p class="sub"></p></div></div><div class="pg2"><i></i></div><div class="ck">${CK.map((c,i)=>`<button data-c="${i}" aria-pressed="false"><span class="bx">${ic('check')}</span><u>${c}</u></button>`).join('')}</div>`;
function tick(){const b=$$('#u2 .ck button');b.forEach(x=>x.classList.toggle('y',x.getAttribute('aria-pressed')==='true'));done=b.filter(x=>x.classList.contains('y')).length;$('#u2 .sub').textContent=`${done} of ${CK.length} done`;$('#u2 .pg2 i').style.transform=`scaleX(${done/CK.length})`}
$('#u2').addEventListener('click',e=>{const b=e.target.closest('button');if(b){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');tick()}});tick();
async function runCk(){for(const b of $$('#u2 .ck button').slice(0,4)){await wait(520);b.setAttribute('aria-pressed','true');tick()}}
$('#u3').innerHTML=`<h4>Pension declarations</h4><div class="pn" style="margin-top:.9em">${DECL.filter((_,i)=>[0,1,2,3,4].includes(i)).map((d,n)=>`<div style="--n:${n}"><b>${d[0]}</b><span>${d[1]}</span><span>${num(add(T,d[4]))} <em class="${d[4]<0?'red':'amber'}">${dueNote(d[4])}</em></span>${tag(d[6],d[7])}</div>`).join('')}</div>`;
$('#u4').innerHTML=`<h4>Audit trail</h4><div class="au" style="margin-top:.9em">${[['priya','Status changed','Elm & Oak Interiors','09:42','work'],['tom','Pay date moved to '+fmt(add(T,7)),'Oakmere Joinery','09:31'],['elin','Status changed','Fernhill Vets','09:15','appr'],['marcus','Pension provider updated','Northgate Dental','08:58'],['sara','Run completed','Quayside Brewing Co','08:40','done']].map((r,n)=>`<div style="--n:${n}">${face(r[0])}<p><b>${r[1]}</b><br><span>${r[2]}</span></p>${r[4]?chip(r[4]):'<i></i>'}<span>${r[3]}</span></div>`).join('')}</div>`;
const once=(el,f,t=.4)=>new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();f()}},{threshold:t}).observe(el);
once($('#u2'),runCk);['#u3','#u4'].forEach(s=>once($(s),()=>$(s).classList.add('seen'),.2));
const fas=$$('#fl a'),arts=$$('.fp article');

/* ---------- metrics ---------- */
const cb=$('#chart'),AVG=5458.72,ML=$('#ml').textContent;cb.innerHTML=mrr();const vb=$('.vb',cb);if(!reduce){vb.classList.add('off');once(cb,()=>{vb.classList.remove('off');const t0=performance.now(),n=[[$('#mv'),AVG,'£','',0]].concat($$('.mg dd').map(d=>[d,+d.dataset.n,d.dataset.p||'',d.dataset.s||'',(d.dataset.n.split('.')[1]||'').length]));(function f(t){const k=clamp((t-t0)/1500),e=1-(1-k)**4;n.forEach(x=>x[0].textContent=x[2]+(x[1]*e).toLocaleString('en-GB',{minimumFractionDigits:x[4],maximumFractionDigits:x[4]})+x[3]);if(k<1)requestAnimationFrame(f)})(t0)},.3)}
vb.addEventListener('pointermove',e=>{const d=e.target.closest('[data-i]');if(!d)return;$$('.hv',vb).forEach(x=>x.classList.remove('hv'));d.classList.add('hv');$('#mv').textContent=gbp(MRR[d.dataset.i]);$('#ml').textContent='Monthly recurring revenue, '+MON[d.dataset.i]});
vb.addEventListener('pointerleave',()=>{$$('.hv',vb).forEach(x=>x.classList.remove('hv'));$('#mv').textContent=gbp(AVG);$('#ml').textContent=ML});

/* ---------- frame loop ---------- */
const lenis=reduce?null:new Lenis({lerp:.09,anchors:{offset:-80}}),world=town($('#world'),{reduce,icon:ic}),hero=$('#hero'),fin=$('#end');let last=0;
const onScreen=e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight},ease=k=>{k=clamp(k);return k*k*(3-2*k)};
function step(d){$('#top').classList.toggle('on',scrollY>30);layers(d);
  let a=0;arts.forEach((x,i)=>{if(x.getBoundingClientRect().top<innerHeight*.5)a=i});fas.forEach((x,i)=>x.classList.toggle('on',i===a));
  const h=onScreen(hero),v=innerHeight,k=scrollY/v;
  if(h){world.frame(d,{night:ease((k-.58)/.5),zoom:1+.16*ease(k/1.4),show:1-ease((k-.14)/.2),all:ease((k-.65)/.5),fx:.1});hero.style.setProperty('--patch',1-ease((k-.55)/.35))}
  else if(onScreen(fin)){const q=clamp((v-fin.getBoundingClientRect().top)/v);world.frame(d,{night:1,zoom:1.12-.08*ease(q),show:0,all:1,fx:.04})}}
function loop(n){const d=Math.min(.05,(n-last)/1000||.016);last=n;lenis?.raf(n);step(d);if(!window.__manual)requestAnimationFrame(loop)}
requestAnimationFrame(loop);window.__bf={step,ready:true,setCal,world,demo,dash};
