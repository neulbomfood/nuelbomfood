/* Presentation and board metadata only. Firestore collections and reward services are reused. */
(() => {
  const boards = { talk:'자유게시판', question:'질문', meal:'식단 인증', review:'후기' };
  // Existing practice posts stay visible under Free without changing their stored records.
  const boardOf = value => Object.hasOwn(boards,value) ? value : 'talk';
  const isSurvey = post => post.kind==='health-debate' || !!post.poll || /^neulbom-debate-/.test(post.id);
  const score = p => Math.max(0,Number(p.likes)||0)+Math.max(0,Number(p.commentCount)||0);
  const timestamp = value => {
    if (typeof value?.seconds === 'number') return value.seconds * 1000;
    if (typeof value?.toMillis === 'function') return value.toMillis();
    return new Date(value || 0).getTime() || 0;
  };
  // Member conversations use user_posts; legacy multiple-choice questions keep their own page.
  const entries = posts => posts.filter(post => !isSurvey(post)).map(post => ({ ...post, type: 'free', board: boardOf(post.communityBoard) }));
  const select = (posts, board, query, sort) => {
    const needle = query.trim().toLocaleLowerCase();
    return posts.filter(post => (board === 'all' || post.board === board) &&
      [post.title, post.question, post.content, post.nickname].join(' ').toLocaleLowerCase().includes(needle))
      .sort((a, b) => (sort === 'popular' ? score(b) - score(a) : 0) ||
        timestamp(b.timestamp) - timestamp(a.timestamp));
  };
  const safeImage = (value, base = 'https://neulbomfood.github.io/nuelbomfood/') => {
    try { const url = new URL(value, base); return /^https?:$/.test(url.protocol) ? url.href : ''; }
    catch { return ''; }
  };
  const activityOf = (posts, comments, userId) => {
    if (!userId) return { posts: [], comments: [] };
    const commentedIds = new Set(comments.filter(comment => comment.userId === userId).map(comment => comment.postId));
    return { posts: posts.filter(post => post.userId === userId), comments: posts.filter(post => commentedIds.has(post.id)) };
  };
  const unreadFor = (postId, comments, seenIds, userId) => {
    const seen = new Set(Array.isArray(seenIds) ? seenIds : []);
    return comments.some(comment => comment.postId === postId && comment.userId !== userId && comment.id && !seen.has(comment.id));
  };
  // Explicit account IDs only: a nickname or a client-supplied role is not an operator identity.
  const operatorUserIds = Object.freeze(['neulbom-editorial']);
  const isOperatorComment = comment => Boolean(comment?.userId && operatorUserIds.includes(comment.userId));
  const splitQuestionComments = (post, comments) => {
    const sorted = [...comments].sort((a, b) => timestamp(b.timestamp) - timestamp(a.timestamp));
    const question = (post.board || boardOf(post.communityBoard)) === 'question';
    return {
      answers: question ? sorted.filter(isOperatorComment) : [],
      comments: question ? sorted.filter(comment => !isOperatorComment(comment)) : sorted
    };
  };
  const canManage = (item, userId) => Boolean(userId && item?.userId === userId);
  const model = { boards, boardOf, timestamp, entries, select, safeImage, activityOf, unreadFor, canManage, operatorUserIds, isOperatorComment, splitQuestionComments };
  if (typeof module !== 'undefined' && module.exports) module.exports = model;
  if (typeof document === 'undefined') return;

  const byId = id => document.getElementById(id);
  const state = { board: 'all', sort: 'latest', query: '', posts: [], loaded: false, request: 0, nextBoard: null, detailId: null, listScroll: 0, returnPostId: null };
  const answerRecords = new Map();
  const commentVersions = new Map();
  let answerRequest = 0;
  let listShell, detailShell;
  Object.assign(state, { view: 'community', activityTab: 'posts', myComments: [], threadComments: [], activityLoaded: false, activityError: false, activityRequest: 0, activityUser: null, readMarks: {}, lastRefresh: 0, activeCommentList: null });
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = String(text);
    return node;
  };
  const button = (text, className, action) => {
    const node = el('button', className, text);
    node.type = 'button'; node.addEventListener('click', action); return node;
  };
  const notify = (text, kind = 'error') => window.showSalonToast(text, kind);
  const timeText = value => timestamp(value) ? window.formatTime(new Date(timestamp(value))) : '';

  function ownerMenu(kind, item, post = item) {
    if (!canManage(item, window.getUserId())) return null;
    const menu = el('details', 'community-owner-menu');
    const toggle = el('summary', '', '⋯');
    toggle.setAttribute('aria-label', `내 ${kind === 'post' ? '글' : '댓글'} 관리`);
    const options = el('div', 'community-owner-options');
    options.append(button('수정', '', () => { menu.open = false; editItem(kind, item, post); }),
      button('삭제', 'community-delete-action', () => { menu.open = false; deleteItem(kind, item, post); }));
    menu.append(toggle, options);
    return menu;
  }

  function managementDialog(title, submitText, save, destructive = false) {
    if (state.manageDialog) return null;
    // Ignore older in-flight refreshes while the member is editing.
    state.request++; state.activityRequest++;
    const dialog = el('dialog', 'community-manage-dialog');
    dialog.setAttribute('aria-labelledby', 'community-manage-title');
    const heading = el('h2', '', title); heading.id = 'community-manage-title';
    const form = el('form');
    const fields = el('div', 'community-manage-fields');
    const error = el('p', 'community-manage-error'); error.hidden = true; error.setAttribute('role', 'alert');
    const footer = el('div', 'community-manage-footer');
    const cancel = button('취소', '', () => dialog.close());
    const submit = el('button', destructive ? 'community-delete-confirm' : 'community-save-confirm', submitText);
    submit.type = 'submit';
    footer.append(cancel, submit); form.append(heading, fields, error, footer); dialog.append(form);
    const session = { node: dialog, busy: false }; state.manageDialog = session;
    dialog.addEventListener('cancel', event => { if (session.busy) event.preventDefault(); });
    dialog.addEventListener('close', () => { state.manageDialog = null; dialog.remove(); });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (session.busy) return;
      session.busy = true; submit.disabled = true; cancel.disabled = true; error.hidden = true;
      submit.textContent = destructive ? '삭제 중…' : '저장 중…';
      try {
        const done = await save();
        dialog.close();
        if (done) await done();
      } catch (reason) {
        error.textContent = reason.code === 'permission-denied' ? '변경 권한을 확인하지 못했어요. 잠시 후 다시 시도해주세요.'
          : /^[가-힣]/.test(reason.message || '') ? reason.message : destructive ? '삭제하지 못했어요. 잠시 후 다시 시도해주세요.' : '저장하지 못했어요. 입력한 내용은 유지했어요. 다시 시도해주세요.';
        error.hidden = false;
      } finally {
        session.busy = false; submit.disabled = false; cancel.disabled = false; submit.textContent = submitText;
      }
    });
    document.body.append(dialog);
    return { dialog, fields, submit, cancel };
  }

  function editItem(kind, item, post) {
    const isPost = kind === 'post';
    const original = String(isPost ? item.content ?? '' : item.text ?? item.content ?? '');
    const input = el('textarea'); input.id = 'community-edit-content'; input.value = original;
    input.required = true; input.maxLength = isPost ? 500 : 200; input.rows = isPost ? 8 : 4;
    const title = el('input'); title.id = 'community-edit-title'; title.maxLength = 80; title.value = item.title || '';
    const board = el('select'); board.id = 'community-edit-board';
    for (const [value, text] of Object.entries(boards)) { const option = el('option', '', text); option.value = value; board.append(option); }
    board.value = boardOf(item.communityBoard);
    const modal = managementDialog(isPost ? '글 수정' : '댓글 수정', '수정 저장', async () => {
      if (isPost) {
        const patch = await window.updateCommunityPost(item.id, { content: input.value, title: title.value, board: board.value });
        Object.assign(item, patch, { board: boardOf(patch.communityBoard) });
        const stored = state.posts.find(value => value.id === item.id);
        if (stored) Object.assign(stored, item);
        return () => {
          if (state.detailId === item.id) {
            const draft = byId('community-detail-comment-input')?.value || '';
            detailShell.querySelector('article').replaceWith(detailCard(item));
            detailShell.querySelector('.community-detail-nav > span').textContent = boards[item.board];
            byId('community-detail-comment-input').value = draft;
            byId('community-detail-title').focus({ preventScroll: true });
          }
          render(); notify('글이 수정되었어요.', 'success');
        };
      }
      const patch = await window.updateCommunityComment(item.id, post.id, input.value);
      Object.assign(item, patch);
      return async () => {
        await loadComments(post, state.activeCommentList);
        await refreshActivity(); notify('댓글이 수정되었어요.', 'success');
      };
    });
    if (!modal) return;
    const field = (labelText, control) => { const label = el('label', '', labelText); label.htmlFor = control.id; modal.fields.append(label, control); };
    if (isPost) { field('게시판', board); field('제목 (선택)', title); }
    field(isPost ? '내용' : '댓글 내용', input);
    const counter = el('p', 'community-edit-counter');
    const count = () => { counter.textContent = `${input.value.length}/${input.maxLength}`; modal.submit.disabled = !input.value.trim() || input.value.length > input.maxLength; };
    input.addEventListener('input', count); count(); modal.fields.append(counter);
    if (isPost && item.imageUrl) modal.fields.append(el('p', 'community-edit-note', '첨부한 사진은 그대로 유지돼요.'));
    modal.dialog.showModal(); input.focus();
  }

  function deleteItem(kind, item, post) {
    const isPost = kind === 'post';
    const modal = managementDialog(isPost ? '글을 삭제할까요?' : '댓글을 삭제할까요?', '삭제하기', async () => {
      if (isPost) {
        await window.deleteCommunityPost(item.id);
        state.posts = state.posts.filter(value => value.id !== item.id);
        state.myComments = state.myComments.filter(value => value.postId !== item.id);
        state.threadComments = state.threadComments.filter(value => value.postId !== item.id);
        return () => { history.back(); render(); notify('글이 삭제되었어요.', 'success'); };
      }
      post.commentCount = await window.deleteCommunityComment(item.id, post.id);
      syncPost(post);
      state.myComments = state.myComments.filter(value => value.id !== item.id);
      state.threadComments = state.threadComments.filter(value => value.id !== item.id);
      return async () => {
        await loadComments(post, state.activeCommentList);
        await refreshActivity(); notify('댓글이 삭제되었어요.', 'success');
      };
    }, true);
    if (!modal) return;
    modal.fields.append(el('p', '', isPost ? '삭제한 글은 목록에서 사라지고 다시 복구할 수 없어요.' : '삭제한 댓글은 다시 복구할 수 없어요.'));
    modal.dialog.showModal(); modal.cancel.focus();
  }

  const activityKey = userId => `neulbom_community_activity_${userId}`;
  const readKey = userId => `neulbom_community_read_${userId}`;
  function readStored(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  }
  function storeLocal(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch { /* Keep this session usable if browser storage is full. */ }
  }
  function ensureActivityUser() {
    const userId = window.getUserId();
    if (state.activityUser === userId) return userId;
    state.activityUser = userId;
    const saved=readStored(savedKey(),[]);
    state.saved=new Set(Array.isArray(saved)?saved:[]);
    byId('community-activity-toggle').replaceChildren(avatar(userId));
    const cached = readStored(activityKey(userId), {});
    state.myComments = Array.isArray(cached.myComments) ? cached.myComments : [];
    state.threadComments = Array.isArray(cached.comments) ? cached.comments : [];
    const marks = readStored(readKey(userId), {});
    state.readMarks = Object.assign(Object.create(null), marks && typeof marks === 'object' && !Array.isArray(marks) ? marks : {});
    state.activityLoaded = Array.isArray(cached.myComments);
    state.activityError = false;
    return userId;
  }
  const mine = () => ({...activityOf(state.posts,state.myComments,state.activityUser), saved:state.posts.filter(p=>state.saved.has(p.id))});
  const hasUnread = post => unreadFor(post.id, state.threadComments, state.readMarks[post.id], state.activityUser);
  function markRead(post, comments) {
    if (state.detailId !== post.id || document.hidden || byId('habit-salon-main').style.display === 'none') return;
    const previous = Object.hasOwn(state.readMarks, post.id) && Array.isArray(state.readMarks[post.id]) ? state.readMarks[post.id] : [];
    state.readMarks[post.id] = [...new Set([...previous, ...comments.map(comment => comment.id).filter(Boolean)])];
    storeLocal(readKey(ensureActivityUser()), state.readMarks);
    paintActivity();
  }
  function paintActivity() {
    const toggle = byId('community-activity-toggle');
    if (!toggle) return;
    const groups = mine();
    const tracked = [...new Map([...groups.posts, ...groups.comments].map(post => [post.id, post])).values()];
    const unread = tracked.filter(hasUnread).length;
    byId('community-notices').setAttribute('aria-label',unread?'알림 · 새 댓글이 있는 글 '+unread+'개':'알림');
    const badge = byId('community-activity-badge');
    badge.hidden = unread === 0; badge.textContent = String(unread);
    byId('community-activity-posts').textContent = `내가 쓴 글 ${groups.posts.length}`;
    byId('community-activity-comments').textContent = `댓글 단 글 ${groups.comments.length}`;
    byId('community-activity-saved').textContent='저장한 글 '+groups.saved.length;
    for(const kind of ['posts','comments','saved']) byId('community-activity-'+kind).setAttribute('aria-pressed',String(state.activityTab===kind));
    const notice = byId('community-activity-status');
    notice.hidden = !state.activityError;
    notice.textContent = '내 활동을 새로 불러오지 못했어요. 저장된 기록이 표시될 수 있어요.';
  }
  async function refreshActivity() {
    const userId = ensureActivityUser();
    const request = ++state.activityRequest;
    try {
      const result = await window.loadCommunityActivity(userId, state.posts);
      if (request !== state.activityRequest || userId !== window.getUserId()) return;
      state.myComments = result.myComments;
      state.threadComments = result.comments;
      state.activityLoaded = true; state.activityError = false;
      storeLocal(activityKey(userId), result);
      const groups = mine();
      // On first use, existing comments become the baseline rather than all appearing new.
      for (const post of [...groups.posts, ...groups.comments]) {
        if (!Object.hasOwn(state.readMarks, post.id)) state.readMarks[post.id] = result.comments.filter(comment => comment.postId === post.id).map(comment => comment.id);
      }
      storeLocal(readKey(userId), state.readMarks);
      const active = state.posts.find(post => post.id === state.detailId);
      if (active && state.activeCommentList?.isConnected && [...groups.posts, ...groups.comments].some(post => post.id === active.id)) {
        paintComments(active, state.activeCommentList, result.comments.filter(comment => comment.postId === active.id));
      }
    } catch {
      if (request !== state.activityRequest) return;
      state.activityLoaded = true; state.activityError = true;
    }
    render();
  }
  function updatePoints() {
    const points = window.pointsManager?.getPoints() ?? Number(localStorage.getItem('points') || 0);
    byId('habit-salon-my-point').textContent = points;
    byId('community-exchange').disabled = points < 5000 || !!window.couponRequestBusy;
  }

  function write(board) {
    state.nextBoard = boardOf(board);
    window.openWriteModal();
  }

  function emptyCard() {
    const card = el('div', 'community-empty');
    if (state.query.trim()) {
      card.append(el('h3', '', '검색 결과가 없어요'), el('p', '', '다른 단어로 건강 이야기를 찾아보세요.'));
      card.append(button('검색 지우기', 'community-more', () => { byId('community-search-input').value = ''; state.query = ''; render(); }));
      return card;
    }
    if (state.view==='activity') {
      if(state.activityTab!=='saved' && (!state.activityLoaded || state.activityError)) {
        card.append(el('p','',state.activityError?'내 활동을 확인하지 못했어요.':'내 활동을 불러오는 중이에요…'));
        if (state.activityError) card.append(button('다시 불러오기','nb-text',refresh));
        return card;
      }
      const caption={saved:'저장한 글을 이 기기에서 모아볼 수 있어요.',posts:'아직 작성한 글이 없어요.',comments:'아직 댓글을 남긴 글이 없어요.'};
      card.append(el('p','',caption[state.activityTab]),button('커뮤니티 둘러보기','nb-text',()=>navigate('community')));
      return card;
    }
    const copy={all:'첫 이야기를 기다려요',talk:'요즘 어떻게 지내세요?',question:'궁금한 점을 물어보세요',meal:'오늘 식단을 공유해 보세요',review:'직접 경험한 후기를 들려주세요'};
    card.append(el('h3','',state.sort==='own'?'이 게시판에 쓴 글이 없어요':copy[state.board]),button('글쓰기','nb-text',()=>write(state.board)));
    return card;
  }

  function rememberAnswers(post, comments, fresh = true) {
    if (post.board !== 'question') return;
    commentVersions.set(post.id, (commentVersions.get(post.id) || 0) + 1);
    answerRecords.set(post.id, { status: fresh ? 'ready' : 'error', count: splitQuestionComments(post, comments).answers.length });
  }

  async function refreshQuestionAnswers() {
    const request = ++answerRequest;
    const questions = state.posts.filter(post => post.board === 'question');
    const versions = new Map(questions.map(post => [post.id, commentVersions.get(post.id) || 0]));
    for (const post of questions) {
      if (!answerRecords.has(post.id)) answerRecords.set(post.id, { status: 'loading', count: 0 });
    }
    if (!questions.length) return;
    try {
      const comments = await window.loadCommunityQuestionComments(questions.map(post => post.id));
      if (request !== answerRequest) return;
      for (const post of questions) {
        if (versions.get(post.id) !== (commentVersions.get(post.id) || 0)) continue;
        const thread = comments.filter(comment => comment.postId === post.id);
        if (state.detailId === post.id && state.activeCommentList?.isConnected) paintComments(post, state.activeCommentList, thread);
        else rememberAnswers(post, thread);
      }
    } catch {
      if (request !== answerRequest) return;
      for (const post of questions) {
        if (versions.get(post.id) === (commentVersions.get(post.id) || 0)) {
          answerRecords.set(post.id, { status: 'error', count: answerRecords.get(post.id)?.count || 0 });
        }
      }
    }
    render();
  }

  function paintAnswers(post, answers, fresh) {
    const section = detailShell?.querySelector('#community-operator-answers');
    if (!section || state.detailId !== post.id) return;
    section.replaceChildren();
    if (!fresh) section.append(el('p', 'community-answer-notice', '새 댓글을 확인하지 못했어요. 저장된 내용이 표시될 수 있어요.'));
    if (!answers.length) {
      if (fresh) {
        const waiting = el('div', 'community-answer-waiting');
        waiting.append(el('strong', '', '답변 기다리는 중'), el('p', '', '늘봄 운영자가 확인하고 답변할게요.'));
        section.append(waiting);
      }
      return;
    }
    for (const answer of answers) {
      const card = el('div', 'community-operator-answer');
      const header = el('div', 'community-answer-header');
      const avatar = el('span', 'community-answer-avatar', '🌱'); avatar.setAttribute('aria-hidden', 'true');
      header.append(avatar, el('strong', '', '늘봄'), el('span', 'community-operator', '운영자'), el('time', '', timeText(answer.timestamp)));
      const menu = ownerMenu('comment', answer, post); if (menu) header.append(menu);
      card.append(header, el('h2', '', '늘봄의 답변'), el('p', 'community-answer-body', answer.text ?? answer.content ?? ''));
      section.append(card);
    }
    const story = button('건강 이야기 둘러보기 →', 'community-answer-story', () => window.HealthStories?.open());
    section.lastElementChild.append(story);
  }

  function paintComments(post, list, comments, fresh = true) {
    const separated = splitQuestionComments(post, comments);
    rememberAnswers(post, comments, fresh);
    if (post.board === 'question') paintAnswers(post, separated.answers, fresh);
    list.replaceChildren();
    if (!separated.comments.length) list.append(el('p','community-secondary','첫 댓글을 남겨보세요.'));
    const roots = new Set(separated.comments.filter(c=>!c.parentId).map(c=>c.id));
    function rowFor(comment, nested) {
      const row=el('div','community-comment'+(nested?' nb-reply':''));
      const header=el('div','community-comment-header');
      if (post.poll) header.append(el('strong','',nameOf(comment)));
      else header.append(authorButton(comment));
      header.append(el('time','',timeText(comment.timestamp)));
      const menu=ownerMenu('comment',comment,post);
      if (menu) header.append(menu);
      if (!nested && comment.parentId) row.append(el('small','','원댓글이 삭제되었어요.'));
      row.append(header,el('p','',comment.text ?? comment.content ?? ''));
      if (!nested && !comment.parentId) row.append(button('답글 달기','nb-answer',()=>{
        const form=list.parentElement.querySelector('form');
        form.dataset.reply=comment.id;
        const target=form.querySelector('.nb-target');
        target.hidden=false;
        target.firstElementChild.textContent=nameOf(comment)+'님에게 답글 쓰는 중';
        const input=form.querySelector('textarea');
        if (post.poll) form.scrollIntoView({block:'nearest'});
        input.focus();
      }));
      list.append(row);
    }
    for(const c of separated.comments) {
      if(c.parentId && roots.has(c.parentId)) continue;
      rowFor(c,false);
      if (!c.parentId) for(const reply of separated.comments.filter(r=>r.parentId===c.id).reverse()) rowFor(reply,true);
    }
    if (!post.poll) markRead(post, comments);
    if (fresh) { post.commentCount = comments.length; syncPost(post); }
    if (isCurrentThread(post)) {
      byId('community-detail-comment-heading').textContent = '댓글 '+separated.comments.length;
      const chat = detailShell.querySelector('.nb-actions button:nth-child(2)');
      if (chat && !post.poll) {
        chat.replaceChildren(icon('chat'),String(comments.length));
        chat.setAttribute('aria-label','댓글 '+comments.length+'개 보기');
      }
    }
  }
  const isCurrentThread = post => post.poll ? state.surveyThread===post.id && state.view==='survey' : state.detailId===post.id;
  async function loadComments(post, list) {
    if (!list) return;
    const version = (commentVersions.get(post.id) || 0) + 1;
    commentVersions.set(post.id, version);
    list.textContent = '댓글을 불러오는 중이에요…';
    try {
      const comments = post.board === 'question'
        ? await window.loadCommunityQuestionComments([post.id])
        : await window.getComments(post.type, post.id);
      if (!list.isConnected || !isCurrentThread(post) || commentVersions.get(post.id) !== version) return;
      paintComments(post, list, comments);
      render();
    } catch (error) {
      if (!list.isConnected || !isCurrentThread(post) || commentVersions.get(post.id) !== version) return;
      if (post.board === 'question') {
        let cached = [];
        try { cached = JSON.parse(localStorage.getItem(`cached_comments_free_${post.id}`) || '[]'); } catch {}
        paintComments(post, list, Array.isArray(cached) ? cached : [], false);
        list.prepend(el('p', '', '댓글을 새로 불러오지 못했어요.'));
        render();
      } else list.replaceChildren(el('p', '', '댓글을 불러오지 못했어요.'));
      list.append(button('다시 불러오기', 'community-more', () => loadComments(post, list)));
    }
  }

  const headlineOf = post => post.title || post.question || String(post.content ?? '').split('\n')[0].slice(0, 60) || boards[post.board];

  // Artwork consists only of local paths. All user text is inserted as text nodes.
   const paths={
   search:'M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0',
   bell:'M6 9a6 6 0 1 1 12 0c0 6 2.5 6 2.5 8H3.5C3.5 15 6 15 6 9ZM10 20a2.4 2.4 0 0 0 4 0M12 2v1',
   back:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',close:'M6 6l12 12M6 18 18 6',arrow:'M12 20V4m-7 7 7-7 7 7',
   chat:'M21 11a9 8.4 0 0 1-9 8.5 11 11 0 0 1-4-.75L3 21l1.3-5A8 8 0 0 1 3 11a9 8.4 0 0 1 18 0Z',heart:'M12 20.5 4.1 13C-2.4 6.7 6.6-.8 12 6.3 17.4-.8 26.4 6.7 19.9 13Z',
   mark:'M5 20.5V5q0-2 2-2h10q2 0 2 2v15.5L12 16Z',plus:'M12 4v16M4 12h16',pen:'m3 21 1-5L16.5 3.5q1.5-1.5 3 0l1 1q1.5 1.5 0 3L8 20Zm11.5-15.5 4 4',
   talk:'M4 4h11a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8l-5 4V6q0-2 1-2ZM7 8h6m-6 3h3m10-3v12l-4-2h-5',
   vote:'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3M8 16v-4m4 4V8m4 8v-6',
   user:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21a8 7 0 1 1 16 0Z',check:'M4 12.5 9 17l11-11',
   compact:'M4 5h16M4 10h16M4 15h16M4 20h16',expanded:'M4 4h16v6H4ZM4 14h16v6H4Z',
   };
   const ic=k=>'<svg class="nb-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
   const leaf='<svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true"><path fill="#93b848" d="M15 26C5 25 2 19 2 11c10 0 15 6 13 15Z"/><path fill="#169463" d="M14 26C12 13 18 6 30 4c1 12-5 20-16 22Z"/><path fill="none" stroke="#f8ffdb" stroke-width="1.3" stroke-linecap="round" d="m14 26 9-13"/></svg>';
   const flame='<svg aria-hidden="true" width="20" height="22" viewBox="0 0 24 26"><path fill="#ff7042" d="M13 1C14 7 4 8 5 15c-1-1-2-3-2-4C-3 26 23 31 22 15c0-4-3-7-5-8 1 3 0 5-1 6 1-4-1-10-3-12Z"/><path fill="#ffd75f" d="M12 12c1 5-5 5-4 9 1 5 10 3 8-3-2 2-1-4-4-6Z"/></svg>';
   const palettes=[['#fae9b9','#ffcc66'],['#e7e1fb','#a19ada'],['#d5efdf','#91c28a'],['#d4ebf9','#7eaad0'],['#ffe3d2','#f29565'],['#f5dfe9','#f4a9b7'],['#ffeacf','#cb9265'],['#d6f0e9','#67bf90'],['#e4dcd0','#a6806b'],['#dce4fe','#a8b7ee'],['#f0edbc','#bfcb60'],['#fbe4e3','#f38976']];
   function face(i){
    const [bg,skin]=palettes[i], type=i%4;
    const ears=['<ellipse cx="23" cy="22" rx="6" ry="13"/><ellipse cx="39" cy="22" rx="6" ry="13"/>','<path d="M12 34 14 12 31 25 49 12 52 34Z"/>','<path fill="#398150" d="M31 22Q14 21 15 9q16 1 16 13Q33 7 47 6q-1 15-16 16"/>','<circle cx="17" cy="22" r="9"/><circle cx="47" cy="22" r="9"/>'][type];
    return '<svg class="nb-avatar" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="'+bg+'"/><g fill="'+skin+'">'+ears+'<ellipse cx="32" cy="39" rx="23" ry="20"/></g><ellipse cx="32" cy="43" rx="17" ry="13" fill="#fff8df" opacity=".86"/><path d="M24 35v2m16-2v2m-11 7q3 3 6 0" stroke="#382d24" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M18 42h3m22 0h3" stroke="#ff9873" stroke-width="3.5" stroke-linecap="round"/></svg>';
   }
  function graphic(svg) {
    const container = el('span');
    container.innerHTML = svg;
    return container.firstElementChild;
  }
  const icon = name => graphic(ic(name));
  function avatar(uid) {
    let hash = 0;
    for (const ch of String(uid || 'guest')) hash = (31 * hash + ch.codePointAt(0)) >>> 0;
    return graphic(face(hash % palettes.length));
  }
  const nameOf = item => item.nickname || item.author || '익명';
  function authorButton(item) {
    const author = button(nameOf(item),'nb-author',() => {
      if (item.userId) navigate('author', {author:item.userId, nickname:nameOf(item)});
    });
    author.prepend(avatar(item.userId));
    author.disabled = !item.userId;
    author.setAttribute('aria-label',nameOf(item)+' 프로필');
    return author;
  }
  const savedKey = () => 'neulbom_saved_posts_' + state.activityUser;
  function savePost(id) {
    if (state.saved.has(id)) state.saved.delete(id);
    else state.saved.add(id);
    storeLocal(savedKey(), [...state.saved]);
    const on = state.saved.has(id);
    notify(on ? '이 기기에 저장했어요. 내 활동에서 확인하세요.' : '저장을 해제했어요.', 'success');
    render();
  }
  const liking = new Set();
  function reactions(post, detail=false) {
    const wrap = el('div','nb-actions');
    const like = button('', 'nb-heart',async () => {
      if (liking.has(post.id)) return;
      liking.add(post.id); like.disabled = true;
      try {
        const liked = await window.toggleLike('free',post.id);
        if (liked !== wasLiked) post.likes = Math.max(0, (Number(post.likes)||0)+(liked ? 1 : -1));
        post.isLiked = liked; syncPost(post);
      } catch { notify('좋아요를 처리하지 못했어요.'); }
      finally { liking.delete(post.id); paint(); render(); }
    });
    const chat = button('', '', () => {
      if (!detail) openPost(post);
      const comments = byId('community-detail-comments');
      comments?.scrollIntoView({block:'start'});
      byId('community-detail-comment-input')?.focus({preventScroll:true});
    });
    const save = button('', 'nb-save', () => { savePost(post.id); paint(); });
    let wasLiked;
    function paint() {
      wasLiked = localStorage.getItem('like_free_'+post.id)==='true' || post.isLiked === true;
      like.replaceChildren(icon('heart'),String(Number(post.likes)||0));
      like.disabled = liking.has(post.id);
      like.setAttribute('aria-pressed',String(wasLiked));
      like.setAttribute('aria-label','좋아요 '+(Number(post.likes)||0));
      chat.replaceChildren(icon('chat'),String(Number(post.commentCount)||0));
      chat.setAttribute('aria-label','댓글 '+(Number(post.commentCount)||0)+'개 보기');
      save.replaceChildren(icon('mark'));
      save.setAttribute('aria-label','글 저장');
      save.setAttribute('aria-pressed',String(state.saved.has(post.id)));
    }
    paint(); wrap.append(like,chat,save); return wrap;
  }

  function postCard(post) {
    const card = el('article','nb-post');
    card.dataset.postId = post.id;
    const meta = el('div','nb-meta');
    meta.append(authorButton(post),el('time','','· '+timeText(post.timestamp)));
    if (hasUnread(post)) meta.append(el('span','community-new-comment','새 댓글'));
    meta.append(el('span','nb-cat cat-'+post.board,post.communityBoard==='practice' ? '함께 실천' : boards[post.board]));
    const link = el('a','nb-link');
    link.href = '#habit-salon/post/'+encodeURIComponent(post.id);
    link.addEventListener('click',event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); openPost(post);
    });
    const text = el('div','nb-copy');
    const title = headlineOf(post);
    text.append(el('h3','',title));
    const preview = String(post.content ?? '').trim().replace(/\s+/g,' ');
    if (preview && preview!==title) text.append(el('p','',preview));
    link.append(text);
    const url = post.imageUrl && safeImage(post.imageUrl,document.baseURI);
    if (url && !state.compact) {
      const thumb=el('img','nb-thumb');
      thumb.alt='첨부 사진'; thumb.loading='lazy'; thumb.src=url;
      thumb.addEventListener('error',()=>thumb.remove(),{once:true}); link.append(thumb);
    }
    card.append(meta,link);
    if (post.board==='question' && answerRecords.get(post.id)?.count) {
      card.append(button('늘봄 답변 보기 ›','nb-text',()=>openPost(post)));
    }
    card.append(reactions(post));
    return card;
  }

  function renderHot(show) {
    const hot = byId('community-hot');
    const ranked = show ? select(state.posts,'all','','popular').filter(p=>score(p)>0).slice(0,3) : [];
    hot.hidden = !ranked.length; hot.replaceChildren();
    if (hot.hidden) return;
    const row = el('div','nb-section-heading');
    const heading = el('h2','','지금 인기 있는 글');
    heading.prepend(graphic(flame));
    const more = button('더보기','',()=>sortBy('popular')); more.append(icon('right'));
    row.append(heading,more); hot.append(row);
    ranked.forEach((post,i)=>{
      const item=button('','nb-rank',()=>openPost(post));
      const replies=el('span','',String(Number(post.commentCount)||0));
      replies.prepend(icon('chat'));
      item.append(el('em','',i+1),el('strong','',headlineOf(post)),replies);
      item.setAttribute('aria-label',headlineOf(post)+' · 댓글 '+(Number(post.commentCount)||0));
      hot.append(item);
    });
  }

  function syncPost(post) {
    const current = state.posts.find(item => item.id === post.id);
    if (current && current !== post) Object.assign(current, { likes: post.likes, isLiked: post.isLiked, commentCount: post.commentCount });
  }

  function openPost(post, push = true) {
    if (!detailShell || state.detailId === post.id) return;
    if (push) {
      state.listScroll = window.scrollY;
      state.returnPostId = post.id;
      rememberPage();
      history.pushState({...history.state,communityPostId:post.id},'','#habit-salon/post/'+encodeURIComponent(post.id));
    }
    state.detailId = post.id;
    paintNav();
    const nav = el('nav', 'community-detail-nav');
    nav.setAttribute('aria-label', '게시글 탐색');
    nav.append(button(post.board === 'question' && state.view === 'community' && state.board === 'question' ? '‹ 질문' : '‹ 목록으로', 'community-detail-back', () => history.back()), el('span', '', boards[post.board]));
    detailShell.replaceChildren(nav, detailCard(post));
    listShell.hidden = true; detailShell.hidden = false;
    window.scrollTo(0, 0);
    byId('community-detail-title').focus({ preventScroll: true });
  }

  function closeDetail() {
    if (!state.detailId) return;
    state.detailId = null;
    state.activeCommentList = null;
    detailShell.hidden = true; detailShell.replaceChildren(); listShell.hidden = false;
  }

  function detailCard(post) {
    const card = el('article', 'community-post community-post-detail');
    card.dataset.postId = post.id;
    card.dataset.postType = post.type;
    const meta = el('div', 'community-card-meta');
    meta.append(authorButton(post),el('span','nb-cat cat-'+post.board,boards[post.board]));
    meta.append(el('time', 'community-time', timeText(post.timestamp)));
    const menu = ownerMenu('post', post); if (menu) meta.append(menu);
    card.append(meta);
    const content = String(post.content ?? '');
    const title = el('h1', '', headlineOf(post));
    title.id = 'community-detail-title'; title.tabIndex = -1;
    card.append(title);
    if (content && content!==title.textContent) card.append(el('p','community-post-body',content));
    const imageUrl = post.imageUrl ? safeImage(post.imageUrl, document.baseURI) : '';
    if (imageUrl) {
      const photo = button('', 'community-photo', () => window.openImageModal(imageUrl));
      photo.setAttribute('aria-label', '게시글 사진 크게 보기');
      const image = el('img'); image.src = imageUrl; image.alt = '게시글에 첨부한 사진'; image.loading = 'lazy';
      image.addEventListener('error', () => { photo.hidden = true; }, { once: true });
      photo.append(image); card.append(photo);
    }
    card.append(reactions(post,true));
    appendDiscussion(post,card);
    return card;
  }

  function appendDiscussion(post,card) {
    if (post.poll) state.surveyThread = post.id;
    const comments = el('section','community-comments');
    comments.id='community-detail-comments';
    const heading=el('h2','', '댓글 '+(Number(post.commentCount)||0));
    heading.id='community-detail-comment-heading'; comments.setAttribute('aria-labelledby',heading.id);
    const list=el('div'); state.activeCommentList=list;
    const form=el('form','nb-comment-field');
    const target=el('div','nb-target'); target.hidden=true;
    const cancel=()=>{delete form.dataset.reply;target.hidden=true;};
    target.append(el('span'),button('취소','nb-text',cancel));
    const input=el('textarea'); input.id='community-detail-comment-input';
    const operator=post.board==='question' && isOperatorComment({userId:window.getUserId()});
    input.maxLength=200; input.rows=1; input.required=true;
    input.placeholder=post.poll ? '의견이나 경험을 남겨주세요' : operator ? '늘봄 답변을 남겨주세요' : '댓글을 남겨주세요';
    input.setAttribute('aria-label','댓글 입력');
    const submit=el('button');submit.type='submit';
    submit.append(post.poll ? '등록' : icon('arrow'));submit.setAttribute('aria-label','댓글 등록');
    form.append(target,input,submit);
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const text=input.value.trim();
      if (!text || submit.disabled || text.length>200) return;
      submit.disabled=true; input.readOnly=true;
      const uid=window.getUserId();
      const marker='neulbom_point_action_'+uid+'_comment_free_'+post.id+'_'+uid;
      const earnedBefore=localStorage.getItem(marker);
      const replying=form.dataset.reply;
      try {
        await window.addComment('free',post.id,text,replying);
      } catch {
        notify('댓글을 등록하지 못했어요. 입력한 내용은 유지했어요.');
        return;
      } finally {submit.disabled=false;input.readOnly=false;}
      cancel();input.value='';
      post.commentCount=(Number(post.commentCount)||0)+1;syncPost(post); updatePoints();
      const reward=!earnedBefore && localStorage.getItem(marker);
      notify((replying?'답글':'댓글')+'을 남겼어요.'+(reward?' · +30P':''),'success');
      if (list.isConnected && isCurrentThread(post)) await loadComments(post,list);
      if (!post.poll) await refreshActivity();
    });
    if (post.poll) {
      const bar=el('div','nb-section-heading');
      const refresh=button('새로고침','nb-text',async () => {
        refresh.disabled=true;
        try { await loadComments(post,list); }
        finally { refresh.disabled=false; }
      });
      refresh.setAttribute('aria-label','댓글 새로고침');
      bar.append(heading,refresh);
      comments.append(bar,form,list);
    } else comments.append(heading,list,form);
    if (post.board==='question') {
      const answers=el('section','community-operator-answers');answers.id='community-operator-answers';
      answers.setAttribute('aria-label','늘봄 운영자 답변');
      card.append(answers);
    }
    card.append(comments);
    loadComments(post,list);
  }

  function profileCard(uid, nickname, own) {
    const profile = el('div','nb-profile');
    const who = el('div');
    const groups = own ? mine() : {posts:state.posts.filter(p=>p.userId===uid)};
    who.append(el('h2','',nickname),el('p','','작성글 '+groups.posts.length+'개'+(own?' · 댓글 단 글 '+groups.comments.length+'개':'')));
    profile.append(avatar(uid),who);
    if (own) profile.append(button('새로고침','nb-text',refresh));
    return profile;
  }
  function notices() {
    const groups=mine();
    const tracked=new Set([...groups.posts,...groups.comments].map(p=>p.id));
    const messages=state.threadComments.filter(c=>tracked.has(c.postId) && c.userId!==state.activityUser)
      .sort((a,b)=>timestamp(b.timestamp)-timestamp(a.timestamp));
    return messages.map(c=>{
      const p=state.posts.find(item=>item.id===c.postId);
      const row=button('','nb-notice',()=>openPost(p));
      const copy=el('div');
      copy.append(el('strong','',nameOf(c)+'님의 댓글'),el('p','',c.text??c.content??''),el('small','',headlineOf(p)+' · '+timeText(c.timestamp)));
      if (!state.readMarks[p.id]?.includes(c.id)) copy.prepend(el('span','community-new-comment','새 댓글'));
      row.append(avatar(c.userId),copy);
      return row;
    });
  }
  function render() {
    if (!listShell || state.view==='survey') return;
    const feed = byId('community-feed');
    ensureActivityUser(); paintActivity();
    const home=state.view==='community', activity=state.view==='activity';
    const names={community:'커뮤니티',activity:'내 활동',notice:'알림',author:'프로필'};
    const heading=byId('community-title');
    heading.textContent=names[state.view];
    if (home) heading.prepend(graphic(leaf));
    byId('community-activity-panel').hidden=!activity;
    byId('community-profile').replaceChildren();
    if (activity) byId('community-profile').append(profileCard(state.activityUser,localStorage.getItem('nickname')||'나',true));
    listShell.querySelector('.community-welcome').hidden=!activity;
    byId('community-boards').hidden=!home;
    byId('community-sort').hidden=!home;
    byId('floating-write-btn').hidden=!home;
    byId('community-search-toggle').hidden=!home;
    byId('community-notices').hidden=!home;
    byId('community-activity-toggle').hidden=!home;
    byId('community-search-form').hidden=!home || !state.search;
    byId('community-search-toggle').setAttribute('aria-expanded',String(!!state.search));
    byId('community-search-input').value=state.query;
    byId('habit-salon-main-back-btn').setAttribute('aria-label',home?'홈으로 돌아가기':'이전 화면으로');
    document.querySelectorAll('[data-community-board]').forEach(node=>node.setAttribute('aria-pressed',String(node.dataset.communityBoard===state.board)));
    for (const node of byId('community-sort').querySelectorAll('[data-sort]')) {
      const chosen=node.dataset.sort===state.sort;
      node.setAttribute('aria-pressed',String(chosen));
      node.querySelector('svg')?.remove();
      if (chosen) node.prepend(icon('check'));
    }
    const layout=byId('community-density');
    layout.setAttribute('aria-label',state.compact?'자세히 보기':'간단히 보기');
    layout.replaceChildren(icon(state.compact?'expanded':'compact'));
    feed.classList.toggle('nb-compact',!!state.compact);
    renderHot(home && !state.search && state.loaded && state.board==='all' && state.sort==='latest');
    if(!state.loaded) return;
    if (state.view==='notice') {
      const rows=notices();
      feed.replaceChildren(...rows);
      if (!rows.length) feed.append(el('p','nb-blank',state.activityError?'알림을 불러오지 못했어요.':state.activityLoaded?'내가 참여한 글에 다른 사람이 댓글을 달면 여기에 표시돼요.':'알림을 불러오고 있어요…'));
      return;
    }
    if (state.view==='author') {
      const authorPosts=state.posts.filter(p=>p.userId===state.author);
      feed.replaceChildren(profileCard(state.author,state.nickname,false),...authorPosts.map(postCard));
      if (!authorPosts.length) feed.append(el('p','nb-blank','아직 작성한 글이 없어요.'));
      return;
    }
    const all=activity ? mine()[state.activityTab] : state.sort==='own'?mine().posts:state.posts;
    const visible=select(all,activity?'all':state.board,state.query,activity?'latest':state.sort);
    feed.replaceChildren(...(visible.length ? visible.map(postCard) : [emptyCard()]));
  }

  function sortBy(key) {
    state.sort=key; render(); window.scrollTo(0,0);
  }

  async function refresh() {
    if (state.manageDialog) return;
    const request = ++state.request;
    state.lastRefresh = Date.now();
    const feed = byId('community-feed');
    feed.setAttribute('aria-busy', 'true');
    if (!state.loaded) feed.textContent = '건강 이야기를 불러오는 중이에요…';
    try {
      const [users] = await Promise.allSettled([window.loadUserPosts()]);
      if (request !== state.request) return;
      const all = users.status === 'fulfilled' ? users.value : [];
      state.posts = entries(all);
      state.pollIds = new Set(all.filter(isSurvey).map(p=>p.id));
      state.loaded = true;
      const error = users.status === 'rejected' || window.communityReadErrors?.posts;
      const status = byId('community-status');
      status.hidden = !error && navigator.onLine;
      status.replaceChildren();
      if (error || !navigator.onLine) {
        status.append(el('span', '', '연결이 원활하지 않아 저장된 글만 보일 수 있어요. '), button('다시 불러오기', 'community-more', refresh));
      }
      render();
      await Promise.all([refreshActivity(), refreshQuestionAnswers()]);
    } finally { if (request === state.request) feed.setAttribute('aria-busy', 'false'); }
  }

  const rootPath = {community:'#habit-salon',survey:'#health-survey',activity:'#habit-salon/activity',notice:'#habit-salon/notifications',author:'#habit-salon/author'};
  function rememberPage() {
    history.replaceState({...history.state,board:state.board,sort:state.sort,query:state.query,search:state.search,
      communityListScroll:window.scrollY,activityTab:state.activityTab},'',location.href);
  }
  function navigate(view, extra={}, replace=false) {
    if (!replace && !state.detailId && ['habit-salon','health-survey'].includes(history.state?.page)) rememberPage();
    const path=rootPath[view]+(extra.pollId?'/'+encodeURIComponent(extra.pollId):'');
    const page={page:view==='survey'?'health-survey':'habit-salon',communityView:view,...extra};
    history[replace?'replaceState':'pushState'](page,'',path);
    return showPage(page);
  }
  function paintNav() {
    const nav=byId('social-nav');
    nav.hidden=!!state.detailId || ['notice','author'].includes(state.view);
    for (const item of nav.children) {
      if(item.dataset.view===state.view) item.setAttribute('aria-current','page');
      else item.removeAttribute('aria-current');
    }
  }
  function leaveSurvey() {
    window.HealthSurvey.close();
    const host=byId('health-survey-main');
    host.hidden=true;host.replaceChildren();
    if(state.surveyThread) state.activeCommentList=null;
    state.surveyThread=null;
  }
  function showPage(page) {
    const view=page.communityView || 'community';
    if (view!==state.view) document.querySelector('.salon-toast.success')?.remove();
    const poll=view==='survey';
    const previous=state.view;
    const hadDetail=!!state.detailId;
    leaveSurvey();
    closeDetail();
    state.view=view;
    byId('main-section').style.display='none';
    byId('habit-salon-main').style.display='block';
    listShell.hidden=poll; paintNav();
    if (poll) {
      const host=byId('health-survey-main');host.hidden=false;
      window.scrollTo(0,0);
      window.HealthSurvey.open(host,page.pollId,{
        icon,notify,thread:appendDiscussion,
        unmountThread:()=>{ state.surveyThread=null;state.activeCommentList=null; },
        route(id){
          if(history.state?.page==='health-survey') history.replaceState({...history.state,pollId:id},'','#health-survey/'+encodeURIComponent(id));
        }
      }).catch(()=>notify('설문을 불러오지 못했어요. 다시 열어 주세요.'));
      return;
    }
    state.author=page.author; state.nickname=page.nickname;
    state.activityTab=['posts','comments','saved'].includes(page.activityTab)?page.activityTab:'posts';
    state.board=page.board && page.board!=='all'?boardOf(page.board):'all';
    state.sort=page.sort||'latest';state.search=!!page.search;state.query=page.query||'';
    state.listScroll=page.communityListScroll||0;
    render();updatePoints();
    const post=page.communityPostId && state.posts.find(p=>p.id===page.communityPostId);
    if (post) openPost(post,false);
    else {
      window.scrollTo(0,state.listScroll);
      if (hadDetail) {
        const row=[...byId('community-feed').children].find(n=>n.dataset.postId===state.returnPostId);
        row?.querySelector('a')?.focus({preventScroll:true});
      }
    }
    if (!state.loaded || previous==='survey' || Date.now()-state.lastRefresh>30000) return refresh();
  }
  function openHomeRoute(view, extra={}) {
    window.initializeEventListeners();
    window.pointsManager?.init().then(updatePoints).catch(()=>updatePoints());
    return navigate(view,extra);
  }

  window.Community = {
    ...model,refresh,
    async open(board) {
      window.initializeEventListeners();
      return showPage({communityView:'community',board:board||'all'});
    },
    openListedPost(id) {
      const post=state.posts.find(p=>p.id===id);
      if (post) openPost(post);
      else if (state.pollIds?.has(id) || /^neulbom-debate-/.test(id)) navigate('survey',{pollId:id});
      else notify('이 글을 열 수 없어요.', 'info');
    },
    prepareWrite() {
      const chosen=state.nextBoard || (state.board==='all'?'talk':state.board);
      const group=byId('community-post-choices');
      function choose(key) {
        byId('community-post-board').value=key;
        for(const choice of group.children) choice.setAttribute('aria-pressed',String(choice.dataset.choice===key));
      }
      group.replaceChildren();
      for(const [key,label] of Object.entries(boards)) {
        const choice=button(label,'',()=>choose(key)); choice.dataset.choice=key;group.append(choice);
      }
      choose(boardOf(chosen));state.nextBoard=null;
    },
    posted(board,id) {
      byId('community-post-title').value='';
      if (history.state?.page!=='write') { refresh(); return; }
      state.afterWrite={id,board:boardOf(board)};
      window.closeWriteModal();
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    const root=byId('habit-salon-main');
    listShell=byId('community-main');
    detailShell=el('div','community-shell community-detail-shell');
    detailShell.hidden=true;root.append(detailShell);
    state.compact=readStored('neulbom_community_compact',false)===true;
    byId('habit-salon-main-back-btn').append(icon('back'));
    byId('community-search-toggle').append(icon('search'));
    byId('community-notices').prepend(icon('bell'));
    byId('community-notices').onclick=()=>navigate('notice');
    byId('community-activity-toggle').onclick=()=>navigate('activity',{returnToFeed:true});
    byId('floating-write-btn').prepend(icon('pen'));
    byId('floating-write-btn').onclick=()=>write(state.board);
    for(const [view,key,label] of [['community','talk','커뮤니티'],['survey','vote','건강설문'],['activity','user','내 활동']]) {
      const item=button(label,'',()=>{
        if (state.view===view) {window.scrollTo(0,0);return;}
        if (history.state?.returnToFeed && view==='community') { history.back(); return; }
        navigate(view,{},true);
      });
      item.dataset.view=view;item.prepend(icon(key));byId('social-nav').append(item);
    }
    for (const [key,label] of Object.entries({all:'전체',...boards})) {
      const tab=button(label,'',()=>{state.board=key;sortBy('latest');});
      tab.dataset.communityBoard=key;byId('community-boards').append(tab);
    }
    for (const kind of ['posts','comments','saved']) {
      const tab=button('','',()=>{
        state.activityTab=kind;rememberPage();render();
      });
      tab.id='community-activity-'+kind;byId('community-activity-tabs').append(tab);
    }
    for(const node of byId('community-sort').querySelectorAll('[data-sort]')) node.onclick=()=>sortBy(node.dataset.sort);
    byId('community-density').onclick=()=>{
      state.compact=!state.compact;storeLocal('neulbom_community_compact',state.compact);render();
    };
    byId('habit-salon-enter-btn').onclick=()=>openHomeRoute('community');
    byId('home-vote').onclick=()=>openHomeRoute('survey');
    byId('goal-comment').onclick=()=>openHomeRoute('community');
    byId('goal-write').onclick=()=>{
      openHomeRoute('community');
      write('talk');
    };
    for (const [id, view] of [['goal-bell','notice'],['goal-profile','activity']]) {
      byId(id).onclick=event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
        event.preventDefault();
        openHomeRoute(view);
      };
    }
    byId('home-featured-debate').onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      event.preventDefault();openHomeRoute('survey',{pollId:event.currentTarget.hash.split('/')[1]});
    };
    const observeVisibility = () => document.body.classList.toggle('community-active', root.style.display !== 'none');
    new MutationObserver(observeVisibility).observe(root, { attributes: true, attributeFilter: ['style'] });
    observeVisibility();
    byId('community-search-toggle').onclick=()=>{
      state.search=!state.search;state.query='';render();
      if(state.search) byId('community-search-input').focus();
    };
    byId('community-search-form').onsubmit=e=>e.preventDefault();
    byId('community-search-input').oninput=e=>{state.query=e.target.value;render();};
    byId('community-brand-link').addEventListener('click', () => window.openBrandStoryPage());
    byId('community-questions-link').addEventListener('click', () => window.openQuestionPage());
    byId('community-exchange').addEventListener('click', () => window.requestExchange());
    window.addEventListener('pointsChanged', updatePoints);
    window.addEventListener('pointsUpdated', updatePoints);
    window.addEventListener('storage', event => { if (event.key === 'points') updatePoints(); });
    window.addEventListener('online', () => {
      if(root.style.display==='none') return;
      if(state.view==='survey') showPage(history.state);
      else refresh();
    });
    window.addEventListener('popstate',event=>{
      if(state.manageDialog && !state.manageDialog.busy) state.manageDialog.node.close();
      if(byId('image-modal').classList.contains('active')) window.closeImageModal();
      if (['habit-salon','health-survey'].includes(event.state?.page)) {
        if (state.afterWrite) {
          const {id,board}=state.afterWrite;
          state.afterWrite=null;
          history.replaceState({page:'habit-salon',board},'','#habit-salon');
          state.lastRefresh=0;
          Promise.resolve(showPage(history.state)).then(()=>{
            if (location.hash!=='#habit-salon' || state.detailId || state.board!==board || state.search) return;
            const post=state.posts.find(p=>p.id===id);
            if (post) openPost(post);
          });
        } else showPage(event.state);
      } else {
        state.afterWrite=false;
        if (state.view==='survey') leaveSurvey();
        closeDetail();
      }
    });
    const refreshWhenVisible = () => {
      if (state.view!=='survey' && !document.hidden && !state.manageDialog && root.style.display !== 'none' && !byId('free-write-fullscreen').classList.contains('active') && Date.now() - state.lastRefresh > 30000) refresh();
    };
    window.setInterval(refreshWhenVisible, 60000);
    window.addEventListener('focus', refreshWhenVisible);
    document.addEventListener('visibilitychange', refreshWhenVisible);
    document.addEventListener('click', event => {
      document.querySelectorAll('.community-owner-menu[open]').forEach(menu => { if (!menu.contains(event.target)) menu.open = false; });
    });
    updatePoints();
    // Older page handlers also listen for Escape; handle community navigation once.
    document.addEventListener('keydown', event => {
      if (state.manageDialog) {
        if (event.key === 'Escape') {
          event.preventDefault(); event.stopImmediatePropagation();
          if (!state.manageDialog.busy) state.manageDialog.node.close();
        }
        return;
      }
      if (event.key === 'Escape' && document.querySelector('.community-owner-menu[open]')) {
        event.preventDefault(); event.stopImmediatePropagation();
        document.querySelectorAll('.community-owner-menu[open]').forEach(menu => { menu.open = false; menu.querySelector('summary').focus(); });
        return;
      }
      const modal = byId('free-write-fullscreen');
      if (modal.classList.contains('active') && event.key === 'Tab') {
        const controls = [...modal.querySelectorAll('button:not(:disabled), input:not([type="file"]), select, textarea')].filter(node => node.getClientRects().length);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (root.style.display === 'none' || (event.key !== 'Escape' && event.keyCode !== 4)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      if (byId('image-modal').classList.contains('active')) window.closeImageModal();
      else if (byId('free-write-fullscreen').classList.contains('active')) window.closeWriteModal();
      else history.back();
    }, true);
    function handleLink() {
      const hash=location.hash;
      if (!/^#(habit-salon|health-survey)(\/|$)/.test(hash)) return;
      let id;
      try { id=decodeURIComponent(hash.split('/').at(-1)); } catch { id=''; }
      // Give direct and legacy links an in-app return destination.
      history.replaceState({page:'main'},'',location.pathname+location.search);
      if(hash.startsWith('#health-survey') || (hash.startsWith('#habit-salon/post/') && /^neulbom-debate-/.test(id))) {
        openHomeRoute('survey',{pollId:hash==='#health-survey'?'':id});
      } else {
        const view=hash==='#habit-salon/activity'?'activity':hash==='#habit-salon/notifications'?'notice':'community';
        const pending=openHomeRoute(view);
        if(hash.startsWith('#habit-salon/post/')) {
          const current=state.request;
          Promise.resolve(pending).then(()=>{
            if(location.hash==='#habit-salon' && current===state.request) window.Community.openListedPost(id);
          });
        }
      }
    }
    window.addEventListener('hashchange',()=>{
      if (!history.state?.page) handleLink();
    });
    handleLink();
  });
})();
