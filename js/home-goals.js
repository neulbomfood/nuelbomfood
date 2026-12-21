// The goal is a display preference on this device. It never spends or awards points.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const hero = document.querySelector('.goal-hero');
  if (!hero) return;
  const catalog = 'https://asia-northeast3-neulbom-healt-quiz.cloudfunctions.net/cafe24Catalog';
  const key = 'neulbomGoalProductV1', favorites = 'neulbomMallFavoritesV1';
  const minimum = 5000;
  const ranks = [12,155,207,211,220,210,25,14,131,194,15,166,183];
  const names = {
    12:'국산 볶음 서리태', 155:'은행튀김 20봉', 207:'무설탕 건망고', 211:'현미칩 60g',
    220:'쵸콩 10봉', 210:'바삭견과', 25:'더슈퍼하루한줌', 14:'푸룬 20봉',
    131:'블루베리아몬드', 194:'뚜부과자', 15:'하루견과 골라담기', 166:'쵸콩 20봉', 183:'전제품 골라담기'
  };
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const fmt = n => n.toLocaleString('ko-KR');
  const imgUrl = p => /^https:\/\/(?:[a-z0-9-]+\.)*cafe24(?:img|cdn|shop)?\.com\//i.test(p?.image) ? p.image : '';
  const dialog = $('goal-dialog'), options = $('goal-options'), photo = $('goal-picture');
  const balance = $('points'), toast = document.querySelector('.goal-toast');
  let products = [], selected = Number(read(key)), current, previous, fetching = false, fetched = 0, timer;
  const make = (tag, label) => {
    const node = document.createElement(tag);
    if (label) node.textContent = label;
    return node;
  };
  function announce(message) {
    toast.textContent = message;
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { toast.hidden = true; }, 2600);
  }
  function progress() {
    const points = Math.max(0, Number(balance.textContent.replace(/,/g,'')) || 0);
    const target = Math.max(current?.price || 0, minimum);
    const ratio = Math.min(points / target, 1);
    hero.classList.toggle('ready', points >= minimum);
    $('goal-percent').textContent = Math.min(100, Math.floor(points * 100 / target)) + '%';
    $('goal-fill').setAttribute('stroke-dashoffset', String(100 * (1 - ratio)));
    const rest = $('goal-rest');
    if (points < target) rest.replaceChildren(make('b',fmt(target-points)+'P'), ' 남았어요');
    else rest.replaceChildren(make('b',current ? '목표 달성!' : '전환 가능'), ' · 1P = 1원');
    if (points > previous && !document.hidden && !hero.closest('.calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      balance.animate?.([{transform:'none'},{transform:'translateY(-3px) scale(1.09)',color:'#e0ff8e'},{transform:'none'}],{duration:460});
    }
    previous = points;
  }
  photo.onload = () => { photo.hidden = false; };
  photo.onerror = () => { photo.hidden = true; };
  function render() {
    let likes = [];
    try { const ids = JSON.parse(read(favorites)); if (Array.isArray(ids)) likes = ids.map(Number); } catch {}
    const valid = products.filter(p => !p.soldOut);
    current = selected ? valid.find(p => p.id === selected) :
      valid.find(p => likes.includes(p.id)) || valid[0];
    const unavailable = selected && !current && products.length;
    $('goal-action').textContent = current || unavailable ? '목표 상품 변경' : '목표 상품 선택';
    $('goal-name').textContent = current ? (names[current.id] || current.name) : unavailable ? '목표 상품 판매 종료' : '늘봄몰 적립금';
    $('goal-target').textContent = current ? (current.price < minimum ?
      fmt(current.price)+'원'+(/골라담기/.test(current.name)?'~':'')+' · 전환은 5,000P부터' : fmt(current.price)+'P까지') : '5,000P부터 전환';
    const src = imgUrl(current);
    if (src !== (photo.getAttribute('src') || '')) {
      photo.hidden = true;
      if (src) photo.src = src;
      else photo.removeAttribute('src');
    }
    progress();
    if (dialog.open) list();
  }
  function list() {
    const nodes = [make('p','1P = 1원 · 5,000P부터 전환할 수 있어요. 배송비와 옵션 추가금은 제외한 상품 기본가 기준이에요.')];
    if (!products.length) {
      nodes.push(make('p',fetching ? '늘봄몰 상품을 불러오고 있어요.' : '지금 상품을 불러올 수 없어요. 저장한 목표는 유지돼요.'));
      if (!fetching) {
        const retry = make('button','다시 불러오기');
        retry.type = 'button';
        retry.className = 'activity-action';
        retry.onclick = load;
        nodes.push(retry);
      }
    } else {
      nodes.push(make('p','목표는 이 기기에만 저장돼요. 달성해도 자동으로 전환되거나 주문되지 않아요.'));
      if (selected && !current) nodes.push(make('p','기존 상품을 지금 구매할 수 없어요. 다른 목표를 골라 주세요.'));
      for (const p of products) {
        const button = make('button');
        button.className = 'goal-item';
        button.type = 'button';
        button.disabled = p.soldOut;
        button.setAttribute('aria-pressed',String(p === current));
        if (imgUrl(p)) {
          const image = make('img');
          image.alt = '';
          image.referrerPolicy = 'no-referrer';
          image.loading = 'lazy';
          image.onerror = () => image.remove();
          image.src = imgUrl(p);
          button.append(image);
        }
        const copy = make('span');
        const price = fmt(p.price)+'원'+(/골라담기/.test(p.name)?'~':'');
        copy.append(make('strong',p.name),make('small',price+' · 목표 '+fmt(Math.max(minimum,p.price))+'P'));
        button.append(copy,make('b',p.soldOut ? '품절' : p === current ? '✓ 목표' : '선택'));
        button.onclick = () => {
          selected = p.id;
          let message = '목표 상품을 저장했어요';
          try { localStorage.setItem(key,String(selected)); } catch { message = '이 화면에서만 목표가 바뀌었어요'; }
          dialog.close();
          render();
          announce(message);
        };
        nodes.push(button);
      }
    }
    options.replaceChildren(...nodes);
  }
  async function load() {
    if (fetching) return;
    fetching = true;
    if (dialog.open) list();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(catalog,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
      if (!response.ok) throw Error('catalog');
      const data = await response.json();
      products = data.products.filter(p => p && Number.isSafeInteger(p.id) && p.id > 0 &&
        typeof p.name === 'string' && p.name && Number.isSafeInteger(p.price) && p.price > 0)
        .sort((a,b) => (ranks.indexOf(a.id)+1 || 999) - (ranks.indexOf(b.id)+1 || 999));
      fetched = Date.now();
    } catch { products = []; }
    finally { clearTimeout(timeout); fetching = false; render(); }
  }
  function refresh() {
    render();
    if (Date.now()-fetched > 300000) load();
  }
  $('goal-choose').onclick = () => {
    list();
    dialog.showModal();
    dialog.scrollTop = 0;
    if (Date.now()-fetched > 300000) load();
  };
  new MutationObserver(progress).observe(balance,{childList:true,subtree:true,characterData:true});
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === key) selected = Number(read(key));
    if (!event.key || event.key === key || event.key === favorites) render();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  refresh();
})();
