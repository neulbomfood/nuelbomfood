(() => {
  const home = document.querySelector('.home-dashboard');
  const tabs = [...home.querySelectorAll('.discover-tabs button')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
  let selected = 0;
  function select(index, focus = false) {
    selected = index;
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === index));
      tab.tabIndex = i === index ? 0 : -1;
      panels[i].hidden = i !== index;
    });
    if (focus) tabs[index].focus({ preventScroll: true });
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
    tab.addEventListener('keydown', event => {
      const targets = { Home: 0, End: tabs.length - 1, ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length };
      if (!(event.key in targets)) return;
      event.preventDefault();
      select(targets[event.key], true);
    });
  });
  let touch;
  const discover = home.querySelector('.discover');
  discover.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && event.target.closest('.discover-card') ? event.touches[0] : null;
  }, { passive: true });
  discover.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  discover.addEventListener('touchend', event => {
    if (!touch) return;
    const end = event.changedTouches[0];
    const dx = end.clientX - touch.clientX;
    const dy = end.clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    select(Math.max(0, Math.min(tabs.length - 1, selected + (dx < 0 ? 1 : -1))));
  }, { passive: true });

  const balance = home.querySelector('#points');
  const meter = home.querySelector('#home-progress');
  const status = home.querySelector('#home-progress-label');
  const format = new Intl.NumberFormat('ko-KR');
  function updateProgress() {
    const points = Number(balance.textContent.replace(/,/g, '')) || 0;
    meter.value = Math.max(0, Math.min(points, meter.max));
    status.textContent = points >= meter.max
      ? '할인쿠폰을 신청할 수 있어요'
      : '쿠폰까지 ' + format.format(meter.max - points) + 'P 남았어요';
  }
  new MutationObserver(updateProgress).observe(balance, { childList: true, subtree: true, characterData: true });
  updateProgress();

  function updateToday() {
    const now = new Date();
    const date = home.querySelector('#discover-date');
    date.dateTime = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(now);
    date.textContent = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'Asia/Seoul' }).format(now);
    const question = window.HomeQuiz.today();
    home.querySelector('#home-quiz-title').textContent = question || '다음 건강퀴즈에 도전해 볼까요?';
    home.querySelector('#home-quiz-link').href = question ? 'quiz.html?from=home' : 'quiz.html';
    home.querySelector('#pick-quiz .discover-kind').textContent = question ? '오늘의 한 문제' : '건강퀴즈 이어 풀기';
  }
  updateToday();
  window.addEventListener('pageshow', updateToday);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) updateToday(); });
})();
