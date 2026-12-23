import {installPointPersistence} from './point-persistence.js?v=20261223-games1';
const modes=['duel','sugar','order','estimate','calorie'];
const modeNames=['저울 대결','각설탕 쌓기','순위 맞히기','영양소 추측','100kcal 담기'];
const idx=modes.indexOf(new URLSearchParams(location.search).get('mode'));
const slot=idx<0?2:idx,mode=modes[slot],modern=slot>=2;
const surface=document.getElementById('orchard'),panel=surface.querySelector('.stage'),veil=surface.querySelector('.veil'),retry=veil.querySelector('button');
surface.id=modern?'nbharvest':'nbtoys';
document.title=modeNames[slot]+' · 늘봄 푸드 게임';
for(const [i,a] of [...surface.querySelectorAll('.dock a')].entries()){
 a.setAttribute('aria-label',modeNames[i]);
 if(i===slot)a.setAttribute('aria-current','page');
 a.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(i!==slot)location.replace(a.href)}
}
const art='assets/food-game/',pic=code=>art+'img/'+code+'.webp';
const data={garden:art+'garden.webp',d8:art+'bud.webp',scale:art+'scale.webp',plinth:art+'plinth.webp'};
let service,live,upcoming,busy=false;
const sessionKey='neulbom_arcade_v1_'+window.pointsManager.userId();
function remember(state){
 try{sessionStorage.setItem(sessionKey,JSON.stringify({run:state.run,sound:state.sound}))}catch{}
}
function recall(state){
 try{
  const record=JSON.parse(sessionStorage.getItem(sessionKey)||'{}');
  if(Number.isSafeInteger(record.run)&&record.run>=0)state.run=record.run;
  state.sound=record.sound===true
 }catch{}
}
function overlay(msg,quick=false,again=null){
 panel.inert=!!msg;veil.hidden=!msg;veil.classList.toggle('quick',quick);
 veil.querySelector('span').textContent=msg;
 retry.hidden=!again;retry.onclick=again;
 if(again)retry.focus({preventScroll:true})
}
function labelRound(){
 document.getElementById('rule').textContent=modeNames[slot]+' 정답 +'+live.reward+'P · 오답 차감 없음';
}
function takeNext(){
 live=upcoming;upcoming=null;labelRound()
}
async function submit(answer,commit){
 if(busy||upcoming)return;
 busy=true;overlay('정답을 확인하고 있어요',true);
 let response;
 try{
  const token=live.token;
  for(let tries=0;tries<3;tries++){
   response=await service.foodGame({mode,token,answer});
   if(!response.wait)break;
   await new Promise(r=>setTimeout(r,response.wait+30))
  }
  if(!response?.next||response.wait)throw Error('wait');
 }catch{
  busy=false;overlay('연결이 끊겼어요. 같은 답으로 다시 확인할 수 있어요.',false,()=>submit(answer,commit));return
 }
 if(response.stale){overlay('다른 화면에서 이미 푼 문제예요. 다음 문제를 불러올게요.',false,()=>location.reload());return}
 upcoming=response.next;
 for(const [,code] of upcoming.items){const a=new Image();a.src=pic(code)}
 busy=false;overlay('');
 try{commit(response.solution,response.delta)}catch{overlay('결과를 새로 불러와 주세요.',false,()=>location.reload())}
}
async function begin(){
 try{
  service??=installPointPersistence(window);
  live=(await service.foodGame({mode})).next;
  if(!live||!live.items?.length)throw Error('missing')
 }catch{overlay('문제를 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.',false,begin);return}
 labelRound();
 if(modern)startHarvest();else startClassic();
 overlay('')
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
void begin();

function startClassic(){
const root=document.getElementById('nbtoys'),$=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const startMode=slot,duel=[],drink=[],picture=pic;
 function install(){
  const {items,info}=live,{metric,unit,amount,basis}=info;
  if(slot===0)duel[0]=[items.map(row=>row[0]),metric,[0,0],unit,amount,null,items.map(row=>row[1]),basis];
  else drink[0]=[items[0][0],amount,null,null,null,items[0][1]]
 }
 const svg=(box,code)=>'<svg viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+code+'</svg>';
const grad=(id,colors,hor=false)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="'+(hor?1:0)+'" y2="'+(hor?0:1)+'">'+colors.map((c,i)=>'<stop offset="'+(i*100/(colors.length-1))+'%" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
const gold=['fffbba','ffd257','f9a01e','bc5e0c'],mint=['174d42','49bf82','acf3ba','35b888','07966f','136752','05483e'];
const star=svg('0 0 48 48','<defs>'+grad('nstar',['ffffb0','ffeb47','ffb606','fa8102'])+'</defs><path d="M20 6Q24 -2 28 6L33 15L43 17Q50 18 44 25L37 32L38 41Q39 48 31 45L24 41L15 45Q9 48 9 41L10 31L3 24Q-2 18 6 16L16 15Z" fill="url(#nstar)" stroke="#a54a09" stroke-width="2"/><path d="M8 20L18 18L23 8M12 33L12 39" stroke="#fff7a8" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M31 24L43 20L34 30L36 41L24 36L13 41L23 29Z" fill="#ef7900" opacity=".32"/>');
const flame=svg('0 0 42 48','<defs>'+grad('nheat',['fff197','ff8b13','fa4e15','be3210'])+'</defs><path d="M8 18Q9 23 13 24Q9 14 21 2Q22 11 30 16L32 12C51 44 20 52 9 40Q1 32 8 18Z" stroke="#902d0c" stroke-width="1.7" fill="url(#nheat)"/><path d="M21 21C18 29 9 33 17 41Q22 45 27 39Q31 32 21 21" fill="#ffea58"/><ellipse cx="20" cy="37" rx="3.3" ry="4.1" fill="#fffbd9"/>');
const cube=svg('0 0 54 47','<path d="M3 9Q3 6 8 5L35 2L51 8L51 37L40 45L6 43Q2 43 2 38Z" fill="#a5bfc9" stroke="#7696a4"/><path d="M2 9Q2 6 6 7L35 9Q40 9 40 13V41Q40 45 36 44L6 42Q2 42 2 38Z" fill="#fffef7"/><path d="M3 8L13 2L44 3L51 8L39 13L8 11Z" fill="#f2fcff"/><path d="M39 13L51 8L50 37L39 44Z" fill="#bcdae1"/><path d="M7 14L36 15M7 16L7 36" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M12 30h2m6-6h2m4 11h2m-1-15h2m-21 16h1m9 2h2m6-7h1m-16-7h2m19 3h2" opacity=".58" stroke="#dddbc1" stroke-width="2" stroke-linecap="round"/>');
$('.star').innerHTML=star;$('.flame').innerHTML=flame;
$('.backdrop').src=data.garden;$('.bud img').src=data.d8;
const plate=k=>{const col=k?['ffcc49','ffa216','f4770b','c94b06']:['86ffd4','19c6a0','00997f','006a5f'];
 return svg('0 0 172 74','<defs>'+grad('nbpad'+k,col)+grad('nbivory'+k,['b88442','fff2ba','fffdf1','f1cc84'])+'</defs><ellipse cx="86" cy="60" rx="39" ry="12" fill="#663411"/><path d="M4 22Q7 63 45 67Q85 77 127 67Q165 62 168 22Z" fill="url(#nbpad'+k+')" stroke="'+(k?'#ab4c0e':'#125b49')+'" stroke-width="2"/><path d="M12 32Q14 47 25 52" fill="none" stroke="white" opacity=".5" stroke-width="4" stroke-linecap="round"/><ellipse cx="86" cy="24" rx="84" ry="23" fill="#ca7421"/><ellipse cx="86" cy="20" rx="83" ry="19" fill="url(#nbivory'+k+')" stroke="#fffce0" stroke-width="3"/><ellipse cx="86" cy="20" rx="71" ry="14" stroke="#d59d5b" stroke-opacity=".65" fill="#ffedba"/><path d="M10 27Q81 50 161 26" stroke="#fff9d3" stroke-width="3" fill="none"/>')};
function scale(){
 let ticks='';for(let i=-6;i<=6;i++)ticks+='<path transform="rotate('+i*13+' 195 423)" d="M195 394v'+(i%3?4:8)+'" stroke="'+(i===0?'#df4e19':'#695037')+'" stroke-width="'+(i%3?1.7:2.7)+'" stroke-linecap="round"/>';
 return svg('0 0 390 678.6','<defs>'+grad('nbgold',gold)+grad('nblegs',['7b3506','e69429','ffef8e','e79417','974207'],true)+grad('nbmetal',mint,true)+grad('nbcream',['e4af5d','fff4b9','fff7d5','ffe7a7'])+'<radialGradient id="nbshade"><stop stop-color="#722800" stop-opacity=".6"/><stop offset="1" stop-color="#71330a" stop-opacity="0"/></radialGradient></defs>'+
 '<ellipse cx="202" cy="470" rx="129" ry="22" fill="url(#nbshade)"/><ellipse cx="196" cy="467" rx="82" ry="15" fill="#603713"/><path d="M113 462Q108 478 195 478Q283 478 277 462L275 456H115Z" fill="url(#nblegs)" stroke="#82440f" stroke-width="2"/><ellipse cx="195" cy="456" rx="80" ry="15" fill="url(#nbgold)" stroke="#ffe897" stroke-width="3"/>'+
 '<path d="M127 456Q195 474 263 456Q235 440 225 397Q195 380 165 397Q157 440 127 456" fill="url(#nbmetal)" stroke="#115741" stroke-width="2"/>'+
 '<g id="nbarm"><path d="M90 424H300" stroke="#733e0c" stroke-width="23" stroke-linecap="round"/><rect x="79" y="412" width="232" height="20" rx="9" fill="url(#nbgold)"/><rect x="84" y="413" width="222" height="4" rx="2" fill="#fffec5"/></g>'+
 [90,300].map((x,i)=>'<g id="nbleg'+i+'"><path d="M'+(x-10)+' 381h20v44h-20Z" stroke="#98521f" stroke-width="2" fill="url(#nblegs)"/><rect x="'+(x-27)+'" y="382" width="54" height="12" rx="6" fill="url(#nbgold)" stroke="#8e4609"/><circle cx="'+x+'" cy="423" r="12" fill="url(#nbgold)" stroke="#783910" stroke-width="2"/><circle cx="'+x+'" cy="423" r="5.5" fill="#00554a"/><circle cx="'+(x-1)+'" cy="421" r="2" fill="#b6ffe6"/></g>').join('')+
 '<circle cx="195" cy="425" r="46" fill="#154235"/><circle cx="195" cy="422" r="45" fill="url(#nbmetal)" stroke="#115444" stroke-width="2"/><circle cx="195" cy="422" r="39" fill="url(#nbgold)" stroke="#79490d" stroke-width="2"/><circle cx="195" cy="422" r="33" fill="url(#nbcream)" stroke="#a96216" stroke-width="2"/>'+ticks+'<path d="M165 414Q174 389 205 392" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><path id="nbneedle" d="M194 399Q195 396 196 399L199 424L197 432H193L191 424Z" fill="#ef5313" stroke="#b33a0c"/><circle cx="195" cy="423" r="6" fill="url(#nbgold)" stroke="#7c3e0c" stroke-width="2"/><path d="M195 447Q185 446 184 438Q194 438 195 447M195 447Q197 434 207 435Q206 446 195 447" fill="#198252"/>');
}
const settings={motion:true,size:100,celebrate:true};
const quiet=()=>!settings.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
let audio,frame=0,age=0,lock=false,serial=0;
const init=()=>({m:startMode,score:0,run:0,sound:false,round:[0,0],answer:[null,null],qty:3});
let state=init();
function storeGame(){remember(state)}
recall(state);
function prep(){
 if(!state.sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function tone(freq,delay=0,length=.15,slide=1,kind='sine'){
 if(!state.sound||!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
 osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*slide,t+length);
 gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.065,t+.013);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+length+.02)
}
function status(){
 $('.score').textContent='+'+live.reward+'P';$('.run').textContent=state.run;
 const on=state.sound,el=$('.round');el.setAttribute('aria-pressed',on);el.setAttribute('aria-label',on?'효과음 끄기':'효과음 켜기');el.innerHTML=svg('0 0 24 24','<path d="M2 8H6L13 3V21L6 16H2Z" fill="#70461f" stroke="#70461f" stroke-width="1.5" stroke-linejoin="round"/><path d="'+(on?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 9L22 15M22 9L16 15')+'" stroke="#70461f" fill="none" stroke-width="2.3" stroke-linecap="round"/>');
}
$('.round').onclick=()=>{state.sound=!state.sound;prep();tone(660);status();storeGame()};
function pop(el){
 if(quiet())return;
 el.animate([{scale:'.8'},{scale:'1.13',offset:.55},{scale:'1'}],{duration:320,easing:'ease-out'})
}
function burst(){
 if(quiet()||!settings.celebrate)return;
 const target=$('.confetti'),w=target.clientWidth;
 for(let i=0;i<30;i++){
 const bit=document.createElement('i'),dir=i%2?1:-1,vx=dir*(.04+Math.random()*.64),vy=-.54-Math.random()*.58,spin=Math.random()*780;
 bit.className='piece';
 bit.style.cssText='background:'+['#ff9839','#ffdd42','#76e993','#ff627d','#ffffff'][i%5]+';width:1.5cqw;height:2.7cqw;border-radius:.55cqw';
 target.append(bit);let a=bit.animate(Array.from({length:25},(_,j)=>{let t=j/24;return {transform:'translate('+w*(.5+t*vx)+'px,'+w*(.86+vy*t+1.35*t*t)+'px) rotate('+spin*t+'deg)',opacity:t<.72?1:(1-t)/.28}}),{duration:1050+Math.random()*360});a.onfinish=()=>bit.remove()
 }
 const coin=document.createElement('i');coin.className='piece';coin.style.cssText='width:11cqw;height:11cqw';coin.innerHTML=star;target.append(coin);
 let a=coin.animate([{transform:'translate(45cqw,88cqw) scale(.2)'},{transform:'translate(45cqw,66cqw) scale(1.5)',offset:.3},{transform:'translate(4cqw,4cqw) scale(.8)'}],{easing:'ease-in-out',duration:770});a.onfinish=()=>{coin.remove();pop($('.stat'))}
}
function balance(){
 const ageId=serial,t0=performance.now(),arm=$('#nbarm'),needle=$('#nbneedle'),legs=[$('#nbleg0'),$('#nbleg1')],pads=$$('.cargo');
 const v=duel[num()][2],sg=v[1]>v[0]?1:-1,degree=sg*(8+9*Math.abs(v[1]-v[0])/Math.max(...v));
 let last=t0,angle=0,speed=0;
 function loop(t){
 if(ageId!==serial)return;
 let dt=Math.min(.032,(t-last)/1000);last=t;
 let done=state.answer[0]!==null;
 let target=done?degree:1.2*Math.sin((t-t0)*.002);
 if(quiet()||document.hidden){angle=done?degree:0;speed=0}
 else{
 for(let i=0;i<4;i++){speed+=((target-angle)*108-speed*12)*dt/4;angle+=speed*dt/4}
 }
 const rad=angle*Math.PI/180,x=105*(Math.cos(rad)-1),y=105*Math.sin(rad);
 arm.setAttribute('transform','rotate('+angle+' 195 423)');
 needle.setAttribute('transform','rotate('+(angle*3.5)+' 195 423)');
 for(let i=0;i<2;i++){const s=i?1:-1;legs[i].setAttribute('transform','translate('+s*x+' '+s*y+')');pads[i].style.transform='translate('+(s*x/3.9)+'cqw,'+(s*y/3.9)+'cqw)'}
 if(!quiet()&&(!done||Math.abs(target-angle)>.015||Math.abs(speed)>.06)){frame=requestAnimationFrame(loop)}else frame=0;
 }
 loop(t0)
}
function num(){return state.round[state.m]%(state.m?drink:duel).length}
function massage(msg,extra,label){
 const b=$('.bubblehost'),btn=$('.action'),sp=$('.speech');
 sp.removeAttribute('aria-label');b.classList.toggle('end',!!label&&!!msg);sp.hidden=!msg;sp.innerHTML=msg+(extra?'<small>'+extra+'</small>':'');
 btn.hidden=!label;btn.classList.toggle('ready',!msg);btn.textContent=label||'';btn.disabled=false;
}
function shine(){
 const pts=[[7,54,4],[37,53,3.2],[86,47,4.6],[94,75,2.7],[47,64,2.5],[2.7,70,2]];
 return pts.map(([x,y,r],j)=>'<span aria-hidden="true" class="glint" style="top:'+y+'cqw;left:'+x+'cqw;width:'+r+'cqw;height:'+r+'cqw;animation-delay:-'+j*.45+'s">'+svg('0 0 24 24','<path d="M12 0Q14 11 24 12Q14 14 12 24Q10 14 0 12Q10 10 12 0" fill="#fffad9"/>')+'</span>').join('')
}
function heads(question,sub,small=''){
 $('.ask h2').innerHTML=question;$('.basis').textContent=sub;$('.smallprint').textContent=small;
}
function showDuel(){
 const j=num(),[titles,metric,v,unit,g]=duel[j],topic=metric+(['열량','나트륨','단백질','지방','포화지방','탄수화물','칼륨','철','칼슘'].includes(metric)?'이':'가');
 heads('<em>'+metric+'</em>'+topic.slice(-1)+(metric==='열량'?' 더 높은 쪽은?':' 더 많은 쪽은?'),'각각 '+g+duel[j][7]+' 기준');
 $('.arena').innerHTML='<div class="mechanism">'+scale()+'</div>'+shine()+titles.map((name,i)=>'<button class="cursor-interaction foodPad p'+i+'" aria-label="'+name+' 선택" data-pick="'+i+'"><span class="cargo"><span class="halo"></span><span class="plate">'+plate(i)+'</span><span class="glow"></span><img class="fruit newfood" alt="" src="'+picture(duel[j][6][i])+'"><span class="padname">'+name+'</span><span class="resultPill" hidden></span></span></button>').join('');
 for(const el of $$('.padname')) {
 const len=el.innerText.length;
 if(len>8)el.classList.add('longName');
 if(len>15)el.classList.add('longest')
}
if(state.answer[0]===null)massage('저울 위 음식을 눌러 봐!',topic+(metric==='열량'?' 더 높은':' 더 많은')+' 쪽이 내려가!');
 else result(false);
 balance()
}
function renderCubes(n,animate=false){
 const holder=$('.tower'),start=holder.childElementCount;
 while(holder.childElementCount>n)holder.lastElementChild.remove();
 for(let i=start;i<n;i++){
  const el=document.createElement('span');el.className='unit';
  const x=[1,0,2][i%3],line=Math.floor(i/3);
  el.style.left=(2.8+13*x+.4*(line%2))+'cqw';el.style.bottom=(8.94*line)+'cqw';el.style.zIndex=String(5+line);
  el.innerHTML=cube;holder.append(el);
  if(animate&&!quiet())el.animate([{transform:'translateY(-28cqw) rotate(15deg)',opacity:.1},{transform:'translateY(0) scale(1.07,.94)',opacity:1,offset:.65},{transform:'translateY(-2cqw)',offset:.8},{transform:'translateY(0)'}],{duration:360,easing:'ease-in',delay:Math.min(300,(i-start)*42),fill:'backwards'})
 }
 $('.count').textContent=n+'개';$('.minus').disabled=n===0||state.answer[1]!==null;$('.plus').disabled=n===15||state.answer[1]!==null;
}
function showDrink(){
 const j=num(),[title,ml]=drink[j];heads('당류는 <em>각설탕 몇 개?</em>',title+' · '+ml+'mL','각설탕 1개 ≈ 당류 4g · 가까운 개수로 쌓아 봐!');
 $('.arena').innerHTML=shine()+'<div class="coaster"></div><img alt="'+title+'" class="cup newfood" src="'+picture(drink[j][5])+'"><div class="crate"></div><button class="cursor-interaction tower" aria-label="각설탕 하나 더 쌓기" data-step="1"></button><div class="units"><button class="cursor-interaction step minus" data-step="-1" aria-label="한 개 빼기">−</button><output class="count"></output><button class="cursor-interaction step plus" data-step="1" aria-label="한 개 더하기">+</button></div>';
 renderCubes(state.qty,true);
 if(state.answer[1]===null)massage('','','정답 확인하기');else result(false);
}
function show(){
 serial++;cancelAnimationFrame(frame);frame=0;lock=false;
 $('.confetti').replaceChildren();$('.stage').classList.toggle('drink',!!state.m);
 $('.toy').classList.toggle('still',!settings.motion);status();
 $$('[data-game]').forEach(x=>x.setAttribute('aria-pressed',String(+x.dataset.game===state.m)));
 if(state.m)showDrink();else showDuel();settingsChanged();$('.basis').classList.toggle('tight',state.m&&$('.basis').textContent.length>24);
}
function settingsChanged(){
 $('.toy').classList.toggle('still',!settings.motion);
 for(const el of $$('.fruit,.cup'))el.style.scale=settings.size===100?'':String(settings.size/100)
}
function result(fresh){
 const m=state.m,j=num(),ans=state.answer[m],q=m?drink[j]:duel[j],correct=m?q[2]:+(q[2][1]>q[2][0]),right=correct===ans;
 if(fresh){
  state.score+=Number(right);state.run=right?state.run+1:0;status();
  if(right){burst();[523,659,784,1047].forEach((v,i)=>tone(v,.06+.075*i,.22))}else{tone(370,0,.22,.8);tone(290,.11,.23,.78)}
  if(!quiet())$('.bud img').animate(right?[{transform:'translateY(0)'},{transform:'translateY(-4cqw) rotate(12deg)'},{transform:'translateY(0)'}]:[{transform:'rotate(0)'},{transform:'rotate(-11deg)'},{transform:'rotate(0)'}],{duration:490});
 }
 if(!m){
  $$('.foodPad').forEach((el,i)=>{
   el.disabled=true;el.classList.toggle('won',i===correct);const value=el.querySelector('.resultPill');value.hidden=false;
   value.textContent=q[2][i]+q[3];el.setAttribute('aria-label',q[0][i]+' '+value.textContent);
   if(fresh)pop(value)
  });
  const dif=+Math.abs(q[2][1]-q[2][0]).toFixed(1);
  massage(right?'정답! +'+live.reward+'P':(correct?'오른쪽':'왼쪽')+'이 정답!',q[1]+' '+dif+q[3]+' 차이','다음 ›');
$('.speech').setAttribute('aria-label',q[0][correct]+' · '+q[2][correct]+q[3]);
  if(!frame&&fresh)balance()
 }else{
  $('.tower').disabled=true;renderCubes(correct,fresh);
  $('.units').innerHTML='<div class="count" style="font-size:4.3cqw;padding:0 5cqw">총당류 '+q[3]+'g · '+(q[3]%4?'약 ':'')+correct+'개 분량</div>';
  massage(right?'정답! +'+live.reward+'P':'내 선택 '+ans+'개','당류를 4g씩 나눈 값이야','다음 ›')
 }
 if(fresh){storeGame();const id=serial;lock=true;setTimeout(()=>{if(id===serial)lock=false},300)}
}
function step(v){
 if(state.m!==1||state.answer[1]!==null||lock)return;
 const next=Math.max(0,Math.min(15,state.qty+v));if(state.qty===next)return;state.qty=next;
 prep();tone(355+next*27,0,.11,v===1?1.3:.77);
 renderCubes(next,true);pop($('.count'));storeGame()
}
$('.arena').addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn||btn.disabled||lock||state.answer[state.m]!==null)return;
 if(btn.hasAttribute('data-step')){step(+btn.dataset.step);return}
 if(!state.m&&btn.hasAttribute('data-pick')){prep();tone(175,0,.12,1.35);const a=+btn.dataset.pick;submit(a,solution=>{
   duel[0][2]=solution.values;cancelAnimationFrame(frame);frame=0;state.answer[0]=a;result(true)
  })}
});
$('.action').onclick=()=>{
 if(lock)return;prep();
 if(state.answer[state.m]===null&&state.m){const a=state.qty;submit(a,solution=>{drink[0][2]=solution.answer;drink[0][3]=solution.total;state.answer[1]=a;result(true)})}
 else if(state.answer[state.m]!==null){state.answer[state.m]=null;takeNext();install();if(state.m)state.qty=3;tone(445,0,.14,1.4);show();storeGame()}
};

install();show();
}
function startHarvest(){
const root=document.getElementById('nbharvest'),$=s=>root.querySelector(s),$$=s=>[...root.querySelectorAll(s)];
const foods={},bank=[[],[],[]],inline=false;const stage=$('.stage'),arena=$('.arena'),action=$('.action');
const options={motion:true,celebrate:true},settings=options;
const quiet=()=>!options.motion||matchMedia('(prefers-reduced-motion:reduce)').matches;
const empty=()=>[-1,-1,-1,-1],num=v=>Math.round(v*10)/10,clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
let state={m:0,score:0,run:0,sound:false,round:[0,0,0],done:[false,false,false],places:empty(),v:[0,0,0]},audio=null,hold=null,drag=null,cooldown=0,latent=false;
const img=i=>foods[i][1],label=i=>foods[i][0];
const current=()=>bank[state.m][state.round[state.m]%bank[state.m].length],finished=()=>state.done[state.m];
const key=()=>state.m+':'+state.round[state.m];
const stepStart=q=>q.wt?Math.min(5,q.max):q.step*Math.round(q.max/q.step*.28);
function install(){
  live.items.forEach(([name,code],i)=>foods[i]=[name,pic(code)]);
  bank[state.m][0]={...live.info,id:0,ids:[0,1,2,3],correct:[]};
  reset(state.m);
 }
 state.m=slot-2;
 function storeGame(){remember(state)}
 recall(state);
 function reset(k){
 const q=bank[k][state.round[k]%bank[k].length];
 state.done[k]=false;
 if(!k)state.places=empty();else state.v[k]=stepStart(q)
}
const svg=(box,code)=>'<svg viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+code+'</svg>';
const grad=(id,colors,hor=false)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="'+(hor?1:0)+'" y2="'+(hor?0:1)+'">'+colors.map((c,i)=>'<stop offset="'+(i*100/(colors.length-1))+'%" stop-color="#'+c+'"/>').join('')+'</linearGradient>';
const gold=['fffbba','ffd257','f9a01e','bc5e0c'],mint=['174d42','49bf82','acf3ba','35b888','07966f','136752','05483e'];
const star=svg('0 0 48 48','<defs>'+grad('nhstar',['ffffb0','ffeb47','ffb606','fa8102'])+'</defs><path d="M20 6Q24 -2 28 6L33 15L43 17Q50 18 44 25L37 32L38 41Q39 48 31 45L24 41L15 45Q9 48 9 41L10 31L3 24Q-2 18 6 16L16 15Z" fill="url(#nhstar)" stroke="#a54a09" stroke-width="2"/><path d="M8 20L18 18L23 8M12 33L12 39" stroke="#fff7a8" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M31 24L43 20L34 30L36 41L24 36L13 41L23 29Z" fill="#ef7900" opacity=".32"/>');
const flame=svg('0 0 42 48','<defs>'+grad('nhheat',['fff197','ff8b13','fa4e15','be3210'])+'</defs><path d="M8 18Q9 23 13 24Q9 14 21 2Q22 11 30 16L32 12C51 44 20 52 9 40Q1 32 8 18Z" stroke="#902d0c" stroke-width="1.7" fill="url(#nhheat)"/><path d="M21 21C18 29 9 33 17 41Q22 45 27 39Q31 32 21 21" fill="#ffea58"/><ellipse cx="20" cy="37" rx="3.3" ry="4.1" fill="#fffbd9"/>');

function prep(){
 if(!state.sound)return;
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function tone(freq,delay=0,length=.15,slide=1,kind='sine'){
 if(!state.sound||!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
 osc.type=kind;osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(freq*slide,t+length);
 gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.065,t+.013);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+length+.02)
}
function status(){
 $('.score').textContent='+'+live.reward+'P';$('.run').textContent=state.run;
 const on=state.sound,el=$('.round');el.setAttribute('aria-pressed',on);el.setAttribute('aria-label',on?'효과음 끄기':'효과음 켜기');el.innerHTML=svg('0 0 24 24','<path d="M2 8H6L13 3V21L6 16H2Z" fill="#70461f" stroke="#70461f" stroke-width="1.5" stroke-linejoin="round"/><path d="'+(on?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 9L22 15M22 9L16 15')+'" stroke="#70461f" fill="none" stroke-width="2.3" stroke-linecap="round"/>');
}
$('.round').onclick=()=>{state.sound=!state.sound;prep();tone(660);status();storeGame()};
function pop(el){
 if(quiet())return;
 el.animate([{scale:'.8'},{scale:'1.13',offset:.55},{scale:'1'}],{duration:320,easing:'ease-out'})
}
function burst(){
 if(quiet()||!settings.celebrate)return;
 const target=$('.confetti'),w=target.clientWidth;
 for(let i=0;i<30;i++){
 const bit=document.createElement('i'),dir=i%2?1:-1,vx=dir*(.04+Math.random()*.64),vy=-.54-Math.random()*.58,spin=Math.random()*780;
 bit.className='piece';
 bit.style.cssText='background:'+['#ff9839','#ffdd42','#76e993','#ff627d','#ffffff'][i%5]+';width:1.5cqw;height:2.7cqw;border-radius:.55cqw';
 target.append(bit);let a=bit.animate(Array.from({length:25},(_,j)=>{let t=j/24;return {transform:'translate('+w*(.5+t*vx)+'px,'+w*(.86+vy*t+1.35*t*t)+'px) rotate('+spin*t+'deg)',opacity:t<.72?1:(1-t)/.28}}),{duration:1050+Math.random()*360});a.onfinish=()=>bit.remove()
 }
 const coin=document.createElement('i');coin.className='piece';coin.style.cssText='width:11cqw;height:11cqw';coin.innerHTML=star;target.append(coin);
 let a=coin.animate([{transform:'translate(45cqw,88cqw) scale(.2)'},{transform:'translate(45cqw,66cqw) scale(1.5)',offset:.3},{transform:'translate(4cqw,4cqw) scale(.8)'}],{easing:'ease-in-out',duration:770});a.onfinish=()=>{coin.remove();pop($('.stat'))}
}

function massage(msg,extra,label){
 const b=$('.bubblehost'),btn=$('.action'),sp=$('.speech');
 b.classList.toggle('end',!!label&&!!msg);sp.hidden=!msg;sp.innerHTML=msg+(extra?'<small>'+extra+'</small>':'');
 btn.hidden=!label;btn.classList.toggle('ready',!msg);btn.textContent=label||'';btn.disabled=false;
}
function shine(){
 const pts=[[7,54,4],[37,53,3.2],[86,47,4.6],[94,75,2.7],[47,64,2.5],[2.7,70,2]];
 return pts.map(([x,y,r],j)=>'<span aria-hidden="true" class="glint" style="top:'+y+'cqw;left:'+x+'cqw;width:'+r+'cqw;height:'+r+'cqw;animation-delay:-'+j*.45+'s">'+svg('0 0 24 24','<path d="M12 0Q14 11 24 12Q14 14 12 24Q10 14 0 12Q10 10 12 0" fill="#fffad9"/>')+'</span>').join('')
}
function heads(question,sub,small=''){
 $('.ask h2').innerHTML=question;$('.basis').textContent=sub;$('.smallprint').textContent=small;
}

$('.backdrop').src=data.garden;$('.bud img').src=data.d8;
$('.star').innerHTML=star;$('.flame').innerHTML=flame;
function movePic(from,to,url,arc=12){
 if(quiet()||!from||!to)return;
 const r=stage.getBoundingClientRect(),a=from.getBoundingClientRect(),b=to.getBoundingClientRect(),ghost=document.createElement('img');
 const cx=u=>u.left+u.width/2-r.left,cy=u=>u.top+u.height/2-r.top;
 ghost.className='fly';ghost.src=url;ghost.alt='';stage.append(ghost)
 const end=Math.max(1,b.width),start=Math.max(1,a.width),keyframes=[];
 for(let i=0;i<=16;i++){
  const t=i/16,lerp=(a,b)=>a+(b-a)*t,px=lerp(cx(a),cx(b)),py=lerp(cy(a),cy(b))-4*t*(1-t)*r.width*arc/100;
  keyframes.push({transform:'translate('+px+'px,'+py+'px) translate(-50%,-50%) rotate('+Math.sin(Math.PI*t)*13+'deg) scale('+(lerp(start,end)/r.width*5+.15*Math.sin(Math.PI*t))+')'})
 }
 const animation=ghost.animate(keyframes,{duration:305,easing:'ease-in-out',fill:'both'});
 const landing=to.animate([{opacity:0,transform:'scale(.76)'},{opacity:0,offset:.60},{opacity:1,transform:'scale(1.13,.91)',offset:.77},{opacity:1,transform:'scale(1)'}],{duration:470,easing:'linear'});
 animation.onfinish=()=>ghost.remove()
}
function paintOrder(){
 const q=current(),done=finished(),row=done?q.correct:state.places,n=state.places.filter(i=>i>=0).length;
 $$('.pick').forEach((el,i)=>{
  const at=state.places.indexOf(i),on=at!==-1,hit=q.correct[at]===i;
  el.disabled=done;el.classList.toggle('placed',on);el.classList.toggle('missed',done&&!hit);el.setAttribute('aria-pressed',String(on));
  el.querySelector('b').textContent=on?(done?(hit?'✓ ':(at+1)+'→')+(q.correct.indexOf(i)+1)+'위':(at+1)+'위'):'';
  el.setAttribute('aria-label',label(q.ids[i])+(on?' '+(at+1)+'위'+(done?' 선택, 정답 '+(q.correct.indexOf(i)+1)+'위':' 취소'):' 순위에 올리기'))
 });
 $$('.post').forEach((el,j)=>{
  const i=row[j],on=i!==-1,food=el.querySelector('.ranked'),numEl=el.querySelector('strong');
  el.classList.toggle('set',on);el.classList.toggle('waiting',!done&&state.places.indexOf(-1)===j);
  el.disabled=done;food.hidden=!on;
  if(on)food.src=img(q.ids[i]);else food.removeAttribute('src');
  numEl.textContent=(j+1)+'위';
  el.querySelector('.grams').textContent=done?q.values[i]+q.unit:'';
  el.setAttribute('aria-label',(j+1)+'위 '+(on?label(q.ids[i])+(done?' '+q.values[i]+q.unit:' 빼기'):'빈자리'));
 });
 if(!done){
  if(n===4)massage('순위를 정했어!','위치를 바꾸려면 끌어 봐','정답 확인')
  else if(n)massage((state.places.indexOf(-1)+1)+'위에 올릴 음식을 골라 봐','다시 누르면 내려와')
  else massage('1위부터 차례대로 눌러 봐!','원하는 자리에 끌어다 놔도 돼')
 }
}
function order(){
 const q=current(),names=q.ids.map(label);
 const metric=q.metric,tail=['식이섬유','당류','비타민 C'].includes(metric)?'가':'이';
 heads('<em>'+metric+'</em>'+tail+(metric==='열량'?' 높은 순서는?':' 많은 순서는?'),'각각 '+q.g+' 기준');
 $('.ask h2').classList.toggle('slim',metric.length>=4);
 arena.innerHTML=shine()+'<div class="choices '+(names.some(x=>x.length>8)?'extended':'')+'">'+q.ids.map((id,i)=>'<button type="button" data-pick="'+i+'" class="pick cursor-interaction"><span class="globe"><img alt="" src="'+img(id)+'"><b></b></span><span class="name">'+label(id)+'</span></button>').join('')+'</div><div class="podiums">'+q.ids.map((_,i)=>'<button type="button" data-post="'+i+'" class="post post'+i+' cursor-interaction"><span class="socket">?</span><img class="base" alt="" src="'+data.plinth+'"><img class="ranked" alt="" hidden><strong></strong><span class="grams"></span></button>').join('')+'</div>';
 paintOrder();
}
function place(i,pos){
 if(finished()||state.m!==0||i<0)return;
 const at=state.places.indexOf(i),picks=$$('.pick img'),rank=$$('.ranked'),before=at<0?picks[i]:rank[at];
 const bounds=before.getBoundingClientRect();
 if(pos==null){
  if(at>=0){state.places[at]=-1;paintOrder();pop(picks[i]);prep();tone(360,0,.15,.55);storeGame();return}
  pos=state.places.indexOf(-1)
 }
 if(pos<0||pos===at)return;
 const old=state.places[pos];
 if(at>=0)state.places[at]=old;
 state.places[pos]=i;paintOrder();
 movePic({getBoundingClientRect:()=>bounds},rank[pos],img(current().ids[i]),at<0?5:9);
 if(at>=0&&old>=0)pop(rank[at]);
 prep();tone(440*1.125**state.places.filter(i=>i>=0).length,0,.14,1.23);storeGame()
}
function controls(){
 return '<div class="units"><button type="button" data-step="-1" aria-label="줄이기" class="cursor-interaction step minus">−</button><output class="count"></output><button type="button" data-step="1" aria-label="늘리기" class="cursor-interaction step plus">+</button></div>'
}
function singleHeader(text,basis,hint){
 heads(text,basis,hint);$('.basis').classList.toggle('tight',basis.length>21);
}
function estimate(){
 const q=current();
 singleHeader('<em>'+q.metric+'</em> 얼마나 들었을까?',label(q.id)+' · '+q.g,'눈금을 움직여 봐  ·  ±'+q.tol+q.unit+'까지 성공');
 $('.ask h2').classList.toggle('slim',q.metric.length>2);
 let bubbles='';
 for(let i=0;i<12;i++)bubbles+='<i style="left:'+(5+(i*17)%79)+'%;width:'+(1.1+i%3*.95)+'cqw;animation-delay:-'+(i*.57)+'s;animation-duration:'+(1.55+i%6*.34)+'s"></i>';
 let ticks='';
 for(let j=0;j<=20;j++)ticks+='<i style="bottom:'+j*5+'%" class="'+(j%5===0?'long':'')+'"></i>';
 arena.innerHTML=shine()+'<div class="flavor"><img alt="" class="platform" src="'+data.plinth+'"><img alt="'+label(q.id)+'" class="sample" src="'+img(q.id)+'"></div>'+
 '<div class="measure"><div class="jar"><div class="juice">'+bubbles+'</div><div class="hashes">'+ticks+'</div><div class="cap"></div><div class="cap foot"></div></div><span class="ceiling">'+q.max+q.unit+'</span><span class="floor">0</span><span class="guessMark"></span><span class="handle"></span><input aria-label="'+q.metric+' 예상량" type="range" class="cursor-interaction range" min="0" max="'+q.max+'" step="'+q.step+'"></div>'+controls();
 const range=$('.range');range.oninput=()=>adjust(range.valueAsNumber,true);range.onchange=storeGame;
 updateAmount();
}
function calorie(){
 const q=current();
 singleHeader('<em>100kcal</em>를 담아 봐!',label(q.id)+' · 한 번에 '+q.wt+'g','저울을 눌러 봐 · 90~110kcal면 성공');
 arena.innerHTML=shine()+'<button type="button" class="device cursor-interaction" aria-label="'+label(q.id)+' '+q.wt+'그램 담기" data-step="1"><span class="shadow"></span><img class="machine" alt="" src="'+data.scale+'"><span class="amount"><img class="portion" alt="" src="'+img(q.id)+'"></span><span class="lcd"></span></button>'+controls();
 updateAmount()
}
function updateAmount(){
 const q=current(),m=state.m,v=state.v[m],done=finished(),out=$('.count');
 $('.minus').disabled=done||v<=q.min;$('.plus').disabled=done||v>=q.max;
 $('.minus').setAttribute('aria-label',(m===1?q.step+q.unit:q.wt+'g')+' 빼기');
 $('.plus').setAttribute('aria-label',(m===1?q.step+q.unit:q.wt+'g')+' 더하기');
 if(m===1){
  const h=100*(done?q.answer:v)/q.max,r=$('.range');
  $('.measure').style.setProperty('--level',h+'%');
  $('.measure').style.setProperty('--guess',(100*v/q.max)+'%');
  r.value=v;r.disabled=done;r.setAttribute('aria-valuetext',v+q.unit);
  out.textContent=done?'정답 '+q.answer+q.unit:v+q.unit
 }else{
  const wt=num(v*q.wt);
  $('.device').disabled=done||v>=q.max;
  $('.amount').style.setProperty('--mass',(.52+.52*Math.cbrt(v/q.max)).toFixed(3));
  $('.lcd').innerHTML=done?num(wt*q.rate)+'<small> kcal</small>':wt+'<small> g</small>';
  if(done)$('.smallprint').textContent='90~110kcal면 성공';
  out.textContent=done?'약 100kcal = '+num(q.answer*q.wt)+'g':v+q.unit;
 }
 if(!done)massage('','',m===1?'정답 확인하기':'칼로리 확인하기')
}
function adjust(raw,sliding=false){
 if(!state.m||finished())return;
 const q=current(),v=clamp(Math.round(raw/q.step)*q.step,q.min,q.max);
 if(v===state.v[state.m])return;
 const up=v>state.v[state.m];state.v[state.m]=v;updateAmount();prep();
 tone(300+320*v/q.max,0,.07,up?1.12:.86);
 if(state.m===2&&!quiet()){
  const p=$('.portion');p.getAnimations().forEach(a=>a.cancel());
  p.animate([{transform:'translateY(0)'},{transform:up?'translateY(-3cqw) rotate(5deg)':'scale(.9,1.05)',offset:.36},{transform:'scale(1.09,.89)',offset:.75},{transform:'none'}],{duration:235,easing:'ease-out'})
 }else if(!sliding)pop($('.count'));
 if(!sliding)storeGame()
}


function feedback(fresh){
 const q=current(),m=state.m,v=state.v[m],n=m?0:q.correct.filter((j,i)=>state.places[i]===j).length;
 const win=m?v>=q.ok[0]&&v<=q.ok[1]:n===4;
 if(fresh){
  if(finished()||(!m&&state.places.includes(-1)))return;
  state.done[m]=true;state.run=win?state.run+1:0;
  if(win)state.score++;
  cooldown=performance.now()+400;
  stage.classList.add('revealed');
  if(!m)paintOrder();else updateAmount();
  status();storeGame();prep();
  if(win){burst();[523,659,784,1046].forEach((f,j)=>tone(f,.085*j,.22,1.02));pop($('.bud img'))}
  else{tone(392,0,.18,.95);tone(330,.14,.24,.87)}
  if(!m)$$('.ranked').forEach(pop);else pop($('.count'))
 }
 let hint=m===1?'내 예상 '+v+q.unit:m===2?'담은 양 '+num(v*q.wt)+'g':win?'순위를 다 맞혔어':'아래가 정답 순서야';
 let title=win?'정답! +'+live.reward+'P':!m?n+'개 맞혔어':v<q.ok[0]?'조금 더 담아 봐':'조금 덜 담아 봐';
 if(!win&&m===1)title=v<q.ok[0]?'예상보다 많아':'예상보다 적어';
 massage(title,hint,'다음 ›')
}
function cancelHold(){
 if(!hold)return;
 clearTimeout(hold.timer);hold=null
}
function stopDrag(){
 if(drag){drag.ghost?.remove();drag.el.classList.remove('lifting');drag=null}
 $$('.target').forEach(el=>el.classList.remove('target'))
}
function show(){
 cancelHold();stopDrag();cooldown=0;latent=false;
 $$('.fly').forEach(el=>el.remove());$('.confetti').replaceChildren();
 $('.ask h2').classList.remove('slim');$('.basis').classList.remove('tight');
 stage.dataset.mode=state.m;stage.classList.toggle('revealed',finished());
 $$('[data-game]').forEach((el,i)=>el.setAttribute('aria-pressed',i===state.m));
 status();[order,estimate,calorie][state.m]();
 if(finished())feedback(false)
}
action.onclick=()=>{
 if(performance.now()<cooldown)return;
 cancelHold();stopDrag();
 if(!finished()){if(!state.m&&state.places.includes(-1))return;submit(state.m?state.v[state.m]:state.places.slice(),solution=>{Object.assign(current(),solution);feedback(true)});return}
 takeNext();install();show();storeGame();prep();tone(460,0,.095,1.17)
}
function tapStep(dir){if(!finished()&&state.m)adjust(state.v[state.m]+current().step*dir)}
function pickID(el){return el.hasAttribute('data-pick')?Number(el.dataset.pick):state.places[Number(el.dataset.post)]}
arena.addEventListener('click',e=>{
 if(e.detail&&latent){latent=false;return}
 const el=e.target.closest('button');if(!el||el.disabled||finished())return;
 if(state.m===0)place(pickID(el));else if(el.hasAttribute('data-step'))tapStep(Number(el.dataset.step))
});
arena.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||finished())return;
 const el=e.target.closest('button');latent=false;
 if(!el||el.disabled)return;
 const id=e.pointerId;
 if(!state.m){
  const i=pickID(el);if(i<0)return;
  stopDrag();drag={i,id,el,r:stage.getBoundingClientRect(),x:e.clientX,y:e.clientY,pos:-1};
  el.setPointerCapture(id)
 }else if(el.hasAttribute('data-step')){
  cancelHold();el.setPointerCapture(id);
  const dir=Number(el.dataset.step),tag=key();
  const repeat=()=>{
   if(!hold||tag!==key()||finished()||el.disabled){cancelHold();return}
   latent=true;tapStep(dir);if(hold)hold.timer=setTimeout(repeat,106)
  };
  hold={id,timer:setTimeout(repeat,340)}
 }
});
function destination(x,y){
 return $$('.post').findIndex(el=>{const b=el.getBoundingClientRect();return x>=b.left&&x<b.right&&y>=b.top-b.width*.18&&y<=b.bottom+b.width*.07})
}
arena.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,x=e.clientX,y=e.clientY;
 if(!d.ghost){
  if(Math.hypot(x-d.x,y-d.y)<6)return;
  latent=true;d.el.classList.add('lifting');d.ghost=document.createElement('img');
  d.ghost.src=img(current().ids[d.i]);d.ghost.alt='';d.ghost.className='fly';stage.append(d.ghost)
 }
 d.ghost.style.transform='translate('+(x-d.r.left)+'px,'+(y-d.r.top)+'px) translate(-50%,-60%) scale(1.18) rotate(6deg)';
 const pos=destination(x,y);
 if(pos!==d.pos){d.pos=pos;$$('.post').forEach((el,i)=>el.classList.toggle('target',pos===i))}
});
function end(e){
 if(hold?.id===e.pointerId)cancelHold();
 if(!drag||e.pointerId!==drag.id)return;
 const {ghost,i}=drag;
 stopDrag();
 if(ghost&&e.type==='pointerup'){
  const pos=destination(e.clientX,e.clientY);if(pos>=0)place(i,pos)
 }
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])arena.addEventListener(event,end);
window.addEventListener('blur',()=>{cancelHold();stopDrag()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelHold();stopDrag()}});

install();show();
}
