const $=id=>document.getElementById(id);
const nav=document.querySelector('nav');
function toggle(open){
 nav.classList.toggle('open',open);
 $('menu').setAttribute('aria-expanded',String(open));
}
$('menu').onclick=()=>toggle(!nav.classList.contains('open'));
nav.onclick=()=>toggle(false);
document.onkeydown=e=>{if(e.key==='Escape')toggle(false)};

function time(m){
 return [Math.floor(m/60)%24,m%60].map(x=>String(x).padStart(2,'0')).join(':');
}
function simulate(){
 const d=+$('latency').value,limit=1440+Number($('limit').value),w=+$('windowSize').value;
 const bed=1380,goal=480,ideal=bed+d+goal;
 const plan=Math.min(ideal,limit),shortfall=ideal-plan;
 const length=m=>Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分钟':'');
 const state=$('signal').selectedIndex;
 // Thirty one-minute samples. Require two consecutive active minutes.
 const samples=Array.from({length:30},(_,i)=>[20,21,22].includes(i)&&state===0?0.85:0.12+0.25*Math.sin(i*32)**2);
 const hit=state===2?-1:samples.findIndex((v,i)=>i>30-w&&v>.7&&samples[i-1]>.7);
 const early=hit<0?0:29-hit;
 const actual=goal-shortfall-early;
 const values={duration:length(actual),delay:d+' 分钟',last:time(limit),span:w+' 分钟',start:time(bed+d),plan:time(plan),wake:time(plan-early)};
 for(const id of ['latency','limit','windowSize']){
   const key={latency:'delay',limit:'last',windowSize:'span'}[id];
   $(id).setAttribute('aria-valuetext',values[key]);
 }
 for(const [k,v] of Object.entries(values)){
   const el=$(k);
   if(el.textContent===v)continue;
   if(el.textContent && el.tagName==='B' && !reduce.matches){
     el.getAnimations().forEach(a=>a.cancel());
     el.animate([{opacity:.6,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:160,easing:'ease-out'});
   }
   el.textContent=v;
 }
 $('reason').textContent=(shortfall?'受最迟起床时间限制，预定时长已少 '+shortfall+' 分钟。':'')+
 (early?'窗口内连续两分钟活动较强，提前 '+early+' 分钟提醒。':(state===2?'体动数据缺失':'窗口内未出现连续两分钟的较强活动')+'，按预定时间提醒。')+
 (early+shortfall?'预计比目标少 '+(early+shortfall)+' 分钟。':'预计达到睡眠目标。');
 $('steps').innerHTML=[
 ['预计入睡',time(bed)+' ＋ '+d+' 分钟 → '+values.start],
 ['确定预定时间',values.start+' ＋ '+length(goal)+' → '+time(ideal)+'。'+(shortfall?'超过最迟时间，调整至 '+values.plan+'。':'未超过最迟时间 '+values.last+'。')],
 ['检查腕部体动',time(plan-w)+' – '+values.plan+'，寻找连续两分钟强度均高于 0.7 的信号。'],
 ['模拟提醒 · '+values.wake,$('reason').textContent]
 ].map(([title,body])=>'<li><strong>'+title+'</strong><p>'+body+'</p></li>').join('');
 const prev=$('plot').dataset;
 const x=i=>15+17*i;
 $('plot').innerHTML='<rect x="'+x(30-w)+'" y="4" width="'+17*w+'" height="106" rx="5" fill="#eae6dd"/>'+
 (state===2?'<text x="270" y="65" text-anchor="middle" fill="#595750">无体动数据</text>':samples.map((v,i)=>'<rect x="'+(x(i)+4)+'" y="'+(104-v*100)+'" width="9" height="'+v*100+'" rx="4" fill="#393833"/>').join(''))+
 '<path stroke="#b44927" stroke-width="3" d="M'+x(30-early)+' 2v110"/>'+
 [0,10,20,30].map(i=>'<text x="'+x(i)+'" y="139" fill="#595750" font-size="18" text-anchor="'+(i===0?'start':i===30?'end':'middle')+'">'+time(plan-30+i)+'</text>').join('');
 if(prev.w && !reduce.matches){
   const opts={duration:220,easing:'ease-out'};
   const band=$('plot').firstElementChild;
   band.style.transformOrigin='525px 0';
   band.animate([{transform:'scaleX('+prev.w/w+')'},{transform:'scaleX(1)'}],opts);
   $('plot').querySelector('path').animate([{transform:'translateX('+17*(early-prev.early)+'px)'},{transform:'none'}],opts);
 }
 prev.w=w;prev.early=early;
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const sheet=$('sheet'),grip=$('grip');
const phone=matchMedia('(max-width:760px)');
let origin=null;
function slide(out){
 const away=phone.matches?'translateY(100%)':'translateX(100%)';
 const rest=sheet.style.transform||'none';
 sheet.getAnimations().forEach(a=>a.cancel());
 sheet.style.transform='';
 if(reduce.matches){if(out)sheet.close();return}
 const effect=sheet.animate({transform:out?[rest,away]:[away,'none']},{duration:out?180:260,easing:'ease-out'});
 if(out)effect.onfinish=()=>sheet.close();
}
$('explain').onclick=()=>{sheet.showModal();sheet.scrollTop=0;slide(false)};
$('closeSheet').onclick=()=>slide(true);
sheet.oncancel=e=>{e.preventDefault();slide(true)};
sheet.onclick=e=>{
 const r=sheet.getBoundingClientRect();
 if(e.target===sheet && (e.clientX<r.left||e.clientY<r.top))slide(true);
};
grip.onpointerdown=e=>{
 if(!phone.matches||e.target.closest('button')||sheet.scrollTop>0)return;
 origin=e.clientY;grip.setPointerCapture(e.pointerId);
};
grip.onpointermove=e=>{
 if(origin!==null)sheet.style.transform='translateY('+Math.max(0,e.clientY-origin)+'px)';
};
grip.onpointerup=e=>{
 if(origin!==null && e.clientY-origin>75)slide(true);
 else sheet.style.transform='';
 origin=null;
};
grip.onpointercancel=()=>{origin=null;sheet.style.transform=''};
document.querySelector('form').oninput=simulate;
document.querySelector('form').onreset=()=>requestAnimationFrame(simulate);
simulate();
// Layered ink contours, illustrative only.
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(3,Math.max(2,devicePixelRatio));
 canvas.width=w*k;canvas.height=h*k;
 c.scale(k*w/500,k*h/400);
 const tau=Math.PI*2;
 const bell=(u,center,width)=>Math.exp(-(((u-center)/width)**2));
 for(let j=0;j<112;j++){
   const t=j/111;
   c.beginPath();
   for(let x=0;x<=500;x++){
     const u=x/500;
     const v=u-.13*t;
     const a=bell(v,.25,.15)*57+bell(v,.57,.17)*126+bell(v,.79,.075)*41;
     const y=204+Math.sin(u*Math.PI)*(t-.5)*85+a*Math.sin(tau*(v*2.55-.14*t+.34))+
      8*Math.sin(32*u+5*t)*Math.sin(u*Math.PI)+2*Math.sin(80*u+3*t);
     c.lineTo(x,y);
   }
   c.lineWidth=.74;
   c.strokeStyle='rgba(29,28,24,'+(.36+.42*Math.sin(t*Math.PI))+')';
   c.stroke();
 }
 c.strokeStyle=c.fillStyle='#b34826';c.lineWidth=1.25;
 c.beginPath();c.moveTo(372,42);c.lineTo(372,350);c.stroke();
 c.beginPath();c.arc(372,196,6,0,tau);c.fill();
 c.font='15px Consolas,monospace';c.textAlign='center';c.fillText('07:12',372,30);
 c.fillStyle='#706d65';
 for(let i=0;i<=48;i++)c.fillRect(10+i*10,350,1,i%6?4:10);
}
new ResizeObserver(draw).observe(canvas);

