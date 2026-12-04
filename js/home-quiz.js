// The home feature only chooses the opening question. Scoring stays in the quiz.
(() => {
  const questions = [
    '땅콩버터 위에 기름층이 뜨는 현상은?',
    '견과를 냉장 보관할 때 밀폐하는 이유는?',
    '통견과보다 견과가루를 빨리 쓰는 이유는?',
    '비타민 E를 챙기기 좋은 견과는?',
    '견과 중 비교적 전분이 많아 포슬포슬한 것은?',
    '견과에서 페인트 같은 냄새가 나는 이유는?',
    '피칸은 모양과 맛이 특히 어떤 견과와 비슷할까?'
  ];
  const dayInKorea = () => Math.floor((Date.now() + 9 * 3600000) / 86400000);
  const openedKey = 'neulbomHomeFeaturedQuizDay';
  window.HomeQuiz = {
    today() {
      const day = dayInKorea();
      try {
        if (localStorage.getItem(openedKey) === String(day)) return null;
      } catch { return null; }
      return questions[day % questions.length];
    },
    openIn(bank) {
      if (new URLSearchParams(location.search).get('from') !== 'home') return;
      const question = this.today();
      const index = question ? bank.findIndex(item => item.question === question) : -1;
      if (index < 0) return;
      try { localStorage.setItem(openedKey, String(dayInKorea())); } catch { return; }
      [bank[0], bank[index]] = [bank[index], bank[0]];
    }
  };
})();
