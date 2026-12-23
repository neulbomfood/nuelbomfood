/* 늘봄몰 건강퀴즈 안내. No customer or order data, cookies or global event handlers. */
(function installBenefits() {
  'use strict';
  if (document.readyState==='loading' && !document.querySelector('meta[name="path_role"]')) {
    document.addEventListener('DOMContentLoaded',installBenefits,{once:true});return;
  }
  var role = (document.querySelector('meta[name="path_role"]') || {}).content || '';
  var page = location.pathname;
  var eventPage = /\/nb_event\.html\/?$/i.test(page);
  if (window !== window.top || !/^(?:www\.|m\.)?(?:bj0277\.cafe24\.com|xn--wh1br1rlue6mv\.com)$/i.test(location.hostname)) return;
  if (!eventPage && !['MAIN','PRODUCT_DETAIL'].includes(role)) return;
  if (document.getElementById('nb-shop-benefits')) return;
  var css = "\n.nb-promobtn{display:block!important;box-sizing:border-box!important;position:relative;width:100%!important;min-width:0;max-width:none!important;margin:0!important;padding:0!important;border:none!important;background:none!important;line-height:0!important;height:auto!important;cursor:pointer;overflow:hidden}\n.nb-promobtn picture,.nb-promobtn picture img{display:block!important;width:100%!important;height:auto!important;max-width:none!important;border:0;margin:0!important;padding:0!important}\n.nb-promobtn.nb-inner{border-radius:clamp(12px,1.6vw,22px)}\n.nb-info[popover]{font-family:'Pretendard','Noto Sans KR','Malgun Gothic',sans-serif;font-size:15px;font-weight:500;text-align:left;letter-spacing:-.035em;line-height:1.65;box-sizing:border-box;position:fixed;inset:0;margin:auto;max-height:86dvh;overflow-y:auto;width:min(398px,92vw);border:0;border-radius:23px;background:#fffdf8;padding:26px;color:#1d4637;box-shadow:0 20px 80px #03150840;word-break:keep-all;white-space:normal}\n.nb-info::backdrop{background:#07191191}\n.nb-info .nb-name{font-size:14px;font-weight:750;color:#118153;display:inline-block;margin:0 0 14px}\n.nb-info .nb-ttl{display:block;font-size:25px;line-height:1.24;font-weight:850;letter-spacing:-.054em;color:#163f30}\n.nb-info .nb-list{margin:19px 0 22px;padding:12px 16px;border-radius:14px;background:#eff7ed}\n.nb-info .nb-row{display:flex;gap:9px;padding:8px 0;font-weight:620;font-size:14px;line-height:1.5;color:#194733}\n.nb-info .nb-row b{color:#138450;font-weight:800;white-space:nowrap}\n.nb-info .nb-txt{margin:14px 0 0;color:#465c53;line-height:1.65;font-size:15px}\n.nb-info .nb-close{display:block;background:#124c37;color:white;margin:0;border:0;font-family:inherit;font-size:15px;line-height:1.3;font-weight:700;cursor:pointer;padding:14px 0;width:100%;border-radius:12px;text-align:center}\n.nb-promobtn:focus-visible,.nb-info .nb-close:focus-visible{outline:3px solid #1c89bb;outline-offset:-3px}\n\n.nb-info[popover].nb-eventpane{padding:24px 23px;width:min(416px,94vw);overscroll-behavior:contain}\n.nb-info .nb-closex{cursor:pointer;display:grid;place-items:center;position:absolute;top:14px;right:14px;background:#f3f2eb;color:#254036;width:34px;height:34px;border:0;border-radius:50%;font:24px/1 Arial}\n.nb-info .nb-em{font-size:inherit;color:#06784d;font-weight:900}\n.nb-info .nb-sum{margin:16px 0;background:#edf6e9;border-radius:16px;padding:5px 15px;color:#173f32}\n.nb-info .nb-item{display:grid;grid-template-columns:1fr auto;gap:3px 6px;font-size:15px;font-weight:700;line-height:1.36;align-items:center;padding:11px 0;text-align:left;}\n.nb-info .nb-item+.nb-item{border-top:1px solid #d2e3cf}\n.nb-info .nb-item small{display:block;color:#486954;font-weight:500;font-size:13px;grid-column:1/-1}\n.nb-info .nb-item b{font-size:16px;font-weight:820;color:#09754b}\n.nb-info .nb-notes{font-size:13px;letter-spacing:-.04em;line-height:1.52;color:#50655b;margin:0 0 14px;}\n.nb-info .nb-back{display:block;text-align:center;font:inherit;font-size:14px;color:#365446;background:transparent;border:0;padding:10px 0 1px;width:100%;cursor:pointer}\n.nb-info a.nb-visit{display:block;padding:13px 10px;text-align:center;font-size:15px;line-height:1.4;font-weight:790;letter-spacing:-.04em;color:#fff;background:#124c37;border-radius:12px;text-decoration:none}\n.nb-info .nb-when{line-height:1.53;margin-top:12px;font-size:14px;color:#395b4f}\n.nb-info .nb-name{color:#06764d}\n.nb-promobtn.nb-product{border-radius:11px}\n.nb-promobtn.nb-product img{aspect-ratio:5/1}\n.nb-promobtn.nb-evtcard img{aspect-ratio:16/5}\n@media(max-width:767px){.nb-promobtn.nb-evtcard img{aspect-ratio:5/4}}\n.nb-product-slot{padding:10px 0 14px}\n@media(max-width:360px){.nb-info[popover].nb-eventpane{padding:21px 16px}.nb-info .nb-sum{padding:6px 11px}.nb-info .nb-item{font-size:14px}}\n\n.nb-info[popover]{max-height:86vh;max-height:86dvh;overscroll-behavior:contain}\n.nb-info.nb-fallback{display:none;z-index:100002}\n.nb-info.nb-fallback.nb-open{display:block;height:fit-content;box-shadow:0 0 0 100vmax #051c15a8}\n.nb-info button:focus-visible,.nb-info a:focus-visible,.nb-pager:focus-visible{outline:2px solid #fab019;outline-offset:2px}\n.nb-event-slot{display:block;clear:both;width:100%;max-width:1920px;margin:0 auto 20px}\n.infoArea .nb-product-slot{padding:8px 0 15px!important;width:100%!important}\n.nb-bottom-slot{display:block;clear:both;width:92%;max-width:1200px;margin:40px auto 60px;box-sizing:border-box}\nsection.main_product_category ul.prdList>li.nb-best-slot{display:block!important;float:none!important;width:100%!important;max-width:100%!important;list-style:none;grid-column:1/-1;clear:both;flex:0 0 100%;padding:0 7px!important;margin:10px 0 40px!important;box-sizing:border-box}\n.nb-promobtn.nb-inner img{aspect-ratio:5/1}\n@media(max-width:767px){.nb-promobtn.nb-inner img{aspect-ratio:25/12}}\n.nb-intro-host{position:relative}\n.nb-intro-host .nb-intro{position:absolute;inset:0;display:none;z-index:53;overflow:hidden;touch-action:pan-y}\n.nb-intro-host.nb-intro-on .nb-intro{display:block}\n.nb-intro-host .nb-intro .nb-promobtn,.nb-intro-host .nb-intro picture,.nb-intro-host .nb-intro img{height:100%!important;object-fit:cover}\n.nb-intro-host .bx-controls .bx-pager,.nb-intro-host .bx-controls .bx-controls-direction a{z-index:56!important}\n.nb-intro-host .bx-pager .nb-pager{display:inline-block;vertical-align:middle;background:rgba(0,0,0,.23);border:0;width:38px;height:8px;margin:0 5px;padding:0;cursor:pointer}\n.nb-intro-host.nb-intro-on .bx-pager .nb-pager{background:rgba(0,0,0,.8)}\n.nb-intro-host.nb-intro-on .bx-pager a.bx-pager-link.active{background:rgba(0,0,0,.23)!important}\n@media(max-width:355px){.nb-intro-host .bx-pager .nb-pager{width:26px}}\n";
  var slots = ["<button type=\"button\" class=\"nb-promobtn \" aria-haspopup=\"dialog\" popovertarget=\"nb-info-0\"><picture><source media=\"(max-width:720px)\" srcset=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/01-mobile.jpg\"><img src=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/01-pc.jpg\" alt=\"건강에 대한 관심이 혜택으로 돌아와요. 퀴즈로 모은 포인트를 늘봄몰 적립금으로. 혜택 알아보기\"></picture></button>\n<section class=\"nb-info nb-eventpane\" id=\"nb-info-0\" aria-labelledby=\"nb-title-0\" popover=\"auto\" role=\"dialog\"><button type=\"button\" class=\"nb-closex\" aria-label=\"안내 닫기\" popovertarget=\"nb-info-0\" popovertargetaction=\"hide\" autofocus>×</button><span class=\"nb-name\">늘봄 건강퀴즈</span><strong class=\"nb-ttl\" id=\"nb-title-0\">건강에 대한 관심이<br><span class=\"nb-em\">혜택으로 돌아와요</span></strong><div class=\"nb-txt\">매일 먹는 음식과 생활 습관을 퀴즈로 알아보고, 모은 포인트는 늘봄몰에서 쓸 수 있어요.</div><div class=\"nb-list\"><div class=\"nb-row\"><b>01</b><span>퀴즈를 풀고 해설로 이유까지 알아봐요.</span></div><div class=\"nb-row\"><b>02</b><span>내 경험을 글과 댓글로 나누면서 포인트도 모아요.</span></div><div class=\"nb-row\"><b>03</b><span>전환 대상 5,000P부터 늘봄몰 적립금으로 바꿔요. 1P가 1원이에요.</span></div></div><a href=\"https://neulbomfood.github.io/nuelbomfood/?utm_source=neulbommall&amp;utm_medium=banner&amp;utm_campaign=healthquiz&amp;utm_content=main\" class=\"nb-visit\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"늘봄 건강퀴즈 홈 둘러보기, 새 창\">늘봄 건강퀴즈 홈 둘러보기 ↗</a><button class=\"nb-back\" type=\"button\" popovertarget=\"nb-info-0\" popovertargetaction=\"hide\">쇼핑 계속하기</button></section>","<button type=\"button\" class=\"nb-promobtn nb-inner\" aria-haspopup=\"dialog\" popovertarget=\"nb-info-1\"><picture><source media=\"(max-width:767px)\" srcset=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/02-mobile.jpg\"><img src=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/02-pc.jpg\" alt=\"포인트는 써도 건강 상식은 남아요. 퀴즈와 해설로 배우는 식습관\"></picture></button>\n<section class=\"nb-info\" id=\"nb-info-1\" popover=\"auto\" role=\"dialog\" aria-labelledby=\"nb-title-1\"><span class=\"nb-name\">늘봄 건강퀴즈</span><strong class=\"nb-ttl\" id=\"nb-title-1\">먹는 이야기부터<br>생활 속 건강 상식까지</strong><div class=\"nb-txt\">평소 먹던 음식에 든 당류를 각설탕 개수로 가늠해 보거나, 두 음식의 영양소를 비교해 볼 수 있어요.</div><div class=\"nb-list\"><div class=\"nb-row\"><b>✓</b><span>건강퀴즈에는 정답과 함께 해설이 나와요.</span></div><div class=\"nb-row\"><b>✓</b><span>푸드 게임에서는 음식 그림을 보며 양을 비교해요.</span></div><div class=\"nb-row\"><b>✓</b><span>건강 설문에선 다른 사람들의 경험도 살펴볼 수 있어요.</span></div></div><a href=\"https://neulbomfood.github.io/nuelbomfood/?utm_source=neulbommall&amp;utm_medium=banner&amp;utm_campaign=healthquiz&amp;utm_content=best\" class=\"nb-visit\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"늘봄 건강퀴즈 홈 둘러보기, 새 창\">늘봄 건강퀴즈 홈 둘러보기 ↗</a><button class=\"nb-back\" type=\"button\" popovertarget=\"nb-info-1\" popovertargetaction=\"hide\">쇼핑 계속하기</button></section>","<button type=\"button\" class=\"nb-promobtn nb-inner\" aria-haspopup=\"dialog\" popovertarget=\"nb-info-2\"><picture><source media=\"(max-width:767px)\" srcset=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/03-mobile.jpg\"><img src=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/03-pc.jpg\" alt=\"퀴즈 포인트 5,000P를 쇼핑 적립금 5,000원으로. 포인트 전환 방법\"></picture></button>\n<section class=\"nb-info\" id=\"nb-info-2\" popover=\"auto\" role=\"dialog\" aria-labelledby=\"nb-title-2\"><span class=\"nb-name\">늘봄 건강퀴즈</span><strong class=\"nb-ttl\" id=\"nb-title-2\">5,000P를 모으면<br>쇼핑 적립금 5,000원</strong><div class=\"nb-txt\">늘봄 건강퀴즈 홈에서 전환 대상 포인트를 확인하세요. 전환은 5,000P부터, 1P당 1원이에요.</div><div class=\"nb-list\"><div class=\"nb-row\"><b>01</b><span>퀴즈 홈에서 ‘포인트 전환’을 선택해요.</span></div><div class=\"nb-row\"><b>02</b><span>늘봄몰 회원 계정으로 로그인해요.</span></div><div class=\"nb-row\"><b>03</b><span>금액을 확인하고 확정하면 해당 계정에 적립돼요.</span></div></div><div style=\"font-size:13px;margin:-7px 0 18px;color:#566b60\">쿠폰으로만 쓸 수 있는 기존 포인트는 전환 대상에서 제외돼요.</div><a href=\"https://neulbomfood.github.io/nuelbomfood/?utm_source=neulbommall&amp;utm_medium=banner&amp;utm_campaign=healthquiz&amp;utm_content=exchange\" class=\"nb-visit\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"늘봄 건강퀴즈 홈 둘러보기, 새 창\">늘봄 건강퀴즈 홈 둘러보기 ↗</a><button class=\"nb-back\" type=\"button\" popovertarget=\"nb-info-2\" popovertargetaction=\"hide\">쇼핑 계속하기</button></section>","<button type=\"button\" class=\"nb-promobtn nb-evtcard\" aria-haspopup=\"dialog\" popovertarget=\"nb-info-3\"><picture><source media=\"(max-width:767px)\" srcset=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/04-mobile.jpg\"><img src=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/04-pc.jpg\" alt=\"늘봄 건강퀴즈. 10분 동안 얼마나 모을 수 있을까요? 300P 적립 예시와 참여 방법 보기\"></picture></button>\n<section class=\"nb-info nb-eventpane\" id=\"nb-info-3\" aria-labelledby=\"nb-title-3\" popover=\"auto\" role=\"dialog\"><button type=\"button\" class=\"nb-closex\" aria-label=\"안내 닫기\" popovertarget=\"nb-info-3\" popovertargetaction=\"hide\" autofocus>×</button><span class=\"nb-name\">늘봄 건강퀴즈 · 참여 예시</span><strong class=\"nb-ttl\" id=\"nb-title-3\">이렇게 보낸 10분, <span class=\"nb-em\">300P</span></strong>\n <div class=\"nb-when\">건강퀴즈도 풀고 경험도 나누면서<br>포인트를 모으는 한 가지 예시예요.</div>\n <div class=\"nb-sum\"><div class=\"nb-item\"><span>오늘 첫 출석</span><b>+100P</b><small>30초 · 오늘 처음 방문하면 하루 한 번</small></div><div class=\"nb-item\"><span>건강퀴즈 6문제</span><b>+70P</b><small>4분 30초 · 정답 5개 × 15P − 오답 1개 × 5P</small></div><div class=\"nb-item\"><span>건강 이야기 읽고 댓글 쓰기</span><b>+30P</b><small>2분 · 해당 게시글에 남긴 내 첫 댓글</small></div><div class=\"nb-item\"><span>내 경험을 담은 글 쓰기</span><b>+100P</b><small>3분 · 본문 50자 이상</small></div></div>\n <div class=\"nb-notes\">시간과 적립액은 가상의 참여 예시예요. 정답 수와 참여 조건에 따라 달라져요.</div>\n <div class=\"nb-notes\"><b>늘봄몰에서 쓰려면</b><br>전환 대상 5,000P부터 1P당 1원이에요. 퀴즈 홈에서 ‘포인트 전환’을 누르고 늘봄몰에 로그인한 뒤 금액을 확인해 주세요.</div><a href=\"https://neulbomfood.github.io/nuelbomfood/?utm_source=neulbommall&amp;utm_medium=banner&amp;utm_campaign=healthquiz&amp;utm_content=event\" class=\"nb-visit\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"늘봄 건강퀴즈 홈 둘러보기, 새 창\">늘봄 건강퀴즈 홈 둘러보기 ↗</a><button class=\"nb-back\" type=\"button\" popovertarget=\"nb-info-3\" popovertargetaction=\"hide\">쇼핑 계속하기</button></section>","<button type=\"button\" class=\"nb-promobtn nb-product\" aria-haspopup=\"dialog\" popovertarget=\"nb-info-4\"><picture><img src=\"https://neulbomfood.github.io/nuelbomfood/assets/mall-benefits/05-product.jpg\" alt=\"늘봄 건강퀴즈. 퀴즈로 모은 포인트, 쇼핑에 써요. 혜택 보기\"></picture></button>\n<section class=\"nb-info nb-eventpane\" id=\"nb-info-4\" aria-labelledby=\"nb-title-4\" popover=\"auto\" role=\"dialog\"><button type=\"button\" class=\"nb-closex\" aria-label=\"안내 닫기\" popovertarget=\"nb-info-4\" popovertargetaction=\"hide\" autofocus>×</button><span class=\"nb-name\">늘봄 건강퀴즈 · 참여 예시</span><strong class=\"nb-ttl\" id=\"nb-title-4\">이렇게 보낸 10분, <span class=\"nb-em\">300P</span></strong>\n <div class=\"nb-when\">건강퀴즈도 풀고 경험도 나누면서<br>포인트를 모으는 한 가지 예시예요.</div>\n <div class=\"nb-sum\"><div class=\"nb-item\"><span>오늘 첫 출석</span><b>+100P</b><small>30초 · 오늘 처음 방문하면 하루 한 번</small></div><div class=\"nb-item\"><span>건강퀴즈 6문제</span><b>+70P</b><small>4분 30초 · 정답 5개 × 15P − 오답 1개 × 5P</small></div><div class=\"nb-item\"><span>건강 이야기 읽고 댓글 쓰기</span><b>+30P</b><small>2분 · 해당 게시글에 남긴 내 첫 댓글</small></div><div class=\"nb-item\"><span>내 경험을 담은 글 쓰기</span><b>+100P</b><small>3분 · 본문 50자 이상</small></div></div>\n <div class=\"nb-notes\">시간과 적립액은 가상의 참여 예시예요. 정답 수와 참여 조건에 따라 달라져요.</div>\n <div class=\"nb-notes\"><b>늘봄몰에서 쓰려면</b><br>전환 대상 5,000P부터 1P당 1원이에요. 퀴즈 홈에서 ‘포인트 전환’을 누르고 늘봄몰에 로그인한 뒤 금액을 확인해 주세요.</div><a href=\"https://neulbomfood.github.io/nuelbomfood/?utm_source=neulbommall&amp;utm_medium=banner&amp;utm_campaign=healthquiz&amp;utm_content=detail\" class=\"nb-visit\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"늘봄 건강퀴즈 홈 둘러보기, 새 창\">늘봄 건강퀴즈 홈 둘러보기 ↗</a><button class=\"nb-back\" type=\"button\" popovertarget=\"nb-info-4\" popovertargetaction=\"hide\">쇼핑 계속하기</button></section>"];
  var style = document.createElement('style');
  style.id = 'nb-shop-benefits';
  style.textContent = css;
  document.head.appendChild(style);
  function promo(i) {
    var box = document.createElement('div');
    box.innerHTML = slots[i];
    var trigger = box.querySelector('button'), sheet = box.querySelector('.nb-info');
    trigger.dataset.nbBanner = String(i + 1);
    var image = trigger.querySelector('img');
    image.referrerPolicy = 'no-referrer';
    if (i === 0) image.fetchPriority='high';
    else if (i===2) image.loading='lazy';
    document.body.appendChild(sheet);
    if (!('showPopover' in sheet)) {
      sheet.classList.add('nb-fallback');
      var close = function () { sheet.classList.remove('nb-open'); trigger.focus({preventScroll:true}); };
      trigger.addEventListener('click',function(){sheet.classList.add('nb-open'); sheet.querySelector('button').focus({preventScroll:true});});
      sheet.querySelectorAll('button').forEach(function (e) {e.addEventListener('click',close);});
      sheet.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
    }
    return trigger;
  }
  function removable(ctrl,container) {
    var img = ctrl.querySelector('img');
    function failed() {
      if (img.naturalWidth===0) container.remove();
    }
    img.addEventListener('error',failed);
    if(img.complete && img.currentSrc && !img.naturalWidth) failed();
  }
  // A native slide before Cafe24 starts its carousel. If it is already running,
  // add a dismissible introductory frame without rebuilding the shop's slider.
  function mainBanner() {
    var list = document.querySelector('#contents .xans-smart-banner-admin-RES00004 ul.smart-banner-bxslider');
    if (!list || !list.children.length || !document.body) return;
    var wrapper = list.closest('.smart-banner-wrapper');
    if (!wrapper || document.getElementById('nb-info-0')) return;
    var btn=promo(0);
    if (!list.closest('.bx-viewport') && !wrapper.querySelector('.bx-controls') && document.readyState!=='complete') {
      var item = document.createElement('li');
      item.appendChild(btn);
      list.insertBefore(item,list.firstChild);
      return;
    }
    var host = wrapper.querySelector('.smart-banner-bx-wrapper');
    var pager = wrapper.querySelector('.bx-pager');
    if (!host || !pager) return;
    var region=document.createElement('div'),dot=document.createElement('button');
    region.className='nb-intro';
    region.appendChild(btn);
    dot.type='button';
    dot.className='nb-pager';
    dot.setAttribute('aria-label','건강퀴즈 혜택 배너 보기');
    var timer,visible=false,down=0,dragged=false;
    var viewport = host.querySelector('.bx-viewport');
    if(!viewport || viewport.hasAttribute('inert')) return;
    var end=function(){
      clearTimeout(timer);
      if(!visible)return;
      visible=false;
      host.classList.remove('nb-intro-on');
      viewport.removeAttribute('inert');
      dot.setAttribute('aria-pressed','false');
    };
    var startTimer=function(){
      clearTimeout(timer);
      timer=setTimeout(end,Number(wrapper.dataset.pause)||4000);
    };
    function begin(){
      if(btn.querySelector('img').naturalWidth<1)return;
      visible=true;
      viewport.setAttribute('inert','');
      host.classList.add('nb-intro-on');
      dot.setAttribute('aria-pressed','true');
      startTimer();
    }
    function ready(){
      if(!host.isConnected || dot.isConnected)return;
      pager.prepend(dot);
      dot.addEventListener('click',function(){visible?end():begin();});
      host.querySelectorAll('.bx-pager-link,.bx-next,.bx-prev').forEach(function(c){c.addEventListener('click',end);});
      region.addEventListener('pointerdown',function(e){down=e.clientX;dragged=false;clearTimeout(timer);});
      region.addEventListener('pointerup',function(e){
        dragged=Math.abs(e.clientX-down)>35;
        if(dragged)end();else startTimer();
      });
      region.addEventListener('pointercancel',startTimer);
      region.addEventListener('click',function(e){if(dragged){e.preventDefault();dragged=false;}},true);
      region.addEventListener('mouseenter',function(){clearTimeout(timer);});
      region.addEventListener('mouseleave',startTimer);
      region.addEventListener('focusin',function(){clearTimeout(timer);});
      region.addEventListener('focusout',startTimer);
      if(performance.now()<4200 && !host.contains(document.activeElement) && scrollY<180)begin();
    }
    var picture=btn.querySelector('img');
    picture.addEventListener('load',ready,{once:true});
    host.classList.add('nb-intro-host');
    host.appendChild(region);
    if(picture.complete&&picture.naturalWidth)ready();
  }
  function mount(){
    if(eventPage){
      var group=document.querySelector('.nb_evt_cts .nb_evt:not(.nb_evt_end)'),first=group&&group.querySelector('a');
      if(!first)return;
      var block=document.createElement('div'), entry=promo(3);
      block.className='nb-event-slot';block.appendChild(entry);first.before(block);removable(entry,block);
    } else if (role==='PRODUCT_DETAIL'){
      var area=document.querySelector('.xans-product-detail .infoArea .xans-product-detaildesign');
      if (!area)return;
      var summary=Array.from(area.querySelectorAll('tr')).find(function(r){var th=r.querySelector('th');return th&&th.textContent.replace(/\s/g,'').startsWith('상품요약정보');});
      var benefit=promo(4);
      if(summary){
        var row=document.createElement('tr'),cell=document.createElement('td');
        cell.colSpan=2;cell.className='nb-product-slot';cell.appendChild(benefit);
        row.appendChild(cell);summary.after(row);removable(benefit,row);
      }else{
        var alt=document.createElement('div');alt.className='nb-product-slot';alt.appendChild(benefit);area.after(alt);removable(benefit,alt);
      }
    } else if(role==='MAIN'){
      mainBanner();
      var popular=document.querySelector('section.main_product_category #tabContent1 ul.prdList');
      if(popular&&popular.children.length>=4){
        var li=document.createElement('li'),mid=promo(1);
        li.className='nb-best-slot';li.appendChild(mid);popular.children[3].after(li);removable(mid,li);
      }
      var all=document.querySelector('section.main_product_list');
      if(all){
        var foot=document.createElement('div'),last=promo(2);
        foot.className='nb-bottom-slot';foot.appendChild(last);all.before(foot);removable(last,foot);
      }
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
