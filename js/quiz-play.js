// UI only. The shared controller owns the question order and point ledger.
(() => {
  'use strict';
  const root=document.getElementById('nb-quiz-play');
  const el=s=>root.querySelector(s);
  const game=el('.nb-game'),main=el('.nb-main'),hero=el('.nb-hero'),choices=el('.nb-choices');
  const wallet=el('.nb-wallet'),money=el('#points'),next=el('#next-question'),review=el('#explanation-popup');
  const live=el('#nb-live'),fx=el('.nb-effects'),callout=el('#nb-callout');
  const prefs=el('#nb-prefs'),config=el('#nb-config'),vol=el('#nb-sound'),buzz=el('#nb-vibe'),calm=el('#nb-calm');

  const day = () => Math.floor((Date.now() + 32400000) / 86400000);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const vibOK = typeof navigator.vibrate === 'function';
  const settingsKey = 'neulbom_quiz_effects_v1';
  let audio = null, notifyTimer = 0, moneyTimer = 0, pointFrame = 0, flightId = 0;
  let shown = null;
  const read = key => {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  };
  const write = (key, val) => {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  };
  const prefsSaved = read(settingsKey);
  const st = {
    run: 0, best: 0, daily: 0, newBest: false,
    sound: prefsSaved.sound !== false,
    vibration: vibOK && prefsSaved.vibration !== false,
    reduce: prefsSaved.reduce === true
  };
  function persist() {
    write(settingsKey, { sound: st.sound, vibration: st.vibration, reduce: st.reduce });
  }
  // Records belong to the same local wallet as the quiz. Daily count uses Korean time.
  const recordKey = () => 'neulbom_quiz_record_v1_' + (localStorage.getItem('userId') || '');
  function readRecord() {
    const r = read(recordKey());
    const count = n => Number.isSafeInteger(n) && n >= 0 ? n : 0;
    st.run = count(r.run);
    st.best = count(r.best);
    st.daily = r.day === day() ? count(r.daily) : 0;
    st.newBest = false;
  }
  function record(ok) {
    readRecord();
    st.daily++;
    st.run = ok ? st.run + 1 : 0;
    st.newBest = st.run > st.best;
    st.best = Math.max(st.run, st.best);
    write(recordKey(), {run:st.run, best:st.best, daily:st.daily, day:day()});
  }
  const goal=n=>n>=20?3:n>=10?2:n>=5?1:0;
  const surprise=n=>n===5||n===10||(n>=20&&n%10===0);
  const fmt=n=>n.toLocaleString('ko-KR');
  const signed=n=>(n>0?'+':n<0?'−':'')+Math.abs(n)+'P';
  function motion(){return !st.reduce&&!reduced.matches;}
  function run(elm,frames,params){
    if(!motion()||!elm?.animate)return;
    try{return elm.animate(frames,params);}catch{}
  }
  function pop(item,amount=1.19){
    run(item,[{scale:'1'},{scale:String(amount),offset:.37},{scale:'.97',offset:.76},{scale:'1'}],{duration:380,easing:'ease-out'});
  }
  function startSound(){
    if(!st.sound)return;
    try{
      const C=window.AudioContext||window.webkitAudioContext;
      if(!C)return;
      if(!audio||audio.state==='closed')audio=new C();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function note(hz,after,length,gain,kind='sine'){
    if(!audio||!st.sound)return;
    try{
      const at=audio.currentTime+after;
      const oscillator=audio.createOscillator(),envelope=audio.createGain();
      oscillator.type=kind;oscillator.frequency.setValueAtTime(hz,at);
      envelope.gain.setValueAtTime(.0001,at);
      envelope.gain.exponentialRampToValueAtTime(gain,at+.009);
      envelope.gain.exponentialRampToValueAtTime(.0001,at+length);
      oscillator.connect(envelope);envelope.connect(audio.destination);
      oscillator.start(at);oscillator.stop(at+length+.015);
      oscillator.onended=()=>{oscillator.disconnect();envelope.disconnect();};
    }catch{}
  }
  function chime(ok,n){
    startSound();
    if(ok){
      const melody=surprise(n)?[523,659,784,1046,1318]:n>=3?[587,740,880]:[587,880];
      melody.forEach((hz,i)=>note(hz*(goal(n)===3?1.12:1),i*.078,.36,.052));
      note(1568,.34,.2,.016);
    }else{note(330,0,.17,.039);note(247,.085,.23,.034);}
    if(st.vibration && vibOK && navigator.userActivation?.hasBeenActive !== false){
      try{navigator.vibrate(ok?(surprise(n)?[15,35,19]:13):[10,29,10]);}catch{}
    }
  }
  function setHeat(n){
    const lv=goal(n);
    game.style.setProperty('--fire',String(n===0 ? .93 : Math.min(1.34,1.02+n*.038)));
    game.style.setProperty('--heat',String([0,.45,.7,.95][lv]));
    game.style.setProperty('--rim',lv?[0,1.5,2,2.5][lv]+'px':'0px');
    game.style.setProperty('--light',['#ffe06300','#ffe47421','#ffe47440','#ffe47476'][lv]);
    game.classList.toggle('nb-lit',n>=2);
  }
  function stats(animate){
    el('#nb-done').textContent=fmt(st.daily);
    el('#nb-streak').textContent=fmt(st.run);
    el('#nb-best').textContent=fmt(st.best);
    setHeat(st.run);
    if(!animate)return;
    pop(el('#nb-done'));pop(el('#nb-streak'),1.26);
    if(st.newBest)pop(el('#nb-highstat svg'),1.34);
  }
  function cleanCredit(){
    clearTimeout(moneyTimer);cancelAnimationFrame(pointFrame);flightId++;
    delete money.dataset.counting;
  }
  function fly(child,frames,duration,delay=0){
    fx.appendChild(child);
    const anim=run(child,frames,{duration,delay,easing:'linear',fill:'both'});
    if(!anim){child.remove();return;}
    anim.onfinish=anim.oncancel=()=>child.remove();
  }
  function locate(node,ratio=.5){
    const p=node.getBoundingClientRect(),b=fx.getBoundingClientRect();
    return [p.left-b.left+p.width*ratio,p.top-b.top+p.height/2];
  }
  function toss(item,points,old){
    if(!motion())return;
    money.dataset.counting=fmt(old);
    const [x,y]=locate(item,.76),[tx,ty]=locate(wallet.querySelector('.nb-coin'));
    const id=++flightId;
    const tag=document.createElement('span');tag.className='nb-flash'+(points<=0?' nb-loss':'');tag.textContent=signed(points);
    const label=(off,scale,opacity,offset)=>({transform:'translate('+x+'px,'+(y+off)+'px) translate(-50%,-50%) scale('+scale+')',opacity,offset});
    fly(tag,[label(8,.66,0,0),label(-9,1.1,1,.16),label(-17,1,1,.6),label(-43,1,0,1)],720);
    if(points>0){
      for(let k=0;k<3;k++){
        const c=document.createElement('span');c.className='nb-coin';c.textContent='P';
        const curve=[];
        for(let step=0;step<=16;step++){
          const t=step/16,e=t*t*(2-t),arc=Math.sin(Math.PI*t);
          const a=x+(tx-x)*e-(64+18*k)*arc,b=y+(ty-y)*(.7*t+.3*t*t)-36*arc;
          curve.push({transform:'translate('+(a-11)+'px,'+(b-11)+'px) rotate('+(t*325-10)+'deg) scale('+(1+.19*arc-.25*e)+')',offset:t,opacity:step===0||step===16?0:1});
        }
        fly(c,curve,455,k*49);
      }
    }
    moneyTimer=setTimeout(()=>{
      if(id!==flightId)return;
      pop(wallet,1.105);
      const start=performance.now();
      const count=now=>{
        if(id!==flightId)return;
        const t=Math.max(0,Math.min((now-start)/215,1));
        money.dataset.counting=fmt(old+Math.round(points*(1-(1-t)**3)));
        if(t<1)pointFrame=requestAnimationFrame(count);
        else delete money.dataset.counting;
      };
      pointFrame=requestAnimationFrame(count);
    },points>0?425:80);
  }
  function hideNotice(){
    clearTimeout(notifyTimer);callout.hidden=true;setHeat(st.run);
  }
  function showStreak(n){
    hideNotice();
    callout.textContent=n+'연속 정답!';
    callout.hidden=false;
    run(callout,[{opacity:0,translate:'0 -10px',scale:'.93'},{opacity:1,translate:'0 3px',scale:'1.06'},{opacity:1,translate:'0 0',scale:'1'}],{duration:300});
    pop(el('#nb-firestat svg'),1.18);
    notifyTimer=setTimeout(hideNotice,1640);
    if(!motion())return;
    const [cx,cy]=locate(hero);
    for(let i=0;i<10+goal(n)*8;i++){
      const dot=document.createElement('i'),isGold=i%3===0;
      dot.style.cssText='width:'+(isGold?8:5)+'px;height:'+(isGold?8:10)+'px;border-radius:'+(isGold?'50%':'2px')+';background:'+['#FFDC6C','#E4FCAD','#FFD986','#FFAF42','#FFFBCC'][i%5];
      const initialX=cx+(i%2===0?-1:1)*(10+Math.random()*24);
      const dx=(i%2===0?-1:1)*(38+Math.random()*cx*.91);
      const dy=40+Math.random()*100;
      const points=[];
      for(let s=0;s<=12;s++){
        const t=s/12;
        points.push({transform:'translate('+(initialX+dx*(1-(1-t)**2))+'px,'+(cy-hero.clientHeight*.32-4*dy*t*(1-t)+115*t*t)+'px) rotate('+(t*590+i*11)+'deg)',offset:t,opacity:t>.65?1-(t-.65)/.35:1});
      }
      fly(dot,points,830+Math.random()*390,Math.random()*140);
    }
  }

  function shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; --i) {
      const j = Math.floor(Math.random() * (i+1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function lock() {
    startSound();
    choices.querySelectorAll('button').forEach(b => b.disabled = true);
  }
  function unlock() {
    choices.querySelectorAll('button').forEach(b => b.disabled = false);
    window.showToast('포인트를 저장하지 못했어요. 다시 시도해 주세요.');
  }
  function result(q, selected, before, after, keyboard) {
    const ok = selected === q.correct;
    const delta = ok ? 15 : Math.max(-5, Math.min(0, after - before));
    const buttons = Array.from(choices.querySelectorAll('button'));
    const answer = buttons.find(b => b.dataset.answer === selected);
    const list = [hero, ...buttons];
    const previous = list.map(node => node.getBoundingClientRect());
    record(ok);
    main.classList.add('nb-did');
    main.classList.toggle('nb-miss', !ok);
    choices.classList.add('answered');
    for (const b of buttons) {
      const right = b.dataset.answer === q.correct;
      if (!right && b !== answer) continue;
      b.classList.add(...(right ? ['correct','nb-good'] : ['wrong','nb-bad']));
      b.setAttribute('aria-label', b.dataset.answer + (b === answer ? ' · 내 선택' : '') + (right ? ' · 정답' : ' · 오답'));
      b.querySelector('.nb-mark').textContent = right ? '✓' : '×';
    }
    el('#popup-result').textContent = ok ? '정답이에요!' : '아쉬워요!';
    el('#popup-points').textContent = signed(delta);
    el('#nb-record').textContent = st.newBest && st.best >= 2 ? '최고 기록 경신!' : '';
    el('#popup-explanation').textContent = q.explanation || '';
    el('#answer-hint').hidden = true;
    review.hidden = false;
    el('#quiz-actions').hidden = false;
    next.disabled = false;
    live.textContent = (ok ? '정답입니다. ' : '정답은 '+q.correct+'입니다. ') + signed(delta) + ' · ' + st.run + '연속 · ' + (q.explanation || '');
    stats(true);
    chime(ok,st.run);
    for(let k=0;k<list.length;k++){
      const node=list[k],now=node.getBoundingClientRect();
      const dy=previous[k].top-now.top+(previous[k].height-now.height)/2;
      const shrink='translateY('+dy+'px) scaleY('+(previous[k].height/now.height)+')';
      const frames=[{transform:shrink}];
      if(node===answer&&!ok)frames.push({transform:'translate(-6px,0)'},{transform:'translate(5px,0)'},{transform:'translate(-3px,0)'},{transform:'translate(2px,0)'});
      if(node.classList.contains('nb-good'))frames.push({transform:'scale(.975)'},{transform:'scale(1.018)'});
      frames.push({transform:'none'});
      run(node,frames,{duration:node===answer?330:245,easing:'cubic-bezier(.22,.8,.29,1)'});
    }
    if (after - before === delta) toss(answer,delta,before);
    run(review,[{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'translateY(0)'}],{duration:240,delay:60,fill:'backwards'});
    if(surprise(st.run))showStreak(st.run);

    if (keyboard) next.focus({preventScroll:true});
    requestAnimationFrame(() => {
      if (shown !== q || review.hidden) return;
      if (next.getBoundingClientRect().bottom > window.innerHeight - 16) {
        const target = review.offsetHeight + next.offsetHeight > window.innerHeight ? review : next;
        target.scrollIntoView({block:'nearest',behavior:motion()?'smooth':'auto'});
      }
    });
  }
  function show(q, index, submit) {
    const animate = !!shown && motion();
    shown = q;
    cleanCredit();
    hideNotice();
    fx.replaceChildren();
    readRecord();
    stats(false);
    let outgoing = null;
    if (animate && !hero.hidden) {
      note(660,0,.075,.014);
      const box = hero.getBoundingClientRect(), parent = main.getBoundingClientRect();
      outgoing = hero.cloneNode(true);
      outgoing.setAttribute('aria-hidden','true');
      outgoing.querySelectorAll('defs').forEach(d=>d.remove());
      outgoing.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
      Object.assign(outgoing.style,{position:'absolute',width:box.width+'px',height:box.height+'px',minHeight:'0',top:(box.top-parent.top)+'px',left:(box.left-parent.left)+'px',zIndex:'2',pointerEvents:'none'});
    }
    main.classList.remove('nb-did','nb-miss');
    hero.classList.toggle('nb-long', q.question.length > 24);
    hero.classList.toggle('nb-wide', q.question.length > 43);
    window.QuizArt?.draw(q,hero);
    el('#nb-num').textContent = 'Q.'+String(index+1).padStart(2,'0');
    el('#question').textContent = q.question;
    el('#quiz-actions').hidden = true;
    el('#answer-hint').hidden = false;
    live.textContent = '';
    review.hidden = true;
    next.disabled = true;
    choices.classList.remove('answered');
    choices.replaceChildren();
    shuffle([q.correct, ...q.wrong]).forEach((option,i) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'answer-button nb-option';
      b.dataset.answer = option;
      const idx = document.createElement('span');
      idx.className = 'nb-idx';
      idx.textContent = 'ABCD'[i];
      const words = document.createElement('span');
      words.className = 'answer-text nb-label';
      words.textContent = option;
      const mark = document.createElement('span');
      mark.className = 'nb-mark answer-marker';
      mark.setAttribute('aria-hidden','true');
      b.append(idx,words,mark);
      li.appendChild(b);
      choices.appendChild(li);
      b.addEventListener('click',e=>{ if (b.isConnected && !b.disabled) submit(option, e.detail===0); });
      if (animate) run(b,[{opacity:.2,translate:'18px 0'},{opacity:1,translate:'0 0'}],{duration:225,delay:i*25,easing:'ease-out',fill:'backwards'});
    });
    if (outgoing) {
      main.appendChild(outgoing);
      const leave=run(outgoing,[{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX(-92%)'}],{duration:204,easing:'ease-out'});
      if(leave)leave.onfinish=leave.oncancel=()=>outgoing.remove();else outgoing.remove();
      run(hero,[{opacity:.55,translate:'55% 0',scale:'.98'},{opacity:1,translate:'0 0',scale:'1'}],{duration:310,easing:'cubic-bezier(.16,.84,.22,1)'});
    }
  }
  function setOpen(open){
    config.hidden=!open;prefs.setAttribute('aria-expanded',String(open));
    if(open)run(config,[{opacity:0,translate:'0 -4px'},{opacity:1,translate:'0 0'}],{duration:140});
  }
  prefs.addEventListener('click',()=>setOpen(config.hidden));
  el('#nb-close').addEventListener('click',()=>{setOpen(false);prefs.focus({preventScroll:true});});
  game.addEventListener('keydown',e=>{if(e.key==='Escape'&&!config.hidden){setOpen(false);prefs.focus({preventScroll:true});}});
  document.addEventListener('click',e=>{
    if(!config.hidden&&!config.contains(e.target)&&!prefs.contains(e.target)){
      setOpen(false);
      if(game.contains(e.target)){e.stopPropagation();e.preventDefault();}
    }
  },true);
  vol.onchange=()=>{st.sound=vol.checked;if(st.sound){startSound();note(784,0,.22,.045);}else if(audio?.state==='running')audio.suspend().catch(()=>{});persist();};
  buzz.onchange=()=>{st.vibration=buzz.checked;if(vibOK&&st.vibration)try{navigator.vibrate(15);}catch{}persist();};
  calm.onchange=()=>{st.reduce=calm.checked;game.classList.toggle('nb-moving',motion());if(st.reduce){fx.replaceChildren();cleanCredit();}persist();};
  reduced.addEventListener?.('change',()=>{game.classList.toggle('nb-moving',motion());calm.checked=st.reduce||reduced.matches;calm.disabled=reduced.matches;});

  vol.checked = st.sound;
  buzz.checked = st.vibration;
  buzz.disabled = !vibOK;
  el('#nb-vibe-info').textContent = vibOK ? '' : '이 환경에서는 미지원';
  calm.checked = st.reduce || reduced.matches;
  calm.disabled = reduced.matches;
  game.classList.toggle('nb-moving', motion());
  function refresh() {
    cleanCredit();
    readRecord();
    stats(false);
  }
  window.addEventListener('pageshow',refresh);
  window.addEventListener('storage', e=>{ if(e.key === recordKey() || e.key === 'userId')refresh(); });
  document.addEventListener('visibilitychange',()=>{if (!document.hidden)refresh();});
  window.addEventListener('pointsChanged',cleanCredit);
  window.QuizPlay = {show, result, lock, unlock, shuffle};
})();
