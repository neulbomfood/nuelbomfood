(() => {
  'use strict';
  const $ = sel => document.querySelector(sel);
  const catalog = 'https://asia-northeast3-neulbom-healt-quiz.cloudfunctions.net/cafe24Catalog';
  const store = 'https://bj0277.cafe24.com';
  const groups = {'전체':[], '콩·견과':[12,131,25,210,166,220], '과자·칩':[155,194,211], '건과일':[207,14], '골라담기':[15,183]};
  const ranks = [12,155,207,211,220,210,25,14,131,194,15,166,183];
  const featured = [12,155,207];
  const savedKey = 'neulbomMallFavoritesV1';
  const price = p => p.price.toLocaleString('ko-KR') + '원' + (/골라담기/.test(p.name) ? '~' : '');
  const clean = s => s.toLowerCase().replace(/\s/g,'');
  const el = (tag,text) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const pressed = (button, value) => button.setAttribute('aria-pressed',String(value));
  let all = [], picks = [], at = 0, category = '전체', favoritesOnly = false;
  let saved = new Set();
  try {
    const ids = JSON.parse(localStorage.getItem(savedKey) || '[]');
    if (Array.isArray(ids)) saved = new Set(ids.filter(id => ranks.includes(id)));
  } catch { /* local storage is optional */ }

  function image(p, eager=false) {
    if (!p.image || !/^https:\/\/(?:[a-z0-9-]+\.)*cafe24(?:img|cdn|shop)?\.com\//i.test(p.image)) return null;
    const img = el('img');
    img.loading = eager ? 'eager' : 'lazy';
    img.alt = '';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('error', () => {
      if (img.parentNode?.classList.contains('photo')) img.replaceWith(el('small','사진 준비 중'));
      else img.remove();
    }, {once:true});
    img.src = p.image;
    return img;
  }
  function renderHero() {
    $('#hero').hidden = !picks.length || favoritesOnly || !!clean($('#query').value) || category !== '전체';
    if ($('#hero').hidden) return;
    const pick = picks[at];
    const a = $('#pick');
    a.href = store + '/product/detail.html?product_no=' + pick.id;
    a.querySelector('img')?.remove();
    $('#hero').dataset.tone = String(at);
    $('#pick-name').textContent = pick.name.replace('바삭한 저칼로리 은행튀김 20g X20봉','바삭한 은행튀김\n20g × 20봉')
      .replace('국산 볶음 검정콩 서리태','국산 볶음\n검정콩 서리태').replace('무설탕 순수 100% 건망고 60g','무설탕 건망고\n60g');
    $('#pick-price').textContent = price(pick) + '  →';
    const photo = image(pick,true);
    if (photo) a.append(photo);
    $('#next').hidden = picks.length < 2;
    $('#next').textContent = (at+1) + ' / ' + picks.length + '  ›';
  }
  function card(p,index) {
    const article = el('article'), a = el('a'), visual = el('div');
    visual.className = 'photo';
    visual.append(image(p,index<4) || el('small','사진 준비 중'));
    if (p.soldOut) visual.append(el('em','품절'));
    a.href = store + '/product/detail.html?product_no=' + p.id;
    a.append(visual, el('h3',p.name), el('strong',price(p)));
    const heart = el('button');
    heart.type = 'button';
    heart.className = 'icon';
    heart.setAttribute('aria-label',p.name+' 찜');
    const icon = $('#saved svg').cloneNode(true);
    icon.firstElementChild.removeAttribute('id');
    heart.append(icon);
    pressed(heart,saved.has(p.id));
    heart.onclick = () => {
      if (saved.has(p.id)) saved.delete(p.id);
      else saved.add(p.id);
      try { localStorage.setItem(savedKey,JSON.stringify([...saved])); }
      catch { $('#status').textContent='이 브라우저에서는 이 화면에 머무는 동안만 찜이 유지돼요.'; $('#status').hidden=false; }
      pressed(heart,saved.has(p.id));
      if (favoritesOnly) render();
    };
    article.append(a,heart);
    return article;
  }
  function render() {
    const match = clean($('#query').value);
    const rows = all.filter(p => (!favoritesOnly || saved.has(p.id)) &&
      (!groups[category].length || groups[category].includes(p.id)) && clean(p.name).includes(match));
    const order = $('#sort').value;
    rows.sort((a,b) => Number(a.soldOut)-Number(b.soldOut) ||
      (order==='asc' ? a.price-b.price : order==='desc' ? b.price-a.price : ranks.indexOf(a.id)-ranks.indexOf(b.id)));
    for (const b of $('#groups').children) pressed(b,b.textContent===category);
    pressed($('#saved'),favoritesOnly);
    $('#count').textContent = (favoritesOnly?'찜한 상품':category==='전체'?'전체 상품':category)+' '+rows.length;
    $('#items').replaceChildren(...rows.map(card));
    $('#empty').hidden = !!rows.length;
    $('#empty p').textContent = favoritesOnly && !all.some(p=>saved.has(p.id)) ?
      '상품 사진의 하트를 누르면 이 기기에 모아 둘 수 있어요.' : '조건에 맞는 상품이 없어요.';
    renderHero();
  }
  function reset(only) {
    favoritesOnly=only;
    category='전체';
    $('#query').value='';
    $('#sort').value='default';
    render();
    window.scrollTo(0,0);
  }
  for (const group of Object.keys(groups)) {
    const b=el('button',group);
    b.type='button';
    b.onclick=()=>{category=group;render();};
    $('#groups').append(b);
  }
  $('#query').oninput=render;
  $('#sort').onchange=render;
  $('#saved').onclick=()=>reset(!favoritesOnly);
  $('#reset').onclick=()=>reset(false);
  $('#next').onclick=()=>{at=(at+1)%picks.length;renderHero();};
  async function load() {
    $('#saved').disabled=true;
    $('#fallback').hidden=true;
    $('#status').hidden=false;
    $('#status').textContent='늘봄몰 상품을 불러오고 있어요.';
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),10000);
    try {
      const res = await fetch(catalog,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:controller.signal});
      if (!res.ok) throw Error();
      const data=await res.json();
      all=data.products.filter(p=>ranks.includes(p?.id) && typeof p.name==='string' && p.name.trim() &&
        Number.isSafeInteger(p.price) && p.price>=0 && typeof p.soldOut==='boolean');
      if (!all.length) throw Error();
      picks=featured.map(id=>all.find(p=>p.id===id && !p.soldOut && p.image)).filter(Boolean);
      at=0;
      render();
      $('#status').hidden=true;
      $('#saved').disabled=false;
      $('#browse').hidden=false;
      $('#more').hidden=!data.hasMore;
    } catch {
      $('#hero').hidden=true;
      $('#browse').hidden=true;
      $('#status').textContent='상품 목록을 불러오지 못했어요. 자사몰에서 바로 둘러볼 수 있어요.';
      $('#fallback').hidden=false;
    } finally { clearTimeout(timer); }
  }
  $('#retry').onclick=load;
  load();
})();
