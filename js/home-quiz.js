// Lightweight home picks. Keep the full question banks on the quiz page.
(() => {
  const topics = [
    ['잠과 휴식', 'DdlnLw3Tcp0', [
      '늦고 긴 낮잠이 밤잠에 영향을 주는 이유는?',
      '잠들기 전 술이 만드는 흔한 착각은?',
      '침대에서 휴대폰을 1시간 보고 7시간 잤다면 수면시간은?',
      '휴대폰의 야간 모드를 켜면 잠들기 전 사용의 영향이 모두 없어질까요?',
      '수면에 좋은 방 온도를 하나로 정하기 어려운 이유는?',
      '낮잠에서 깬 직후 멍한 상태를 부르는 말은?'
    ]],
    ['걷기와 운동', 'DEjHn4lS5Fk', [
      '하루 1만 보를 못 채우면 걷기의 건강 효과가 없을까요?',
      '식후 잠깐 걷기가 혈당 관리에 도움이 될 수 있는 이유는?',
      '걷기 속도를 만드는 두 요소는?',
      '운동 뒤 스트레칭에 기대할 수 있는 효과를 가장 정확히 말한 것은?',
      '물속 걷기가 지상 걷기보다 무릎의 체중 부담을 덜 수 있는 이유는?',
      '기분이 가라앉은 날 산책을 해 보려 한다. 현실적인 기대는?'
    ]],
    ['커피와 음료', 'CrIOvg0PF9a', [
      '카페인이 있는 커피도 수분 섭취에 포함될까?',
      '디카페인 커피를 고를 때 맞는 이해는?',
      '같은 샷에 물만 더한 아메리카노의 카페인 총량은?',
      '다음 중 원래 카페인이 없는 차는?',
      '허브차 블렌드에서 카페인을 확인하려면?',
      '커피를 마시는 시각을 정할 때 생각할 특성은?'
    ]],
    ['눈과 화면', 'DLE-Kqxy0Wk', [
      '화면에 집중하면 눈이 뻑뻑해지는 이유 중 하나는?',
      '모니터 화면 중앙을 볼 때 턱이 들려요. 먼저 조정해 볼 것은?',
      '오래 화면을 본 뒤 눈이 피곤할 때 쉬는 방법은?',
      '눈물이 단순한 물과 다른 점 중 하나는?',
      '밤에 화면 밝기를 \'무조건 70%\'로 맞추면 편할까? 더 나은 기준은?',
      '화면을 보느라 고개를 오래 숙일 때 부담이 가는 부위는?'
    ]],
    ['식사와 간식', 'B5Cz6sSHW7q', [
      '사과 껍질을 벗겼으니 식이섬유는 전부 없어졌을까?',
      '시리얼로 아침을 먹으려 한다. 식사 구성을 보완할 선택은?',
      '식사 중 물을 조금 마시면 소화가 망가질까?',
      '한 끼 단백질이 부족한 날 간식으로 보완할 수 있는 것은?',
      '밥을 빨리 먹는 편이라 천천히 씹으려 한다. 적절한 목표는?',
      '간식이 당길 때 물을 마시면 배고픔이 모두 해결될까?'
    ]],
    ['주방과 보관', 'B6-LYTvnNoX', [
      '냉장고에서 생고기 팩을 아래쪽에 두는 이유는?',
      '냉장고를 너무 꽉 채울 때 문제가 되는 것은?',
      '장보기에서 냉장·냉동식품을 마지막에 담는 이유는?',
      '찬물로 해동할 때 식품을 밀봉하는 이유는?',
      '냉장고 문 쪽보다 안쪽의 장점은?',
      '냉동으로 모든 미생물이 사라지지 않는 이유는?'
    ]],
    ['생활 습관', 'DfCPD0OzizE', [
      '흐린 날에도 자외선 차단을 생각하는 이유는?',
      '칫솔질을 오래 하는데도 치실을 따로 권하는 이유는?',
      '시끄러운 곳에서 이어폰 볼륨이 커지는 이유는?',
      '사용한 칫솔을 집에서 보관하는 방법으로 더 적절한 것은?',
      '양치 뒤 스트레칭을 연결하는 습관법의 핵심은?',
      '겨울철 난방으로 실내가 건조하게 느껴지는 이유는?'
    ]],
    ['내 몸의 기록', 'DakHdwMFKZS', [
      '집에서 혈압을 여러 날 비슷한 조건으로 재어 기록하는 이유는?',
      '혈압 측정 때 팔 높이의 기준은?',
      '습관대로 다리를 꼬고 혈압을 재려 한다. 측정 전 바꾸어야 할 자세는?',
      '커피를 마신 직후 혈압을 재니 높다. 평소 혈압을 기록하려면?',
      '혈압계 커프가 너무 작을 때 생길 수 있는 문제는?',
      '평소 가정혈압을 비교하기 좋은 측정 조건은?'
    ]]
  ];

  const day = () => Math.floor((Date.now() + 9 * 3600000) / 86400000);
  // A stable shuffled order lets each day advance without repeats or a network request.
  function mixedOrder(items, key) {
    function rank(item) {
      let hash = 2166136261;
      for (const char of key(item)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
      return hash >>> 0;
    }
    return items.map(item => ({ item, rank: rank(item) }))
      .sort((a, b) => a.rank - b.rank).map(entry => entry.item);
  }
  const groups = mixedOrder(topics, topic => topic[0]).map(([label, cover, questions]) =>
    mixedOrder(questions, question => question).map(title => ({ title, label, cover })));
  // Interleave topics so consecutive recommendations have different subjects.
  const picks = groups[0].flatMap((_, i) => groups.map(group => group[i]));
  const completionKey = 'neulbomHomeQuizCompletedSlot';
  let opened = null;
  function lastCompleted() {
    try {
      const saved = JSON.parse(localStorage.getItem(completionKey));
      if (Number.isSafeInteger(saved?.slot) && Number.isSafeInteger(saved?.day)) return saved;
    } catch {}
    return null;
  }
  function today() {
    const now = day();
    const completed = lastCompleted();
    const slot = completed ? Math.max(now, completed.slot + 1 + Math.max(0, now - completed.day)) : now;
    return { ...picks[slot % picks.length], slot };
  }
  window.HomeQuiz = {
    today, day, mixedOrder,
    openIn(bank) {
      const params = new URLSearchParams(location.search);
      if (params.get('from') !== 'home') return;
      const current = today();
      // Honor a card left open across midnight, but do not replay a finished card.
      const slot = params.has('pick') ? Number(params.get('pick')) : current.slot;
      if (!Number.isSafeInteger(slot) || slot <= (lastCompleted()?.slot || 0) || slot > current.slot) return;
      const pick = picks[slot % picks.length];
      const index = bank.findIndex(q => q.question === pick.title);
      if (index < 0) return;
      [bank[0], bank[index]] = [bank[index], bank[0]];
      opened = { title: pick.title, slot };
    },
    answered(title) {
      if (opened?.title !== title) return;
      if (opened.slot > (lastCompleted()?.slot || 0)) {
        try { localStorage.setItem(completionKey, JSON.stringify({slot: opened.slot, day: day()})); } catch {}
      }
      opened = null;
    }
  };
})();
