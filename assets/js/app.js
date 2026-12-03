(() => {
  const grid = document.getElementById('game-grid');
  const count = document.getElementById('game-count');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (!grid) return;

  let items = [];
  let active = 'all';
  const labels = {quiz:'آزمون',knowledge:'دانستنی',poll:'انتخاب سخت'};
  const iconUrls = {
    'risk-style':'https://img.icons8.com/ios7/48/theatre-mask.png',
    'curious-facts':'https://img.icons8.com/ios7/48/brain.png',
    'brain-quick':'https://img.icons8.com/ios7/48/puzzle.png',
    'hard-choice':'https://img.icons8.com/ios7/48/scales--v1.png'
  };
  const dateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const yesterdayKey = () => {
    const date = new Date();
    date.setDate(date.getDate()-1);
    return dateKey(date);
  };
  const readDailyState = () => {
    try { return JSON.parse(localStorage.getItem('chimishe.daily.v1') || '{}'); }
    catch (_) { return {}; }
  };
  const renderDaily = () => {
    const title = document.getElementById('daily-title');
    const description = document.getElementById('daily-description');
    const link = document.getElementById('daily-link');
    const streak = document.getElementById('daily-streak');
    const status = document.getElementById('daily-status');
    if (!title || !description || !link || !streak || !status || !items.length) return;

    const today = new Date();
    const key = dateKey(today);
    const dayNumber = Math.floor(Date.UTC(today.getFullYear(),today.getMonth(),today.getDate()) / 86400000);
    const dailyGame = items[dayNumber % items.length];
    const state = readDailyState();
    const activeStreak = state.lastCompleted === key || state.lastCompleted === yesterdayKey() ? Number(state.streak || 0) : 0;
    const completedToday = state.lastCompleted === key;

    title.textContent = dailyGame.title;
    description.textContent = dailyGame.description + ' این بازی، چالش منتخب امروز است.';
    link.href = (dailyGame.page || '/play.html?id=' + encodeURIComponent(dailyGame.id)) + (dailyGame.page ? '?daily=1' : '&daily=1');
    link.innerHTML = completedToday ? 'مرور چالش امروز <span>←</span>' : 'شروع چالش <span>←</span>';
    streak.textContent = new Intl.NumberFormat('fa-IR').format(activeStreak);
    status.textContent = completedToday
      ? 'چالش امروز تکمیل شده، فردا برای ادامه زنجیره برگرد!'
      : activeStreak > 0
        ? 'امروز هم بازی کن تا زنجیره ' + new Intl.NumberFormat('fa-IR').format(activeStreak) + ' روزه‌ات حفظ شود.'
        : 'با تکمیل چالش امروز، زنجیره‌ات شروع می‌شود.';
  };

  const render = () => {
    const visible = items.filter(item => active === 'all' || item.category === active);
    count.textContent = new Intl.NumberFormat('fa-IR').format(visible.length) + ' بازی برای انتخاب';
    if (!visible.length) {
      grid.innerHTML = '<p class="empty-state">فعلاً بازی‌ای در این دسته نداریم.</p>';
      return;
    }
    grid.innerHTML = visible.map(item => `<a class="game-card" href="${item.page || `/play.html?id=${encodeURIComponent(item.id)}` }">
      <div class="game-card-top"><span class="game-icon" aria-hidden="true"><img src="${iconUrls[item.id] || iconUrls['brain-quick']}" alt="" width="28" height="28" loading="lazy"></span><span class="game-tag">${labels[item.category] || 'بازی'}</span></div>
      <h3>${item.title}</h3><p>${item.description}</p>
      <div class="game-card-bottom"><span><img class="mini-icon" src="https://img.icons8.com/ios7/48/clock--v1.png" alt="" width="14" height="14"> ${new Intl.NumberFormat('fa-IR').format(item.duration)} دقیقه</span><b>شروع بازی ←</b></div>
    </a>`).join('');
  };

  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('active', el === button));
    active = button.dataset.filter;
    render();
  }));

  fetch('/data/games.json').then(response => {
    if (!response.ok) throw new Error('content');
    return response.json();
  }).then(data => {
    items = data.games || [];
    render();
    renderDaily();
  }).catch(() => {
    grid.innerHTML = '<p class="empty-state">بارگذاری بازی‌ها انجام نشد. صفحه را دوباره بارگذاری کن.</p>';
  });
})();