// The dashboard only reads existing state. Reward actions stay in their original controllers.
(() => {
  'use strict';
  const home = document.querySelector('.home-dashboard');
  if (!home) return;
  const el = selector => home.querySelector(selector);
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const json = key => { try { return JSON.parse(read(key)) || {}; } catch { return {}; } };
  const format = new Intl.NumberFormat('ko-KR');
  const balance = el('#points');
  const meter = el('#home-progress');
  const guide = el('#home-points-guide');
  const storyCard = el('#pick-story');
  // Rotate published community polls without loading the whole community on each visit.
  const polls = [
    ["neulbom-debate-20261117-01","종합비타민, 건강한 사람에게도 질병 예방 효과가 있을까?"],
    ["neulbom-debate-20261117-02","비타민 C 메가도스, 감기에 효과가 있을까?"],
    ["neulbom-debate-20261117-03","비만, 생활습관을 바꾸는 것만으로 충분할까?"],
    ["neulbom-debate-20261117-04","비만 치료약, 장기적인 체중 관리에 도움이 될까?"],
    ["neulbom-debate-20261117-05","암, 유전과 생활습관 중 무엇의 영향이 클까?"],
    ["neulbom-debate-20261117-06","제로음료, 체중 관리에 도움이 될까?"],
    ["neulbom-debate-20261117-07","간헐적 단식, 매일 조금씩 덜 먹는 것보다 효과적일까?"],
    ["neulbom-debate-20261117-08","아침을 먹어야 체중 관리에 도움이 될까?"],
    ["neulbom-debate-20261117-09","탄수화물을 줄이면 살이 더 잘 빠질까?"],
    ["neulbom-debate-20261117-10","유산균을 먹으면 변비가 좋아질까?"]
  ];
  const cover = storyCard.querySelector('img');
  cover.addEventListener('error', () => { cover.hidden = true; });
  const stories = window.HomeQuiz?.mixedOrder(window.NEULBOM_HEALTH_STORIES || [], s => s.id) || [];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let previousBalance, previousSlot, midnightTimer;

  function animate(node, frames, duration) {
    if (!reduced.matches && !home.classList.contains('calm')) {
      node.animate?.(frames, {duration, easing:'ease-out'});
    }
  }
  function updateProgress() {
    const points = Number(balance.textContent.replace(/,/g, '')) || 0;
    meter.value = Math.max(0, Math.min(points, meter.max));
    el('.wallet-balance').classList.toggle('long', points >= 100000);
    el('.home-wallet').classList.toggle('ready', points >= meter.max);
    el('#home-progress-label').textContent = points >= meter.max
      ? '할인쿠폰을 신청할 수 있어요'
      : '쿠폰까지 ' + format.format(meter.max - points) + 'P 남았어요';
    if (points > previousBalance) {
      animate(balance, [{transform:'none'},{transform:'translateY(-4px) scale(1.06)'},{transform:'none'}], 450);
    }
    previousBalance = points;
  }
  el('#home-guide-open').addEventListener('click', () => {
    guide.open = true;
    guide.querySelector('summary').focus({preventScroll:true});
    guide.scrollIntoView({block:'start',behavior:reduced.matches || home.classList.contains('calm') ? 'instant' : 'smooth'});
  });
  el('#home-vote').addEventListener('click', () => el('#home-featured-debate').click());
  new MutationObserver(updateProgress).observe(balance, {childList:true, subtree:true, characterData:true});

  function updateToday() {
    home.classList.toggle('calm', json('neulbom_quiz_effects_v1').reduce === true);
    updateProgress();
    const now = new Date();
    const attendance = el('#home-attendance');
    if (read('lastVisitDate') === now.toISOString().slice(0,10)) {
      if (!attendance.textContent) attendance.textContent = '오늘 출석 완료';
    } else if (attendance.textContent === '오늘 출석 완료') attendance.textContent = '';
    if (!window.HomeQuiz) return;
    const day = window.HomeQuiz.day();
    const date = el('#discover-date');
    date.dateTime = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Seoul' }).format(now);
    date.textContent = new Intl.DateTimeFormat('ko-KR', { month:'long', day:'numeric', weekday:'short', timeZone:'Asia/Seoul' }).format(now);
    const pick = window.HomeQuiz.today();
    if (pick.slot !== previousSlot) {
      el('#home-quiz-title').textContent = pick.title;
      el('#home-quiz-link').href = 'quiz.html?from=home&pick=' + pick.slot;
      if (window.QuizArt) {
        window.QuizArt.draw({question:pick.title, correct:'', wrong:[]}, el('#pick-quiz'));
        animate(el('.nb-illus'), [{transform:'scale(.88) rotate(-5deg)'},{transform:'none'}], 400);
      } else el('.nb-illus').style.display = 'none';
      el('#nb-topic').textContent = pick.label;
      previousSlot = pick.slot;
    }
    const record = json('neulbom_quiz_record_v1_' + (read('userId') || ''));
    const played = record.day === day && Number.isSafeInteger(record.daily) && record.daily > 0;
    el('#home-play-label').textContent = played ? '이어 풀기' : '퀴즈 풀기';
    el('.quiz-record').hidden = !played;
    el('.quiz-record').textContent = played ? '오늘 ' + format.format(record.daily) + '문제 풀었어요' +
      (Number.isSafeInteger(record.best) && record.best > 0 ? '  ·  최고 ' + format.format(record.best) + '연속 정답' : '') : '';
    const [pollId, headline] = polls[day % polls.length];
    el('#home-featured-debate').href = '#habit-salon/post/' + pollId;
    el('#pick-poll h3').textContent = headline;
    if (stories.length) {
      const story = stories[day % stories.length];
      storyCard.querySelector('h3').textContent = story.title;
      if (cover.getAttribute('src') !== story.cover) {
        cover.hidden = false;
        cover.src = story.cover;
      }
      storyCard.querySelector('a').href = '#health-story/post/' + encodeURIComponent(story.id);
      storyCard.querySelector('.discover-action-label').textContent = story.kind === 'reel' ? '영상 보기' : '이야기 읽기';
    } else storyCard.hidden = true;
    clearTimeout(midnightTimer);
    const tomorrow = (day + 1) * 86400000 - 9 * 3600000;
    midnightTimer = setTimeout(updateToday, Math.max(1, tomorrow - Date.now()));
  }
  updateToday();
  window.addEventListener('pageshow', updateToday);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'neulbomHomeQuizCompletedSlot' || event.key.startsWith('neulbom_quiz_')) updateToday();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateToday(); });

  // Preview is opt-in until the merchant authorizes installation. Never interrupt the current shop link.
  async function previewStore() {
    const response = await fetch('https://asia-northeast3-neulbom-healt-quiz.cloudfunctions.net/cafe24Catalog',
      { credentials:'omit', redirect:'error', referrerPolicy:'no-referrer' });
    if (!response.ok) return;
    const result = await response.json();
    if (!Array.isArray(result?.products)) return;
    const stock = el('.nb-stock');
    for (const item of result.products) {
      if (!Number.isSafeInteger(item?.id) || item.id < 1 || typeof item.name !== 'string' ||
        !Number.isSafeInteger(item.price) || item.price < 0 || typeof item.soldOut !== 'boolean') continue;
      const link = document.createElement('a');
      link.href = 'https://bj0277.cafe24.com/product/detail.html?product_no=' + item.id;
      link.rel = 'noopener noreferrer';
      if (item.image && /^https:\/\/(?:[a-z0-9-]+\.)*cafe24(?:img|cdn|shop)?\.com\//i.test(item.image)) {
        const photo = document.createElement('img');
        photo.alt = '';
        photo.loading = 'lazy';
        photo.src = item.image;
        link.append(photo);
      }
      const name = document.createElement('span'), price = document.createElement('strong');
      name.textContent = item.name;
      price.textContent = item.soldOut ? '품절' : format.format(item.price) + '원';
      link.append(name,price);
      stock.append(link);
    }
    if (!stock.childElementCount) return;
    el('#home-market').hidden = false;
    el('#home-mall').addEventListener('click', e => {
      e.preventDefault();
      el('#home-market').scrollIntoView({block:'start'});
    });
  }
  if (new URLSearchParams(location.search).get('mall') === 'preview') previewStore().catch(() => {});
})();
