// The dashboard only reads existing state. Reward actions stay in their original controllers.
(() => {
  'use strict';
  const home = document.querySelector('.home-dashboard');
  if (!home) return;
  const el = selector => home.querySelector(selector);
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const json = key => { try { return JSON.parse(read(key)) || {}; } catch { return {}; } };
  const guide = el('#home-points-guide');
  const storyCard = el('#pick-story');
  // Rotate featured surveys without fetching posts on the home screen.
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
  const fmt = amount => (amount > 0 ? '+' : '') + amount.toLocaleString('ko-KR') + 'P';
  const categories = new Map([
    ['visit','출석'], ['quiz','건강퀴즈'], ['community_poll','건강 설문'], ['comment','댓글'],
    ['post','글쓰기'], ['share','카카오톡 공유'], ['video','영상'], ['question_answer','질문 답변'],
    ['habit_salon','커뮤니티'], ['food_game','푸드 게임']
  ]);
  let dbApi, listeningDay, stop, midnightTimer;
  let voted = new Set();
  function survey(day) {
    const first = day % polls.length;
    const uid = read('userId');
    const choices = polls.slice(first).concat(polls.slice(0,first));
    const pick = choices.find(([id]) => !voted.has(id) && !read('neulbom_point_action_'+uid+'_community_poll_'+id));
    const [id,title] = pick || choices[0];
    const row = el('#home-featured-debate');
    row.href = '#health-survey/' + id;
    el('#goal-poll-title').textContent = title;
    row.classList.toggle('done', !pick);
    row.querySelector('.mission-reward').textContent = pick ? '+30P' : '완료';
  }
  const details = el('#activity-details');
  function note(text) {
    const line = document.createElement('p');
    line.textContent = text;
    details.append(line);
  }
  function entry(label, text) {
    const row = document.createElement('div');
    row.className = 'activity-entry';
    const number = document.createElement('strong');
    number.textContent = text;
    row.append(label, number);
    details.append(row);
  }
  function renderActivity(totals) {
    const sum = totals && [...totals.values()].reduce((a,b) => a+b, 0);
    el('#activity-sum').textContent = totals ? fmt(sum) : '적립 내역';
    details.replaceChildren();
    if (!totals) note('오늘의 적립 내역을 확인 중이에요.');
    else {
      for (const [key,label] of categories) {
        if (totals.has(key)) entry(label,fmt(totals.get(key)));
      }
      entry('오늘의 활동 합계',fmt(sum));
      note('오늘 0시부터 이 기기에서 기록한 포인트예요. 퀴즈 오답은 차감하고, 적립금 전환은 제외해요.');
    }
    const visit = totals?.get('visit') || 0;
    const today = new Date().toISOString().slice(0,10);
    const checked = read('lastVisitDate') === today;
    const row = el('#goal-visit');
    row.classList.toggle('done',checked);
    row.querySelector('.mission-reward').textContent = checked ? '완료' : '+100P';
    el('#home-attendance').textContent = checked ? (visit ? '100P 받았어요' : '오늘 출석 완료') : '하루 한 번 자동 적립';
    note('출석은 오전 9시에 새로 시작해요. 적립 내역이 반영되기까지 시간이 걸릴 수 있어요.');
  }
  function failed() {
    renderActivity(null);
    details.firstChild.textContent = '오늘의 내역을 불러오지 못했어요. 잠시 후 다시 확인해 주세요.';
    listeningDay = null;
  }
  function startDay(day) {
    stop?.();
    stop = undefined;
    listeningDay = day;
    voted.clear();
    renderActivity(null);
    const {db,collection,query,where,orderBy,onSnapshot} = dbApi;
    const from = day * 86400000 - 9 * 3600000;
    try {
      const events = query(collection(db,'pointsHistory'),
        where('userId','==',window.pointsManager.userId()),
        where('timestamp','>=',new Date(from)),where('timestamp','<',new Date(from+86400000)),
        orderBy('timestamp','desc'));
      stop = onSnapshot(events,{includeMetadataChanges:true},snap => {
        if (day !== listeningDay || (snap.metadata?.fromCache && !snap.docs.length)) return;
        const totals = new Map();
        voted.clear();
        for (const doc of snap.docs) {
          const {source,points,actionId,action} = doc.data();
          if (!categories.has(source) || !Number.isSafeInteger(points) || action === 'sync') continue;
          totals.set(source,(totals.get(source)||0)+points);
          if (source === 'community_poll' && actionId) voted.add(actionId.replace(/^community_poll_/,''));
        }
        renderActivity(totals);
        survey(day);
      }, failed);
    } catch { failed(); }
  }
  window.NeulbomActivity = {
    listen(api) { dbApi = api; updateToday(); }
  };
  function showGuide() {
    guide.open = true;
    guide.querySelector('summary').focus({preventScroll:true});
    guide.scrollIntoView({block:'start',behavior:motion()});
  }
  function motion() {
    return matchMedia('(prefers-reduced-motion: reduce)').matches || home.classList.contains('calm') ? 'instant' : 'smooth';
  }
  const dialog = el('#activity-dialog');
  el('#home-guide-open').onclick = showGuide;
  el('#activity-guide').onclick = () => { dialog.close(); showGuide(); };
  el('#goal-top').onclick = () => window.scrollTo({top:0,behavior:motion()});
  for (const id of ['#activity-today','#goal-balance','#goal-visit']) {
    el(id).onclick = () => {
      if (listeningDay == null && dbApi) updateToday();
      dialog.showModal();
    };
  }
  renderActivity(null);
  function updateToday() {
    home.classList.toggle('calm', json('neulbom_quiz_effects_v1').reduce === true);
    const now = new Date();
    if (!window.HomeQuiz) return;
    const day = window.HomeQuiz.day();
    const date = el('#discover-date');
    date.dateTime = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Seoul' }).format(now);
    date.textContent = new Intl.DateTimeFormat('ko-KR', { month:'long', day:'numeric', weekday:'short', timeZone:'Asia/Seoul' }).format(now);
    const pick = window.HomeQuiz.today();
    el('#home-quiz-title').textContent = pick.title;
    el('#home-quiz-link').href = 'quiz.html?from=home&pick=' + pick.slot;
    const record = json('neulbom_quiz_record_v1_' + (read('userId') || ''));
    const played = record.day === day && Number.isSafeInteger(record.daily) && record.daily > 0;
    el('#home-play-label').textContent = played ? '이어서' : '풀기';
    survey(day);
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
    if (dbApi && day !== listeningDay) startDay(day);
    clearTimeout(midnightTimer);
    const tomorrow = (day + 1) * 86400000 - 9 * 3600000;
    midnightTimer = setTimeout(updateToday, Math.max(1, tomorrow - Date.now()));
  }
  new MutationObserver(() => {
    if (document.getElementById('main-section').style.display !== 'none') updateToday();
  }).observe(document.getElementById('main-section'),{attributes:true,attributeFilter:['style']});
  updateToday();
  window.addEventListener('pageshow', updateToday);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === 'neulbomHomeQuizCompletedSlot' || event.key.startsWith('neulbom_quiz_')) updateToday();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateToday(); });

})();
