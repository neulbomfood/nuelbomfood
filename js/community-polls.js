(() => {
  const labels = {agree: '찬성', disagree: '반대', unsure: '잘 모르겠어요'};
  const options = Object.keys(labels);
  const isPoll = post => post?.kind === 'health-debate' && post.poll?.version === 1 &&
    typeof post.poll.question === 'string' && JSON.stringify(post.poll.options) === JSON.stringify(options);
  const sourceUrl = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : ''; } catch { return ''; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = {labels, isPoll, sourceUrl};
  if (typeof document === 'undefined') return;
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  };
  function body(post) {
    const host = el('div', 'community-debate-body');
    for (const item of post.debateSections || []) {
      const section = el('section', 'community-debate-argument');
      section.append(el('h2', '', String(item.heading || '')), el('p', '', String(item.body || '')));
      const sources = el('div', 'community-debate-sources');
      sources.append(el('span', '', '근거: '));
      for (const source of item.sources || []) {
        const href = sourceUrl(source.url);
        if (!href) continue;
        const link = el('a', '', `${source.label || '연구 자료'} ↗`);
        link.href = href; link.target = '_blank'; link.rel = 'noopener noreferrer';
        sources.append(link);
      }
      section.append(sources); host.append(section);
    }
    return host;
  }
  const total = post => options.reduce((sum, key) => sum + Math.max(0, Number(post.pollCounts?.[key]) || 0), 0);
  const button = (label, cls, click) => {
    const node = el('button', cls, label);
    node.type = 'button';
    node.addEventListener('click', click);
    return node;
  };
  // The survey screen has its own navigation, list and vote state. Do not
  // mount a voting widget (or attempt a reward) while browsing the board.
  let generation = 0;
  function close() { generation++; }

  async function open(host, requested, ui) {
    const session = ++generation;
    const active = () => session === generation && !host.hidden;
    const header = el('header','nb-header');
    const back = button('', '', () => history.back());
    back.setAttribute('aria-label', '이전 화면으로'); back.append(ui.icon('back'));
    const count = el('span','survey-progress');
    header.append(back, el('h1', '', '건강설문'), count);
    const main = el('div','survey-body');
    const loading = el('p','survey-loading','설문을 불러오고 있어요…');
    loading.setAttribute('role','status');
    main.append(loading); host.replaceChildren(header, main);
    function retry(message) {
      loading.textContent = message;
      loading.append(button('다시 불러오기','nb-text', () => open(host, requested, ui)));
    }
    let polls;
    try {
      polls = (await window.loadUserPosts()).filter(isPoll).map(p => ({...p,type:'free'}));
    } catch {
      if (active()) retry('설문을 불러오지 못했어요.'); return;
    }
    if (!active()) return;
    if (!polls.length) { retry(window.communityReadErrors?.posts ? '연결을 확인해 주세요.' : '현재 등록된 설문이 없어요.'); return; }
    const store = window.communityPollStore;
    const votes = await store.participation(polls.map(p => p.id));
    if (!active()) return;
    const available = p => p.poll.status === 'open';
    const priority = p => !available(p) ? 3 : votes.get(p.id) === null ? 0 : votes.get(p.id) ? 2 : 1;
    const ordered = () => polls.slice().sort((a,b) => priority(a)-priority(b));
    const first = polls.find(p => p.id === requested);
    if (requested && !first) ui.notify('해당 설문을 찾을 수 없어 다른 설문을 열었어요.', 'info');
    let current, serial = 0;
    const panel = el('section','survey-panel');
    const others = el('section','survey-more');
    const discussion = el('div','survey-discussion');
    main.replaceChildren(panel, discussion, others);
    function updateList() {
      const participated = [...votes.values()].filter(Boolean).length;
      count.textContent = [...votes.values()].includes(undefined) ? '참여 확인 중' : '참여 ' + participated + ' / ' + polls.length;
      const title = el('div', 'nb-section-heading');
      title.append(el('h2','','다른 건강설문'),el('span','','미참여 설문 먼저'));
      others.hidden = polls.length < 2;
      others.replaceChildren(title);
      for (const p of ordered()) {
        if (p === current) continue;
        const row = button('', 'survey-row', () => select(p));
        const info = el('span','');
        const status = !available(p) ? '마감' : votes.get(p.id) ? '참여 완료' : votes.get(p.id) === null ? '첫 투표 +30P' : '참여 내역 확인';
        const comments = Number(p.commentCount) || 0;
        const discussionCount = comments ? ' · 댓글 '+comments.toLocaleString() : '';
        info.append(el('strong','',p.title || p.poll.question),el('small','',total(p).toLocaleString()+'명 참여'+discussionCount+' · '+status));
        const mark = el('span','survey-mark');
        mark.append(ui.icon(votes.get(p.id) ? 'check' : 'vote'));
        if (votes.get(p.id)) mark.classList.add('done');
        row.append(mark,info,ui.icon('right')); others.append(row);
      }
    }
    function select(p) {
      current = p;
      const turn = ++serial;
      const live = () => active() && turn === serial;
      ui.route(p.id);
      ui.unmountThread();
      // Keep the same composer through voting and changing a choice.
      // Only switching topics resets the active discussion.
      discussion.replaceChildren();
      ui.thread(p,discussion);
      updateList();
      const top = el('div','survey-labels');
      const title = el('h2','',p.title || p.poll.question);
      const claim = el('p','survey-claim',p.poll.question);
      const evidence = el('details','survey-evidence');
      evidence.append(el('summary','','찬반 근거와 출처 보기'),body(p));
      evidence.hidden = !p.debateSections?.length;
      claim.hidden = title.textContent === claim.textContent;
      const choices = el('div','survey-options');
      choices.setAttribute('role','group'); choices.setAttribute('aria-label','설문 선택지');
      const status = el('p','survey-message'); status.setAttribute('role','status');
      const actions = el('div','survey-buttons');
      const confirm = button('투표하고 30P 받기','nb-primary', () => process(true));
      const note = el('p','survey-note','참여자의 의견을 보여주는 설문이에요. 적립은 설문별 첫 투표 한 번만 가능해요.');
      panel.replaceChildren(top,title,claim,evidence,choices,actions,status,note);
      let data, selected, editing = false, busy = false, failed = false;
      function paint() {
        const result = !!data && !editing && (!!data.choice || !data.open);
        panel.classList.toggle('has-results', result);
        note.hidden = result;
        const participants = total(p);
        top.replaceChildren(el('span','',(!data ? '건강설문' : !data.open ? '마감' : editing ? '선택 변경' : result ? '투표 결과' : '진행 중')+' · '+participants.toLocaleString()+'명 참여'));
        if (data && data.open) top.append(el('span','survey-bonus',data.choice ? '참여 완료' : '첫 투표 +30P'));
        choices.replaceChildren(); actions.replaceChildren();
        if (!data) return;
        for (const key of options) {
          if (result) {
            const row = el('div','survey-result');
            const value = data.counts[key];
            const pct = participants ? Math.round(100 * value / participants) : 0;
            const bar = el('span','survey-bar');
            bar.style.width = pct+'%';
            const text = el('span','', labels[key]);
            if (key === data.choice) {
              row.classList.add('is-mine'); text.prepend(ui.icon('check'));
              text.append(el('span','community-sr-only','내 선택'));
            }
            row.append(bar,text,el('strong','',value+'명 · '+pct+'%')); choices.append(row);
          } else {
            const choice = button(labels[key], 'survey-choice', () => {
              selected = key;
              for (const node of choices.children) node.setAttribute('aria-pressed',String(node === choice));
              confirm.disabled = false;
            });
            choice.setAttribute('aria-pressed',String(selected===key));
            choice.disabled = busy || failed; choices.append(choice);
          }
        }
        if (result) {
          if (data.open) actions.append(button('선택 바꾸기','nb-text',() => {editing=true;selected=data.choice;paint();}));
          if (polls.length>1) actions.append(button('다음 설문 →','nb-text',() => {
            const next = ordered().find(q => q!==p && priority(q)===0);
            select(next || polls[(polls.indexOf(p)+1)%polls.length]);
          }));
        } else {
          if (editing) actions.append(button('변경 취소','nb-text',() => {editing=false;paint();}));
          confirm.textContent = busy ? '저장 중…' : editing ? '선택 변경하기' : '투표하고 30P 받기';
          confirm.disabled = busy || failed || !selected;
          actions.append(confirm);
        }
        for (const child of actions.children) if (busy || failed) child.disabled = true;
      }
      async function process(saving) {
        if (busy || !live() || (saving && (!selected || !data?.open))) return;
        busy=true; failed=false;
        status.textContent = saving ? '저장하고 있어요…' : '참여 내역을 확인하고 있어요…'; paint();
        try {
          const response = await (saving ? store.vote(p.id,selected) : store.load(p.id));
          if (!live()) return;
          data=response; editing=false; selected=data.choice;
          p.pollCounts=data.counts; p.poll.status=data.open?'open':'closed';
          votes.set(p.id,data.choice); updateList();
          status.textContent = '';
          if (data.reward?.status==='pending') {
            status.textContent='투표를 저장했어요. 포인트 적립 확인이 늦어지고 있어요.';
            status.append(button('다시 확인','nb-text',()=>process(false)));
          } else if (saving) {
            // Keep the confirmation inside the panel so it never covers the comment field.
            status.textContent = data.firstVote && data.reward?.newlyCredited ? '첫 투표 완료 · +30P' : '선택을 저장했어요.';
          }
        } catch {
          if (!live()) return;
          failed = true;
          status.textContent = saving ? '투표 저장 여부를 확인해 주세요.' : '참여 내역을 불러오지 못했어요.';
          status.append(button('다시 불러오기','nb-text',()=>process(false)));
        } finally { busy=false; if(live()) paint(); }
      }
      window.scrollTo(0,0);
      process(false);
    }
    select(first || ordered()[0]);
  }
  window.CommunityPolls = {isPoll,body};
  window.HealthSurvey = {open,close};
})();
