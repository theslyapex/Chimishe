(() => {
  const grid = document.getElementById('game-grid');
  const count = document.getElementById('game-count');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const menuToggle = document.querySelector('.mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  if (menuToggle && mobileMenu) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      mobileMenu.hidden = isOpen;
      menuToggle.setAttribute('aria-label', isOpen ? 'باز کردن منو' : 'بستن منو');
    });
    mobileMenu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
      mobileMenu.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'باز کردن منو');
    }));
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !mobileMenu.hidden) {
        mobileMenu.hidden = true;
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.focus();
      }
    });
  }

  if (!grid) return;
  let items = [];
  let active = 'all';
  const labels = {quiz:'آزمون',knowledge:'دانستنی',poll:'انتخاب سخت',challenge:'چالش مهارتی',history:'تاریخ و نبردها'};
  const iconFallbacks = {
    'wwi-origins':'🪖',
    'wwi-endgame':'🕊️',
    'iran-modern-wars':'🇮🇷',
    'crusades':'⚔️',
    'napoleonic-wars':'👑',
    'punic-wars':'🏛️',
    'hundred-years-war':'🛡️'
  };
  const iconUrls = {
    'astronomy-frontier':'https://img.icons8.com/ios/100/planet.png',
    'ocean-depths':'https://img.icons8.com/ios/100/waves.png',
    'human-body':'https://img.icons8.com/ios/100/heart-with-pulse.png',
    'inventions-timeline':'https://img.icons8.com/ios/100/light-on.png',
    'greek-mythology':'https://img.icons8.com/ios/100/greek-pillar.png',
    'economics-basics':'https://img.icons8.com/ios/100/combo-chart.png',
    'risk-style':'https://img.icons8.com/ios/100/theatre-mask.png',
    'curious-facts':'https://img.icons8.com/ios/100/brain.png',
    'brain-quick':'https://img.icons8.com/ios/100/puzzle.png',
    'hard-choice':'https://img.icons8.com/ios/100/scales.png',
    'world-history-arena':'https://img.icons8.com/ios/100/greek-pillar.png',
    'science-lab':'https://img.icons8.com/ios/100/atom.png',
    'world-geography-pro':'https://img.icons8.com/ios/100/globe.png',
    'tech-frontier':'https://img.icons8.com/ios/100/code.png',
    'logic-detective':'https://img.icons8.com/ios/100/search--v1.png',
    'reaction-test':'https://img.icons8.com/ios/100/lightning-bolt.png',
    'memory-sequence':'https://img.icons8.com/ios/100/brain.png',
    'math-sprint':'https://img.icons8.com/ios/100/calculator.png',
    'wwi-origins':'https://img.icons8.com/ios/100/world-war-i.png',
    'wwi-endgame':'https://img.icons8.com/ios/100/peace.png',
    'wwii-europe':'https://img.icons8.com/ios/100/tank.png',
    'wwii-pacific':'https://img.icons8.com/ios/100/battleship.png',
    'vietnam-war':'https://img.icons8.com/ios/100/helicopter.png',
    'greco-persian-wars':'https://img.icons8.com/ios/100/greek-pillar.png',
    'iran-ancient-battles':'https://img.icons8.com/ios/100/shield.png',
    'iran-medieval-battles':'https://img.icons8.com/ios/100/sword.png',
    'alexander-campaigns':'https://img.icons8.com/ios/100/sword.png',
    'crusades':'https://img.icons8.com/ios/100/medieval.png',
    'napoleonic-wars':'https://img.icons8.com/ios/100/napoleon.png',
    'punic-wars':'https://img.icons8.com/ios/100/roman-helmet.png',
    'korean-war':'https://img.icons8.com/ios/100/soldier.png',
    'mongol-invasion-iran':'https://img.icons8.com/ios/100/archer.png',
    'ottoman-safavid-wars':'https://img.icons8.com/ios/100/castle.png',
    'hundred-years-war':'https://img.icons8.com/ios/100/crossed-swords.png',
    'iran-modern-wars':'https://img.icons8.com/ios/100/iran.png'
  };
  const dateKey = date => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  const yesterdayKey = () => { const date = new Date(); date.setDate(date.getDate()-1); return dateKey(date); };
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
    link.innerHTML = (completedToday ? 'مرور چالش امروز' : 'شروع چالش') + ' <img src="https://img.icons8.com/ios/50/' + (completedToday ? 'eye' : 'play') + '.png" alt="" width="18" height="18" loading="eager">';
    streak.textContent = new Intl.NumberFormat('fa-IR').format(activeStreak);
    status.textContent = completedToday ? 'چالش امروز تکمیل شده، فردا برای ادامه زنجیره برگرد!' : activeStreak > 0 ? 'امروز هم بازی کن تا زنجیره ' + new Intl.NumberFormat('fa-IR').format(activeStreak) + ' روزه‌ات حفظ شود.' : 'با تکمیل چالش امروز، زنجیره‌ات شروع می‌شود.';
  };
  const render = () => {
    const visible = items.filter(item => active === 'all' || item.category === active);
    if (count) count.textContent = new Intl.NumberFormat('fa-IR').format(visible.length) + ' بازی برای انتخاب';
    if (!visible.length) {
      grid.innerHTML = '<p class="empty-state">فعلاً بازی‌ای در این دسته نداریم.</p>';
      return;
    }
    grid.innerHTML = visible.map((item,index) => {
      const icon = iconUrls[item.id] || iconUrls['brain-quick'];
      const fallbackIcon = iconFallbacks[item.id] || '🎮';
      const href = item.page || '/play.html?id=' + encodeURIComponent(item.id);
      return `<a class="game-card ${index === 0 ? 'game-card-featured' : ''}" href="${href}">
        <div class="game-card-top"><span class="game-icon"><img class="game-card-icon-image" src="${icon}" alt="" width="34" height="34" loading="lazy" data-fallback="${fallbackIcon}"></span><span class="game-tag">${labels[item.category] || 'بازی'}</span></div>
        <div class="game-card-copy"><h3>${item.title}</h3><p>${item.description}</p></div>
        <div class="game-card-bottom"><span><img class="mini-icon" src="https://img.icons8.com/ios/50/clock--v1.png" alt="" width="15" height="15"> ${new Intl.NumberFormat('fa-IR').format(item.duration)} دقیقه</span><b>شروع بازی <img src="https://img.icons8.com/ios/50/long-arrow-left.png" alt="" width="17" height="17"></b></div>
      </a>`;
    }).join('');
    grid.querySelectorAll('.game-card-icon-image').forEach(iconImage => {
      iconImage.addEventListener('error', () => {
        const fallback = document.createElement('span');
        fallback.className = 'game-icon-fallback';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.textContent = iconImage.dataset.fallback || '🎮';
        iconImage.replaceWith(fallback);
      }, { once: true });
    });
    grid.querySelectorAll('.game-card').forEach(card => {
      card.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--pointer-x', ((event.clientX - rect.left) / rect.width * 100) + '%');
        card.style.setProperty('--pointer-y', ((event.clientY - rect.top) / rect.height * 100) + '%');
      });
    });
  };
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('active', el === button));
    active = button.dataset.filter;
    render();
  }));
  fetch('/data/games.json?v=20261204-games4').then(response => {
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