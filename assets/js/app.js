(() => {
  const grid = document.getElementById('game-grid');
  const count = document.getElementById('game-count');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (!grid) return;
  let items = [];
  let active = 'all';
  const labels = {quiz:'آزمون',knowledge:'دانستنی',poll:'انتخاب سخت'};
  const render = () => {
    const visible = items.filter(item => active === 'all' || item.category === active);
    count.textContent = visible.length + ' بازی برای انتخاب';
    if (!visible.length) { grid.innerHTML = '<p class="empty-state">فعلاً بازی‌ای در این دسته نداریم.</p>'; return; }
    grid.innerHTML = visible.map(item => `<a class="game-card" href="${item.page || `/play.html?id=${encodeURIComponent(item.id)}`} ">
      <div class="game-card-top"><span class="game-icon" aria-hidden="true">${item.icon}</span><span class="game-tag">${labels[item.category] || 'بازی'}</span></div>
      <h3>${item.title}</h3><p>${item.description}</p>
      <div class="game-card-bottom"><span>◷ ${item.duration} دقیقه</span><b>شروع بازی ←</b></div>
    </a>`).join('');
  };
  document.querySelectorAll('[data-filter]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-filter]').forEach(el => el.classList.toggle('active', el === button));
    active = button.dataset.filter; render();
  }));
  fetch('/data/games.json').then(response => { if (!response.ok) throw new Error('content'); return response.json(); })
    .then(data => { items = data.games || []; render(); })
    .catch(() => { grid.innerHTML = '<p class="empty-state">بارگذاری بازی‌ها انجام نشد. صفحه را دوباره بارگذاری کن.</p>'; });
})();