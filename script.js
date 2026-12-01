const menuButton = document.getElementById('menuBtn');
const mainNav = document.getElementById('nav');
menuButton?.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

function filterLibrary(selected) {
  const cards = document.querySelectorAll('#libraryCategories .category-card');
  let visible = 0;
  cards.forEach(card => {
    const show = selected === 'ทั้งหมด' || card.dataset.cat === selected;
    card.hidden = !show;
    if (show) visible++;
  });
  const empty = document.getElementById('libraryEmpty');
  if (empty) empty.hidden = visible > 0;
}
document.querySelectorAll('.filters button').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.filters button').forEach(item => item.classList.remove('active'));
    button.classList.add('active');
    filterLibrary(button.dataset.cat);
  });
});

document.querySelectorAll('#nav a').forEach(link => {
  link.addEventListener('click', () => {
    mainNav.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
});

document.getElementById('siteSearch')?.addEventListener('submit', event => {
  event.preventDefault();
  const query = document.getElementById('searchInput').value.trim().toLocaleLowerCase('th');
  document.querySelectorAll('#libraryCategories .category-card').forEach(card => {
    const text = card.textContent.toLocaleLowerCase('th');
    card.hidden = query !== '' && !text.includes(query);
  });
  const visible = [...document.querySelectorAll('#libraryCategories .category-card')].some(card => !card.hidden);
  const empty = document.getElementById('libraryEmpty');
  if (empty) empty.hidden = visible;
  document.getElementById('library').scrollIntoView({ behavior: 'smooth' });
});

/* Working main banner carousel */
(() => {
  const banner = document.getElementById('mainBanner');
  if (!banner) return;
  const slides = [...banner.querySelectorAll('[data-hero-slide]')];
  const dots = [...banner.querySelectorAll('.hero-dot')];
  if (!slides.length) return;
  let current = 0;
  let timer;
  const show = (index) => {
    current = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === current);
      slide.setAttribute('aria-hidden', String(i !== current));
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === current);
      dot.setAttribute('aria-current', i === current ? 'true' : 'false');
    });
  };
  const restart = () => {
    window.clearInterval(timer);
    timer = window.setInterval(() => show(current + 1), 5500);
  };
  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); restart(); }));
  banner.querySelector('.hero-prev')?.addEventListener('click', () => { show(current - 1); restart(); });
  banner.querySelector('.hero-next')?.addEventListener('click', () => { show(current + 1); restart(); });
  banner.addEventListener('mouseenter', () => window.clearInterval(timer));
  banner.addEventListener('mouseleave', restart);
  show(0);
  restart();
})();

/* Switch between novel and ebook views within the same catalog area */
(() => {
  const tabs = [...document.querySelectorAll('[data-catalog-tab]')];
  const novels = document.getElementById('novelsPanel');
  const ebooks = document.getElementById('ebooks');
  if (!tabs.length || !novels || !ebooks) return;
  const activate = (name) => {
    const showNovels = name === 'novels';
    novels.hidden = !showNovels;
    ebooks.hidden = showNovels;
    tabs.forEach(tab => {
      const active = tab.dataset.catalogTab === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
  };
  tabs.forEach(tab => tab.addEventListener('click', () => activate(tab.dataset.catalogTab)));
  activate('novels');
})();
