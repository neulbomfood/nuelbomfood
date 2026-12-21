const bgList = [
  "assets/img/background/close-up-white-flowering-plant-against-wall.jpg",
  "assets/img/background/still-life-minimalist-lifestyle.jpg",
  "assets/img/background/white-rose-blooming-against-wall.jpg",
  "assets/img/background/view-rose-flowers-condensed-glass.jpg",
  "assets/img/background/modern-minimalist-living-room.jpg"
];

// 개발 중 포인트 리셋 (주석 해제하여 사용)
// localStorage.removeItem('points');

// Local changes are recorded once, then retried against Firestore without
// adding the reward again. Read shared storage before every change: cached
// pages must never restore a balance that another page has already spent.
window.pointsManager = {
  currentPoints: 0,
  readBalance() {
    return Math.max(0, Number(localStorage.getItem('points')) || 0);
  },
  userId() {
    let id = localStorage.getItem('userId');
    if (!id) {
      id = 'user_' + Date.now() + '_' + Math.random().toString(36).slice(2, 11);
      localStorage.setItem('userId', id);
    }
    return id;
  },
  operationId() {
    return window.crypto?.randomUUID?.() || Date.now() + '_' + Math.random().toString(36).slice(2);
  },
  queueKey() { return `neulbom_point_queue_${this.userId()}`; },
  readQueue() {
    const saved = localStorage.getItem(this.queueKey());
    if (saved) return JSON.parse(saved);
    // Preserve existing on-device earnings on the first upgrade. This
    // baseline is accepted only once by the server, including after a coupon.
    const queue = [{ id: 'baseline', baseline: this.readBalance(), amount: 0, source: 'migration' }];
    localStorage.setItem(this.queueKey(), JSON.stringify(queue));
    return queue;
  },
  async acknowledge(id) {
    const apply = () => localStorage.setItem(this.queueKey(), JSON.stringify(this.readQueue().filter(item => item.id !== id)));
    if (navigator.locks) return navigator.locks.request(`neulbom-points-local-${this.userId()}`, apply);
    return apply();
  },
  async init() {
    this.currentPoints = this.readBalance();
    this.readQueue();
    this.updateAllDisplays();
    void this.syncPoints();
  },
  async syncPoints() {
    return window.pointsPersistence ? window.pointsPersistence.flush() : false;
  },
  async flushPending() { return this.syncPoints(); },
  async change(amount, source = 'quiz', actionId = null, absolute = false, evidence = null) {
    const apply = () => {
      const oldPoints = this.readBalance();
      const marker = actionId ? `neulbom_point_action_${this.userId()}_${actionId}` : null;
      if (marker && localStorage.getItem(marker)) {
        this.refreshFromStorage();
        return this.currentPoints;
      }
      const nextPoints = Math.max(0, absolute ? Number(amount) : oldPoints + Number(amount));
      if (!Number.isFinite(nextPoints)) throw new Error('Invalid point amount');
      const queue = this.readQueue();
      queue.push({ id: actionId ? `action_${actionId}` : this.operationId(),
        amount: nextPoints - oldPoints, source, actionId, evidence,
        beforePoints: oldPoints, afterPoints: nextPoints });
      localStorage.setItem(this.queueKey(), JSON.stringify(queue));
      localStorage.setItem('points', String(nextPoints));
      if (marker) localStorage.setItem(marker, 'true');
      this.currentPoints = nextPoints;
      this.updateAllDisplays();
      this.triggerPointsChange(oldPoints, nextPoints, nextPoints - oldPoints);
      void this.syncPoints();
      return nextPoints;
    };
    if (navigator.locks) return navigator.locks.request(`neulbom-points-local-${this.userId()}`, apply);
    return apply();
  },
  async addPoints(amount, source = 'quiz', actionId = null, evidence = null) {
    return this.change(amount, source, actionId, false, evidence);
  },
  async setPoints(value) { return this.change(value, 'adjustment', null, true); },
  getPoints() {
    this.currentPoints = this.readBalance();
    return this.currentPoints;
  },
  refreshFromStorage() {
    const oldPoints = this.currentPoints;
    this.currentPoints = this.readBalance();
    this.updateAllDisplays();
    if (oldPoints !== this.currentPoints) this.triggerPointsChange(oldPoints, this.currentPoints, this.currentPoints - oldPoints);
  },

  // 모든 포인트 표시 요소 업데이트
  updateAllDisplays() {
    const pointsElements = [
      '#points',                    // 메인/퀴즈 페이지
      '#habit-salon-my-point',      // 습관살롱
      '#currentPoints',             // 교환 모달
      '#modalCurrentPoints',        // 교환 모달2
      '#final-points'               // 퀴즈 완료
    ];
    
    pointsElements.forEach(selector => {
      const element = document.querySelector(selector);
      if (element) {
        if (selector === '#points' && element.closest('.quiz-balance')) {
          element.textContent = this.currentPoints.toLocaleString('ko-KR');
        } else {
          element.textContent = this.currentPoints;
        }
      }
    });
    
    // 전환 버튼 상태 업데이트
    this.updateExchangeButtons();
    
    // script.js의 points 변수도 동기화
    if (typeof window.points !== 'undefined') {
      window.points = this.currentPoints;
    }
  },
  
  // 전환 버튼 상태 업데이트
  updateExchangeButtons() {
    const exchangeButton = document.getElementById('exchange-button');
    const exchangePointsBtn = document.getElementById('exchangePointsBtn');
    const pointsInsufficient = document.getElementById('points-insufficient');
    
    const isEligible = this.currentPoints >= 5000;
    
    // 퀴즈/메인 페이지 전환 버튼
    if (exchangeButton) {
      const isHomeButton = exchangeButton.hasAttribute('data-home-exchange');
      exchangeButton.style.display = isHomeButton || isEligible ? 'block' : 'none';
      if (isHomeButton) exchangeButton.disabled = !isEligible || !!window.couponRequestBusy;
    }
    
    // 포인트 모달 전환 버튼
    if (exchangePointsBtn) {
      exchangePointsBtn.style.display = isEligible ? 'block' : 'none';
    }
    
    // 부족 알림
    if (pointsInsufficient) {
      pointsInsufficient.style.display = isEligible ? 'none' : 'block';
    }
  },
  
  // 포인트 변경 이벤트 발생
  triggerPointsChange(oldPoints, newPoints, change) {
    // 커스텀 이벤트 발생
    const event = new CustomEvent('pointsChanged', {
      detail: { oldPoints, newPoints, change }
    });
    window.dispatchEvent(event);
    
    console.log(`포인트 변경: ${oldPoints} → ${newPoints} (${change > 0 ? '+' : ''}${change})`);
  }
};

// A restored page must read the current shared balance, not its old memory.
function refreshStoredPoints() {
  window.pointsManager.refreshFromStorage();
  void window.pointsManager.syncPoints();
}
window.addEventListener('pageshow', refreshStoredPoints);
window.addEventListener('focus', refreshStoredPoints);
window.addEventListener('online', refreshStoredPoints);
window.addEventListener('storage', event => {
  if (event.key === 'points' || event.key === window.pointsManager.queueKey()) refreshStoredPoints();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshStoredPoints(); });

let currentIndex = 0;
let points = parseInt(localStorage.getItem('points')) || 0;
let questions = [];
let allQuestions = []; // 전체 문제 풀을 저장할 배열
let isAnswering = false;
let answerReady = false;
let startTime;
let correctAnswers = 0;

// 유튜브 영상 시청 완료 시 50P 지급 기능
let ytPlayer = null;
let currentVideoId = null;

function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) {
    return Promise.resolve();
  }
  return new Promise(resolve => {
    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    window.onYouTubeIframeAPIReady = resolve;
    document.body.appendChild(tag);
  });
}

function openVideoModal(videoId) {
  currentVideoId = videoId;
  loadYouTubeAPI().then(() => {
    if (ytPlayer) {
      ytPlayer.loadVideoById(videoId);
    } else {
      ytPlayer = new YT.Player('videoPlayer', {
        height: '220',
        width: '100%',
        videoId: videoId,
        playerVars: { rel: 0, modestbranding: 1 },
        events: {
          'onStateChange': onPlayerStateChange
        }
      });
    }
    document.getElementById('videoModal').showModal();
  });
}

function onPlayerStateChange(event) {
  if (event.data === YT.PlayerState.ENDED) {
    // 영상 끝까지 시청 시 포인트 지급 (중복 방지)
    const watchedVideos = JSON.parse(localStorage.getItem('watchedVideos') || '[]');
    if (!watchedVideos.includes(currentVideoId)) {
      addPoints(50, 'video');
      showToast('영상 시청 완료! +50P가 적립되었어요 🎉');
      watchedVideos.push(currentVideoId);
      localStorage.setItem('watchedVideos', JSON.stringify(watchedVideos));
    }
  }
}

// Installation promotion depends on the current entry context, not on
// whether a native app happens to be installed elsewhere on the device.
function isNeulbomAppContext() {
  const ua = navigator.userAgent || '';
  // Ad browsers are external visitors even though they also use a WebView.
  if (/Instagram|FBAN|FBAV|FB_IAB|FBIOS|KAKAOTALK|NAVER|Line\//i.test(ua)) return false;
  if (navigator.standalone === true ||
      window.matchMedia?.('(display-mode: standalone)').matches ||
      window.matchMedia?.('(display-mode: fullscreen)').matches) return true;
  if (/NeulbomQuizApp\//i.test(ua) ||
      /^android-app:\/\/(com\.neulbom\.neulbomquiz|io\.github\.neulbomfood\.twa)(?:\/|$)/i.test(document.referrer || '')) return true;

  // Existing MainActivity loads the home page with ?t=<currentTimeMillis>.
  // Remember only this WebView session so home -> quiz -> home stays in-app.
  // A generic WebView or an ordinary browser must not count as our app.
  if (!/Android/i.test(ua) || !/\bwv\b/i.test(ua)) return false;
  const nativeLaunch = /^\d{13}$/.test(new URLSearchParams(window.location.search).get('t') || '');
  try {
    if (nativeLaunch) sessionStorage.setItem('neulbomNativeAppSession', 'true');
    return nativeLaunch || sessionStorage.getItem('neulbomNativeAppSession') === 'true';
  } catch (_) {
    return nativeLaunch;
  }
}

function closeInstallBanner() {
  const banner = document.getElementById('install-banner');
  if (banner) { banner.hidden = true; banner.style.display = 'none'; }
  // Dismissal is not evidence of installation. Keep the existing preference.
  try { localStorage.setItem('installBannerShown', 'true'); } catch (_) {}
}

function showInstallBanner() {
  const inApp = isNeulbomAppContext();
  const banner = document.getElementById('install-banner');
  if (!banner) return;
  // The inline install card remains available even if the former overlay was dismissed.
  banner.hidden = inApp;
  banner.style.display = banner.hidden ? 'none' : 'block';
}

document.addEventListener('DOMContentLoaded', showInstallBanner);
window.addEventListener('pageshow', showInstallBanner);

document.addEventListener("DOMContentLoaded", async () => {
  // 통합 포인트 시스템 초기화
  await window.pointsManager.init();
  
  // 방문 포인트 지급
  giveDailyVisitPoints();
  // 맞춤 퀴즈 리마인드 메시지
  showDailyQuizReminder();

  // 현재 페이지가 quiz.html인 경우에만 퀴즈 관련 코드 실행
  if (window.location.pathname.includes('quiz.html')) {
    startTime = Date.now();
    try {
      if (!window.QuizPlay) throw new Error('Quiz interface unavailable');
      const files = ['health_quiz_set_all.json', 'quiz1.json', 'quiz2.json', 'quiz3.json'];
      const pages = await Promise.all(files.map(async file => {
        const response = await fetch(file);
        if (!response.ok) throw new Error(file + ' ' + response.status);
        return response.json();
      }));
      allQuestions = [...new Map(pages.flat().map(q => [q.question, q])).values()];
      if (!allQuestions.length) throw new Error('Empty quiz');
      selectNewQuestions();
      window.HomeQuiz?.openIn(questions);
      showQuestion();
      document.getElementById('loading').hidden = true;
      document.getElementById('quiz-box').removeAttribute('aria-busy');
    } catch (error) {
      console.error('퀴즈를 불러올 수 없습니다.', error);
      const status = document.getElementById('loading');
      status.textContent = '문제를 불러오지 못했어요.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = '다시 시도';
      retry.onclick = () => location.reload();
      status.append(retry);
    }
  }

  // 유튜브 영상 리스트는 숏츠 버튼 클릭 시에만 로딩
  // loadVideoList();
});

function showQuestion() {
  if (isAnswering) return;
  answerReady = false;
  const q = questions[currentIndex];
  if (!q) return finishQuiz();
  window.QuizPlay.show(q, currentIndex, (option, keyboard) => handleAnswer(option, q, keyboard));
}

async function handleAnswer(selected, question, keyboard = false) {
  // Hold this lock through the local point transaction. Animation and sound never award points.
  if (isAnswering || question !== questions[currentIndex] ||
      ![question.correct, ...question.wrong].includes(selected)) return;
  isAnswering = true;
  answerReady = false;
  const ok = selected === question.correct;
  window.QuizPlay.lock();
  const before = window.pointsManager.getPoints();
  let after;
  try {
    after = await addPoints(ok ? 15 : -5, 'quiz', null, {question: question.question, answer: selected});
  } catch (error) {
    console.error('포인트 저장 실패', error);
    isAnswering = false;
    window.QuizPlay.unlock();
    return;
  }
  if (ok) correctAnswers++;
  window.HomeQuiz?.answered?.(question.question);
  answerReady = true;
  window.QuizPlay.result(question, selected, before, after, keyboard);
}

function nextQuestion() {
  if (!isAnswering || !answerReady) return;
  answerReady = false;
  currentIndex++;
  isAnswering = false;
  showQuestion();
  window.scrollTo(0, 0);
  if (currentIndex < questions.length) document.getElementById('question').focus({ preventScroll: true });
}

function finishQuiz() {
  const quizBox = document.getElementById('quiz-box');
  const quizComplete = document.getElementById('quiz-complete');
  const timeTaken = Math.floor((Date.now() - startTime) / 1000);
  const accuracy = Math.round((correctAnswers / currentIndex) * 100);
  
  const currentPoints = window.pointsManager ? window.pointsManager.getPoints() : points;
  document.getElementById('final-points').textContent = currentPoints;
  document.getElementById('accuracy').textContent = accuracy;
  document.getElementById('time-taken').textContent = timeTaken;
  
  quizBox.style.display = 'none';
  quizComplete.style.display = 'block';
  
  // 환전 버튼 표시 조건
  const exchangeBox = document.getElementById('exchange-box');
  if (currentPoints >= 5000) {
    exchangeBox.style.display = 'block';
    exchangeBox.innerHTML = `
      <div style="margin-bottom: 16px">
        🎉 축하합니다! ${currentPoints}P를 모으셨네요!<br/>
        홈에서 적립금 전환과 쿠폰 신청을 확인해 보세요.
      </div>
      <button onclick="requestExchange()" class="primary-button">
        포인트 전환하기
      </button>
    `;
  } else {
    exchangeBox.style.display = 'block';
    exchangeBox.innerHTML = `
      <div style="color: #666; margin: 16px 0">
        5,000P부터 포인트를 전환할 수 있어요!<br/>
        (현재 ${currentPoints}P / 목표 5,000P)
      </div>
    `;
  }
  
  // 통계 카드 애니메이션
  const statCards = document.querySelectorAll('.stat-card');
  statCards.forEach((card, index) => {
    setTimeout(() => {
      card.classList.add('fade-in');
    }, index * 200);
  });

  // 퀴즈 결과 저장 및 다음날 맞춤 메시지 표시 기능
  saveQuizResult(accuracy, null);
}

function requestExchange() {
  // The home service records the request before deducting points. Quiz screens
  // use the same entry point instead of clearing points without a receipt.
  if (document.querySelector('[data-home-exchange]')) {
    if (window.showSalonToast) window.showSalonToast('신청 화면을 준비 중이에요. 잠시 후 다시 눌러주세요.', 'warning');
    return;
  }
  window.location.href = 'index.html#coupon-request';
}

// 새로운 문제 선택 함수
function selectNewQuestions() {
  // 모든 문제를 랜덤으로 섞기
  questions = window.QuizPlay.shuffle(allQuestions);
}

// 계속 풀기 함수 수정
function continueQuiz() {
  const quizBox = document.getElementById('quiz-box');
  const quizComplete = document.getElementById('quiz-complete');
  
  // 새로운 문제 선택
  selectNewQuestions();
  currentIndex = 0;
  startTime = Date.now();
  correctAnswers = 0;
  
  quizComplete.style.display = 'none';
  quizBox.style.display = 'block';
  
  showQuestion();
  window.scrollTo(0, 0);
}

// 홈으로 돌아가기 함수 추가
function goHome() {
  window.location.href = 'index.html';
}

function showToast(message, customClass) {
  const homeAttendance = document.getElementById('home-attendance');
  if (customClass === 'attendance' && homeAttendance && document.body.classList.contains('home-active')) {
    homeAttendance.textContent = message.trim();
    return;
  }
  const toast = document.createElement('div');
  toast.className = 'toast-message' + (customClass ? ' ' + customClass : '');
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('show');
  }, 100);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => {
      document.body.removeChild(toast);
    }, 600);
  }, customClass === 'attendance' ? 1800 : 3000);
}

async function copyInstallLink() {
  const url = document.getElementById('app-install-link').href;
  try {
    await navigator.clipboard.writeText(url);
    showToast('설치 링크를 복사했어요. 링크 복사는 적립 대상에서 제외돼요.');
  } catch {
    window.prompt('설치 링크를 복사해주세요.', url);
  }
}

function giveDailyVisitPoints() {
  const today = new Date().toISOString().slice(0, 10); // 'YYYY-MM-DD'
  const lastVisit = localStorage.getItem('lastVisitDate');
  if (lastVisit !== today) {
    addPoints(100, 'visit', `visit_${today}`);
    showToast('출석 완료  +100P', 'attendance');
    localStorage.setItem('lastVisitDate', today);
  }
}

// 퀴즈 결과 저장 및 다음날 맞춤 메시지 표시 기능
function saveQuizResult(score, lastWrongCategory) {
  const today = new Date().toISOString().slice(0, 10);
  localStorage.setItem('lastQuizDate', today);
  localStorage.setItem('lastScore', score);
  if (lastWrongCategory) {
    localStorage.setItem('lastWrongCategory', lastWrongCategory);
  }
}

function showDailyQuizReminder() {
  const today = new Date().toISOString().slice(0, 10);
  const lastQuizDate = localStorage.getItem('lastQuizDate');
  const lastScore = localStorage.getItem('lastScore');
  const lastWrongCategory = localStorage.getItem('lastWrongCategory');
  const lastReminderDate = localStorage.getItem('lastReminderDate');
  // 오늘 이미 리마인드 메시지를 본 적이 없고, 마지막 퀴즈가 오늘이 아니면
  if (lastQuizDate && lastQuizDate !== today && lastReminderDate !== today) {
    let msg = '';
    if (lastWrongCategory) {
      msg = `어제 ${lastWrongCategory} 문제 틀리셨죠? 오늘 다시 도전해보세요!`;
    } else if (lastScore) {
      msg = `어제 정답률이 ${lastScore}%였어요. 오늘 80%에 도전해보세요!`;
    } else {
      msg = '어제 퀴즈 복습, 오늘 다시 도전해보세요!';
    }
    showToast(msg);
    localStorage.setItem('lastReminderDate', today);
  }
}

// 기존 addPoints 함수를 통합 시스템으로 리다이렉트
async function addPoints(amount, source = 'quiz', actionId = null, evidence = null) {
  return window.pointsManager.addPoints(amount, source, actionId, evidence);
}

function showShortsSection() {
  const section = document.getElementById('shorts-section');
  if (section) {
    section.style.display = 'block';
    section.scrollIntoView({behavior: 'smooth'});
  }
}

function openVideoFullScreen(videoId) {
  const section = document.getElementById('shorts-section');
  section.innerHTML = `
    <div id="fullscreenVideoWrap" style="width:100vw; max-width:100vw; height:calc(100vh - 60px); display:flex; flex-direction:column; align-items:center; justify-content:center; background:#111;">
      <iframe id="fullscreenYoutube" width="100%" height="100%" style="flex:1; min-height:300px; border:none;" src="https://www.youtube.com/embed/${videoId}?autoplay=1&playsinline=1" allowfullscreen></iframe>
      <button onclick="loadVideoList()" class="secondary-button" style="margin:24px auto 0 auto;display:block;">← 목록으로</button>
    </div>
  `;
  // FullScreen API 적용
  setTimeout(() => {
    const wrap = document.getElementById('fullscreenVideoWrap');
    if (wrap && wrap.requestFullscreen) {
      wrap.requestFullscreen();
    } else if (wrap && wrap.webkitRequestFullscreen) {
      wrap.webkitRequestFullscreen();
    } else if (wrap && wrap.mozRequestFullScreen) {
      wrap.mozRequestFullScreen();
    } else if (wrap && wrap.msRequestFullscreen) {
      wrap.msRequestFullscreen();
    }
  }, 100);
}

function loadVideoList() {
  fetch('./videos.json')
    .then(res => res.json())
    .then(videos => {
      const section = document.getElementById('shorts-section');
      if (!section) {
        console.log('shorts-section 엘리먼트가 없음 - 스킵');
        return;
      }
      
      section.innerHTML = `
        <h3 class="video-title">🎥 1분 건강 숏츠</h3>
        <ul id="videoList" class="video-list"></ul>
        <button onclick="goBackMain()" class="secondary-button" style="margin-top:20px;">← 뒤로가기</button>
      `;
      const list = document.getElementById('videoList');
      if (!list) {
        console.log('videoList 엘리먼트가 없음 - 스킵');
        return;
      }
      
      videos.forEach(video => {
        const li = document.createElement('li');
        li.className = 'video-item';
        li.innerHTML = `
          <div class="video-card">
            <img src="https://img.youtube.com/vi/${video.id}/hqdefault.jpg" alt="썸네일" class="video-thumb">
            <div class="video-info">
              <div class="video-title-text">${video.title}</div>
              <span class="play-arrow">▶</span>
            </div>
          </div>
        `;
        li.onclick = () => openVideoFullScreen(video.id);
        list.appendChild(li);
      });
    })
    .catch(error => {
      console.log('videos.json 로드 실패:', error);
    });
}

function goToShorts() {
  // 간단한 show/hide 방식
  document.getElementById('main-section').style.display = 'none';
  document.getElementById('shorts-section').style.display = 'block';
  history.pushState({page: 'shorts'}, '', '#shorts');
  
  // 비디오 목록 로드
  loadVideoList();
}

function goBackMain() {
  // 확실하게 메인 페이지 표시
  document.getElementById('main-section').style.display = 'block';
  document.getElementById('shorts-section').style.display = 'none';
  
  // 습관살롱도 숨기기 (혹시나 해서)
  const habitSalonMain = document.getElementById('habit-salon-main');
  if (habitSalonMain) {
    habitSalonMain.style.display = 'none';
  }
  
  history.back();
}

// script.js의 popstate 이벤트는 index.html에서 처리하므로 제거

// Android 뒤로가기 키 감지 (간단 버전)
document.addEventListener('keydown', function(event) {
  if (event.keyCode === 4 || event.key === 'Escape') {
    event.preventDefault();
    console.log('📱 하드웨어 뒤로가기 키 감지');
    history.back();
    return false;
  }
});

// script.js 간단화 완료 - 모든 복잡한 NavigationManager 제거
console.log('✅ script.js 로드 완료 - 간단한 뒤로가기 지원');
