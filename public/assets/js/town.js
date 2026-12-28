/* The payroll town. One daylight picture plus separate light-only pictures, mixed on the graphics card,
   so every client's lights, every path and the time of day can change on their own. */
const FS=`precision highp float;varying vec2 v;uniform sampler2D b,d,l0,l1,l2,l3,l4;uniform vec4 rect;uniform vec2 res;uniform float night,fade,rv[6],pu[6],hq,lamps;uniform vec3 bc[6];
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){vec2 px=vec2(v.x,1.-v.y)*res;vec2 u=(px-rect.xy)/rect.zw;vec2 t=vec2(u.x,1.-u.y);vec3 sky=mix(vec3(1.),vec3(.0116,.0033,.0423),night);
 if(u.y<0.||u.y>1.||u.x<0.||u.x>1.){gl_FragColor=vec4(pow(sky,vec3(.4545)),1.);return;}
 vec3 a=lin(texture2D(b,t).rgb),p=lin(texture2D(l0,t).rgb),q=lin(texture2D(l1,t).rgb),r=lin(texture2D(l2,t).rgb),s=lin(texture2D(l3,t).rgb),w=lin(texture2D(l4,t).rgb);vec3 m=texture2D(d,t).rgb;
 float on=m.g>.3?1.:0.,id=floor(m.b/max(m.g,.01)*8.+.5)-1.,pt=m.r/max(m.g,.01);vec3 sum=vec3(0.);float ab=0.;vec3 pc=mix(vec3(.30,.09,.98),vec3(.52,.24,1.),night);
 for(int i=0;i<6;i++){float L=i==0?p.r:i==1?p.g:i==2?p.b:i==3?q.r:i==4?q.g:q.b;float f=rv[i];
  if(on>.5&&abs(id-float(i))<.5){f=smoothstep(pt-.03,pt+.01,rv[i]*1.04);float x=pt-pu[i];sum+=vec3(1.,.62,.92)*exp(-x*x*260.)*f*m.g*1.1;}
  else if(on>.5)f=0.;
  sum+=pc*L*f*1.35;ab+=L*f*1.6;}
 for(int i=0;i<6;i++){float L=i==0?r.r:i==1?r.g:i==2?r.b:i==3?s.r:i==4?s.g:s.b;sum+=bc[i]*L;ab+=L*max(bc[i].r,max(bc[i].g,bc[i].b))*.9;}
 vec3 hc=mix(vec3(.45,.20,1.),vec3(1.,.70,.40),night);sum+=hc*w.r*hq;ab+=w.r*hq*.8;sum+=vec3(1.,.66,.36)*w.g*lamps;
 vec3 day=min(a*1.17,vec3(1.));day*=1.-min(ab,.82);vec3 c=mix(day,a*vec3(.055,.040,.165),night)+sum;
 c=mix(sky,c,smoothstep(0.,1.,clamp(u.y/max(fade,.001),0.,1.)));c=min(c,vec3(1.));gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;
const CORAL=[1,.17,.10],VIOLET=[.40,.15,1],WARM=[1,.70,.40],N=['vets','dental','xyz','hmrc','join','print'];
const SPOT={wide:{hq:[.5654,.4736],hmrc:[.5549,.1053],xyz:[.7119,.1281],dental:[.9061,.4597],vets:[.7683,.6965],join:[.4068,.3077],print:[.2289,.4852]},tall:{hq:[.5,.4488],hmrc:[.5,.2205],xyz:[.7547,.2324],dental:[1.07,.44],vets:[.8293,.5857],join:[.243,.347],print:[-.07,.4566]}};
const NAME={vets:'Fernhill Vets',dental:'Northgate Dental',xyz:'Priory Surveyors',hmrc:'HMRC',join:'Oakmere Joinery',print:'Copperfield Print Works'},ASK={vets:'Hours not in',dental:'Leaver to confirm',xyz:'Waiting for approval',hmrc:'FPS due today',join:'New starter to add',print:'BACS to submit'},DONE={vets:'Hours received',dental:'Leaver confirmed',xyz:'Payroll approved',hmrc:'FPS submitted',join:'Starter added',print:'BACS submitted'};
const mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=Math.min(1,Math.max(0,k));return k*k*(3-2*k)};
export function town(root,{reduce,icon}){
  const cv=root.querySelector('canvas'),tags=root.querySelector('.tags'),small=matchMedia('(max-width:820px),(max-aspect-ratio:9/10)'),kind=small.matches?'tall':'wide',P=SPOT[kind],asp=kind==='tall'?.75:2,suf=kind==='tall'?'t':'w';
  const S=Object.fromEntries(N.map((n,i)=>[n,{s:0,t:0,rv:0,c:[0,0,0],a:0,p:i*.37}]));
  const el=Object.fromEntries(N.map(n=>{const b=document.createElement('button');b.className='tag2';b.tabIndex=-1;b.innerHTML=`<i>${icon('check')}</i><span><b>${NAME[n]}</b><em></em></span>`;tags.append(b);b.onclick=()=>{if(S[n].s===1)set(n,2)};return[n,b]}));
  function set(n,s){const o=S[n];o.s=s;o.t=0;const e=el[n];e.dataset.s=s;S[n].hw=0;if(s===1)e.querySelector('em').textContent=ASK[n];if(s===3)e.querySelector('em').textContent=DONE[n]}
  // who raises a deadline next, and when it is cleared: one calm event at a time
  const order=kind==='tall'?['join','vets','hmrc','xyz']:['join','vets','hmrc','xyz','print','dental'];let turn=0,clock=0;
  set(order[0],3);S[order[0]].rv=1;set(order[1],1);if(reduce){set(order[2],3);S[order[2]].rv=1}
  let gl=null,U={},ready=false,mx=0,my=0,tx=0,ty=0;
  try{gl=cv.getContext('webgl',{antialias:false,alpha:false})}catch(e){}
  if(gl){const sh=(k,s)=>{const o=gl.createShader(k);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o));return o},pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(pr,0,'a');gl.linkProgram(pr);gl.useProgram(pr);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    for(const n of['rect','res','night','fade','rv','pu','hq','lamps','bc'])U[n]=gl.getUniformLocation(pr,n);
    const load=(n,src,i)=>new Promise((ok,no)=>{const m=new Image();m.onload=()=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,m);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.uniform1i(gl.getUniformLocation(pr,n),i);ok()};m.onerror=no;m.src=src});
    Promise.all([load('b',`/assets/img/town/${suf}-day.webp`,0),load('d',`/assets/img/town/${suf}-paths.png`,1),...[0,1,2,3,4].map(i=>load('l'+i,`/assets/img/town/${suf}-l${i}.jpg`,i+2))]).then(()=>{ready=true}).catch(()=>{})}
  const size=()=>{const k=Math.min(devicePixelRatio||1,Math.max(1,2400/cv.clientWidth),2);cv.width=Math.round(cv.clientWidth*k);cv.height=Math.round(cv.clientHeight*k);gl?.viewport(0,0,cv.width,cv.height)};size();addEventListener('resize',size);
  if(!reduce)addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){tx=e.clientX/innerWidth-.5;ty=e.clientY/innerHeight-.5}},{passive:true});
  const small2=document.querySelector('.hc .small');let te=0,tw=0;const textEnd=()=>{if(tw!==innerWidth){tw=innerWidth;te=small2.getBoundingClientRect().bottom+scrollY;document.documentElement.style.setProperty('--te',te+'px')}return te};document.fonts?.ready.then(()=>{tw=0});
  function frame(d,{night,zoom,show,all,fx}){
    const W=root.clientWidth,H=root.clientHeight;mx+=(tx-mx)*(1-Math.exp(-d*3));my+=(ty-my)*(1-Math.exp(-d*3));
    let w,h,x,y;if(kind==='tall'){h=Math.max(H*.8,W/asp*1.02)*zoom;w=h*asp;x=(W-w)*.5;y=Math.max((H-h)*.5,textEnd()-h*.1-scrollY*.7)}else{const k=1.05*zoom;w=Math.max(W,H*asp)*k;h=w/asp;x=(W-w)*fx-mx*W*.006;y=(H-h)*.3-my*H*.012}
    const px0=n=>x+P[n][0]*w;
    if(!reduce&&show>.02){clock+=d;if(clock>2.5){clock=0;const live=N.filter(n=>S[n].s===1);if(live.length>1||(live.length&&turn%2))set(live.sort((a,b)=>S[b].t-S[a].t)[0],2);else{const n=order.find(n=>S[n].s===0&&S[n].ok!==false)||order.filter(n=>S[n].s===3).sort((a,b)=>S[b].t-S[a].t)[0];if(n)set(n,1)}turn++}}
    N.forEach((n,i)=>{const o=S[n];o.t+=d;if(o.s===2&&(o.rv=Math.min(1,o.rv+d/1.5))>=1)set(n,3);if((o.s===0||o.s===1)&&o.rv>0)o.rv=Math.max(0,o.rv-d*1.4);if(o.s===3&&o.t>9&&!reduce)set(n,0);
      o.p=(o.p+d*.32)%1.5;const g=o.s===1?CORAL.map(c=>c*(.62+.2*Math.sin(o.t*2.4))):o.s===2?CORAL.map((c,j)=>mix(c,VIOLET[j],sm(o.rv))*.7):o.s===3?VIOLET.map(c=>c*.62*Math.max(.35,1-o.t/9)):[0,0,0];
      for(let j=0;j<3;j++){const goal=mix(g[j],WARM[j]*1.25,sm(Math.max(night*1.3-.15,all)));o.c[j]+=(goal-o.c[j])*(1-Math.exp(-d*4))}
      o.ok=px0(n)>30&&px0(n)<W-30;const e=el[n],hw=(o.hw||=e.lastChild.offsetWidth/2)+14,on=(o.s>0)&&show>.02,px=x+P[n][0]*w,py0=y+P[n][1]*h,py=kind==='wide'&&py0>0?Math.max(py0,158):py0,vis=on&&px>30&&px<W-30&&py>(kind==='tall'?textEnd()+62:157);e.classList.toggle('on',vis);e.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;e.style.setProperty('--sx',Math.min(0,W-px-hw)+Math.max(0,hw-px)+'px')});
    tags.style.opacity=show;tags.style.visibility=show>.02?'visible':'hidden';
    if(!ready)return;root.classList.add('live');const k=cv.width/W;
    gl.uniform4f(U.rect,x*k,y*k,w*k,h*k);gl.uniform2f(U.res,cv.width,cv.height);gl.uniform1f(U.night,night);gl.uniform1f(U.fade,kind==='tall'?.2:.10);
    gl.uniform1fv(U.rv,N.map(n=>Math.max(sm(S[n].rv),all)));gl.uniform1fv(U.pu,N.map(n=>S[n].p-.2));gl.uniform1f(U.hq,mix(.42,1.3,night));gl.uniform1f(U.lamps,night);gl.uniform3fv(U.bc,N.flatMap(n=>S[n].c));gl.drawArrays(gl.TRIANGLES,0,3)}
  return{frame,set}}
