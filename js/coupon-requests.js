export const COUPON_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSf79U4uayn49L_SMV3KgjnAp8vlP7gx-XJ-v6AnBxveqlIPxg/viewform?usp=dialog';

// Reopening a form is a plain link: it never calls the point or request services.
export function installCouponRequests(target, { db, collection, doc, query, where,
  getDocs }) {
  const document = target.document;
  const storage = target.localStorage;
  const userId = target.getUserId();
  const cacheKey = `neulbom_coupon_requests_${userId}`;
  let requests = [];
  let refreshing = null;
  let revision = 0;
  let busy = false;
  let cached = true;

  const balance = () => Math.max(0, Number(storage.getItem('points')) || 0);
  const notify = (text, kind) => target.showSalonToast?.(text, kind);
  const valid = row => row && row.userId === userId && typeof row.id === 'string'
    && Number.isFinite(row.points) && row.points >= 5000 && row.status === 'pending';
  function saveCache() {
    try { storage.setItem(cacheKey, JSON.stringify(requests)); }
    catch { /* The server remains the source for request history. */ }
  }
  function setBusy(value) {
    busy = value;
    target.couponRequestBusy = value;
    ['exchange-button', 'community-exchange'].forEach(id => {
      const button = document.getElementById(id);
      if (button) {
        button.disabled = value || balance() < 5000;
        button.setAttribute('aria-busy', String(value));
      }
    });
  }
  function render() {
    document.querySelectorAll('[data-coupon-requests]').forEach(host => {
      host.replaceChildren();
      host.hidden = !requests.length;
      if (!requests.length) return;
      const latest = requests[0];
      const title = document.createElement('strong');
      title.className = 'coupon-request-title';
      title.textContent = `신청 포인트 · ${latest.points.toLocaleString('ko-KR')}P`;
      host.append(title);
      if (latest.requestedAtMs) {
        const date = document.createElement('span');
        date.className = 'coupon-request-date';
        date.textContent = `${new Date(latest.requestedAtMs).toLocaleDateString('ko-KR')} 신청`;
        host.append(date);
      }
      const link = document.createElement('a');
      link.className = 'coupon-request-reopen';
      link.href = COUPON_FORM_URL;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = '신청서 다시 열기 ↗';
      host.append(link);
      const help = document.createElement('p');
      help.className = 'coupon-request-help';
      help.textContent = '작성 중에 닫았다면 여기서 다시 열 수 있어요. 이미 제출했다면 추가로 할 일은 없어요.';
      host.append(help);
      if (cached) {
        const notice = document.createElement('p');
        notice.className = 'coupon-request-cache';
        notice.textContent = '최근 저장된 신청 내역이에요.';
        host.append(notice);
      }
    });
  }
  async function refresh() {
    if (refreshing) return refreshing;
    const startedAt = revision;
    refreshing = (async () => {
      try {
        const snapshot = await getDocs(query(collection(db, 'exchangeRequests'), where('userId', '==', userId)));
        // A response started before a new request must not hide that request.
        if (startedAt !== revision || snapshot.metadata?.fromCache) return;
        requests = snapshot.docs.map(item => {
          const data = item.data();
          return { id: item.id, userId: data.userId, points: Number(data.points), status: data.status,
            requestedAtMs: data.requestedAt?.toMillis?.() || data.createdAt?.toMillis?.() || 0 };
        }).filter(valid).sort((a, b) => b.requestedAtMs - a.requestedAtMs);
        cached = false;
        saveCache();
        render();
      } catch (error) {
        cached = true;
        render();
        console.warn('쿠폰 신청 내역을 새로 불러오지 못했습니다.', error);
      } finally { refreshing = null; }
    })();
    return refreshing;
  }
  function choose(state) {
    const dialog = document.createElement('dialog');
    dialog.className = 'wallet-choice';
    dialog.setAttribute('aria-labelledby','wallet-choice-title');
    const fmt = n => n.toLocaleString('ko-KR');
    const available = state.enabled && state.eligible >= 5000 && state.eligible <= 1000000;
    const detail = state.legacy > 0
      ? '기존 적립분 등 ' + fmt(state.legacy) + 'P는 쿠폰으로만 사용할 수 있어요.'
      : '전환을 확정하기 전에는 포인트가 차감되지 않아요.';
    const reason = !state.enabled ? '지금은 쿠폰 신청만 가능해요.'
      : state.eligible > 1000000 ? '100만P가 넘으면 쿠폰으로 신청해 주세요.'
      : '자동 전환까지 ' + fmt(Math.max(0,5000-state.eligible)) + 'P 남았어요.';
    dialog.innerHTML = `
      <form method="dialog">
        <header><strong id="wallet-choice-title">포인트 전환</strong>
          <button value="cancel" aria-label="닫기" autofocus>×</button></header>
        <div class="wallet-step">
          <span>자동 전환 대상 포인트</span>
          <b>${fmt(state.eligible)}P</b>
          <p>1P = 1원 · 자동 전환은 5,000P부터</p>
        </div>
        <p>${detail}</p>
        ${available ? `
          <p>늘봄몰 로그인 후 금액을 확인하고 확정하면 자동 적립돼요. 처음 전환한 회원과 이 기기의 퀴즈 계정이 서로 연결됩니다.</p>
          <p class="wallet-privacy">본인 확인과 중복 지급 방지를 위해 늘봄몰 회원 아이디와 전환 내역을 저장해요. <a href="privacy.html" target="_blank" rel="noopener">자세히 보기</a></p>
          <button class="wallet-primary" value="member">늘봄몰 로그인하고 ${fmt(state.eligible)}P 전환</button>
        ` : `<p><strong>${reason}</strong></p>`}
        <button class="${available ? 'wallet-secondary' : 'wallet-primary'}" value="coupon">전액 ${fmt(state.points)}P 쿠폰 신청</button>
        <small>쿠폰은 신청서 작성 후 확인을 거쳐 발급돼요.</small>
      </form>`;
    return new Promise(resolve => {
      dialog.addEventListener('close', () => {
        const value = dialog.returnValue;
        dialog.remove();
        resolve(value);
      }, {once:true});
      document.body.append(dialog);
      dialog.showModal();
    });
  }
  async function createRequest() {
    // Read shared storage after acquiring the lock, including changes from another tab.
    const points = balance();
    if (points < 5000) {
      notify('5,000P부터 전환할 수 있어요.', 'warning');
      return;
    }
    if (target.navigator?.onLine === false) {
      notify('인터넷 연결을 확인한 뒤 신청해주세요.', 'warning');
      return;
    }
    if (!await target.pointsManager.flushPending()) {
      notify('포인트를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.', 'warning');
      return;
    }
    const state = target.pointsPersistence.snapshot();
    if (!state || state.points !== points) {
      notify('잔액이 바뀌었어요. 확인 후 다시 선택해 주세요.', 'warning');
      return;
    }
    if (state.hold) {
      notify('이미 신청한 적립금을 확인 중이에요.', 'warning');
      return;
    }
    const choice = await choose(state);
    if (choice === 'member') {
      try { target.pointsPersistence.start(); }
      catch { notify('잔액을 다시 확인하고 전환해 주세요.', 'warning'); }
      return;
    }
    if (choice !== 'coupon') return;
    if (!target.confirm(`보유한 ${points.toLocaleString('ko-KR')}P 전액으로 할인쿠폰을 신청할까요?\n신청 포인트는 차감되며, 구글폼에는 신청한 ${points.toLocaleString('ko-KR')}P를 입력해주세요.`)) return;
    let formWindow = null;
    let reference;
    try {
      // Reserve the window while the click still has user activation. A blocked
      // or closed popup is recoverable through the permanent reopen link.
      try {
        formWindow = target.open('about:blank', '_blank');
        if (formWindow) formWindow.opener = null;
      } catch { /* Fall back to this tab after saving. */ }
      if (target.pointsManager?.flushPending && !await target.pointsManager.flushPending()) {
        throw new Error('Point synchronization is still pending');
      }
      reference = doc(collection(db, 'exchangeRequests'));
      await target.pointsPersistence.coupon(reference.id, points);
    } catch (error) {
      try { if (formWindow && !formWindow.closed) formWindow.close(); } catch { /* Already closed. */ }
      console.error('할인쿠폰 신청 오류:', error);
      await target.pointsManager.flushPending();
      await refresh();
      notify('신청 결과를 확인해주세요. 저장된 신청서는 다시 열 수 있어요.', 'warning');
      return;
    }
    revision += 1;
    requests.unshift({ id: reference.id, userId, points, status: 'pending', requestedAtMs: Date.now() });
    cached = false;
    saveCache();
    render();
    const guide = document.getElementById('home-points-guide');
    if (guide) guide.open = false;
    notify('쿠폰 신청을 저장했어요. 열린 신청서를 작성해주세요.', 'success');
    try {
      if (formWindow && !formWindow.closed) {
        formWindow.location.replace(COUPON_FORM_URL);
        return;
      }
    } catch { /* The browser may have closed or detached the popup. */ }
    target.location.assign(COUPON_FORM_URL);
  }
  target.requestExchange = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (target.navigator?.locks) {
        await target.navigator.locks.request(`neulbom-coupon-${userId}`, { ifAvailable: true }, async lock => {
          if (lock) await createRequest();
          else notify('다른 창에서 쿠폰 신청을 저장하고 있어요.', 'warning');
        });
      } else await createRequest();
    } finally { setBusy(false); }
  };
  try {
    const saved = JSON.parse(storage.getItem(cacheKey));
    if (Array.isArray(saved)) requests = saved.filter(valid);
  } catch { /* Ignore malformed or unavailable browser storage. */ }
  render();
  void refresh();
  target.addEventListener('focus', refresh);
  target.addEventListener('online', refresh);
  target.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
  target.addEventListener('storage', event => {
    if (event.key === cacheKey) {
      try { requests = (JSON.parse(event.newValue) || []).filter(valid); } catch { requests = []; }
      cached = true;
      render();
      void refresh();
    }
    if (event.key === 'points') {
      if (target.pointsManager) {
        target.pointsManager.currentPoints = balance();
        target.pointsManager.updateAllDisplays();
      }
      setBusy(busy);
    }
  });
  if (target.location.hash === '#coupon-request') {
    target.history.replaceState(target.history.state, '', target.location.pathname + target.location.search);
    void target.pointsManager.flushPending().then(ok => {
      if (ok && balance() >= 5000) return target.requestExchange();
      notify(ok ? '5,000P부터 전환할 수 있어요.' : '인터넷 연결 후 홈에서 포인트 전환을 선택해 주세요.', 'warning');
    });
  }
  return { refresh };
}
