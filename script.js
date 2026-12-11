const menuButton = document.getElementById('menuBtn');
const mainNav = document.getElementById('nav');
menuButton?.addEventListener('click', () => {
  const isOpen = mainNav?.classList.toggle('open') ?? false;
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

function filterLibrary(selected) {
  const liveList = document.getElementById('liveNovels');
  if (liveList && typeof window.filterLiveNovels === 'function') {
    window.activeNovelCategory = selected;
    window.filterLiveNovels();
    return;
  }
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
    mainNav?.classList.remove('open');
    menuButton?.setAttribute('aria-expanded', 'false');
  });
});

document.getElementById('siteSearch')?.addEventListener('submit', event => {
  event.preventDefault();
  const query = document.getElementById('searchInput')?.value.trim().toLocaleLowerCase('th') || '';
  if (document.getElementById('liveNovels')) {
    window.novelSearchQuery = query;
    window.filterLiveNovels?.();
    document.getElementById('liveNovels')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  document.querySelectorAll('#libraryCategories .category-card').forEach(card => {
    const text = card.textContent.toLocaleLowerCase('th');
    card.hidden = query !== '' && !text.includes(query);
  });
  const visible = [...document.querySelectorAll('#libraryCategories .category-card')].some(card => !card.hidden);
  const empty = document.getElementById('libraryEmpty');
  if (empty) empty.hidden = visible;
  document.getElementById('libraryCategories')?.scrollIntoView({ behavior: 'smooth' });
});

/* Main banner slider: keep the existing homepage slide text and links */
const heroSlides = [
  {title:'เปิดประตูสู่โลก<br><em>แห่งจินตนาการ</em>',description:'พื้นที่เล็ก ๆ ที่รวมเรื่องราวแสนอบอุ่น ความรัก การผจญภัย และนักเขียนมากความสามารถไว้ด้วยกัน',primary:'เลือกนิยายที่ใช่',primaryHref:'#recommended',secondary:'พื้นที่ของนักเขียน',secondaryHref:'#authors'},
  {title:'เรื่องราวดี ๆ <br><em>รอให้คุณค้นพบ</em>',description:'เลือกอ่านนิยายหลากหลายแนว และค้นพบเรื่องโปรดเรื่องใหม่ได้ที่บ้านจิ๋วแจ๋ว',primary:'ไปคลังนิยาย',primaryHref:'#library',secondary:'แนะนำอีบุ๊ก',secondaryHref:'#ebooks'},
  {title:'พื้นที่แห่งความฝัน<br><em>ของนักเขียนทุกคน</em>',description:'พบกับผลงานจากนักเขียน และพื้นที่ประชาสัมพันธ์เรื่องราวที่คุณอยากแบ่งปัน',primary:'แนะนำนักเขียน',primaryHref:'#authors',secondary:'ฝากโปรโมตนิยาย',secondaryHref:'#recommended'}
];
document.querySelectorAll('.hero-dot').forEach(dot => {
  dot.addEventListener('click', () => {
    const slide = heroSlides[Number(dot.dataset.slide)];
    if (!slide) return;
    const title = document.getElementById('heroTitle');
    const description = document.getElementById('heroDescription');
    const primary = document.getElementById('heroPrimary');
    const secondary = document.getElementById('heroSecondary');
    if (title) title.innerHTML = slide.title;
    if (description) description.textContent = slide.description;
    if (primary) { primary.textContent = slide.primary; primary.href = slide.primaryHref; }
    if (secondary) { secondary.textContent = slide.secondary; secondary.href = slide.secondaryHref; }
    document.querySelectorAll('.hero-dot').forEach(item => item.classList.toggle('active', item === dot));
  });
});

/* Supabase: public read-only novel list */
(async () => {
  const status = document.getElementById('supabaseStatus');
  const list = document.getElementById('liveNovels');
  if (!status || !list) return;

  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  let allNovels = [];

  const pick = (row, keys) => {
    for (const key of keys) {
      if (row[key] != null && String(row[key]).trim()) return row[key];
    }
    return '';
  };
  const categoryOf = row => pick(row, ['category', 'genre', 'category_name', 'novel_category', 'genres', 'type']);
  const normalize = value => String(value ?? '').toLocaleLowerCase('th').replace(/[\s()]/g, '');
  const matchesCategory = (row, selected) => {
    if (selected === 'ทั้งหมด') return true;
    const raw = categoryOf(row);
    if (Array.isArray(raw)) return raw.some(value => normalize(value).includes(normalize(selected)));
    return normalize(raw).includes(normalize(selected));
  };

  const openNovel = id => {
    window.location.href = `reading.html?id=${encodeURIComponent(id)}`;
  };

  const render = () => {
    const query = normalize(window.novelSearchQuery || '');
    const selected = window.activeNovelCategory || 'ทั้งหมด';
    const rows = allNovels.filter(row => {
      const searchable = [
        pick(row, ['title', 'novel_title', 'name']),
        pick(row, ['pen_name', 'author_name', 'author', 'writer_name']),
        pick(row, ['synopsis', 'description', 'summary', 'short_description']),
        categoryOf(row)
      ].flat().join(' ');
      return matchesCategory(row, selected) && (!query || normalize(searchable).includes(query));
    });

    list.replaceChildren();
    const empty = document.getElementById('novelEmpty');
    if (empty) empty.hidden = rows.length > 0;
    if (!rows.length) return;

    rows.forEach(row => {
      const card = document.createElement('article');
      card.className = 'live-novel-card';
      card.tabIndex = 0;
      card.setAttribute('role', 'link');
      card.setAttribute('aria-label', `เปิดนิยาย ${pick(row, ['title', 'novel_title', 'name']) || ''}`);
      card.dataset.novelId = row.id;
      card.addEventListener('click', () => openNovel(row.id));
      card.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openNovel(row.id);
        }
      });

      const cover = pick(row, ['cover_image_url', 'cover_url', 'cover_image', 'cover', 'image_url', 'thumbnail_url']);
      if (cover) {
        const img = document.createElement('img');
        img.className = 'live-novel-cover';
        img.src = cover;
        img.alt = 'ปก ' + (pick(row, ['title', 'name']) || 'นิยาย');
        img.loading = 'lazy';
        img.onerror = () => {
          const fallback = document.createElement('div');
          fallback.className = 'live-novel-cover live-novel-cover-empty';
          fallback.textContent = '📖';
          img.replaceWith(fallback);
        };
        card.appendChild(img);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'live-novel-cover live-novel-cover-empty';
        placeholder.textContent = '📖';
        card.appendChild(placeholder);
      }

      const body = document.createElement('div');
      body.className = 'live-novel-body';
      const title = document.createElement('h4');
      title.textContent = pick(row, ['title', 'novel_title', 'name']) || 'นิยายไม่มีชื่อ';
      body.appendChild(title);

      const author = pick(row, ['pen_name', 'author_name', 'author', 'writer_name']);
      if (author) {
        const p = document.createElement('p');
        p.className = 'live-novel-author';
        p.textContent = 'โดย ' + author;
        body.appendChild(p);
      }
      const summary = pick(row, ['synopsis', 'description', 'summary', 'short_description']);
      if (summary) {
        const p = document.createElement('p');
        p.className = 'live-novel-summary';
        p.textContent = summary;
        body.appendChild(p);
      }
      const category = categoryOf(row);
      if (category) {
        const tag = document.createElement('span');
        tag.className = 'live-novel-category';
        tag.textContent = Array.isArray(category) ? category.join(' · ') : category;
        body.appendChild(tag);
      }
      const hint = document.createElement('span');
      hint.className = 'live-novel-open-hint';
      hint.textContent = 'อ่านเรื่องนี้ →';
      body.appendChild(hint);
      card.appendChild(body);
      list.appendChild(card);
    });
  };

  window.filterLiveNovels = render;
  try {
    if (!window.supabase?.createClient) throw new Error('โหลด Supabase client ไม่สำเร็จ');
    const client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);
    const { data, error } = await client.from('novels').select('*').eq('is_published', true);
    if (error) throw error;
    allNovels = data || [];
    status.textContent = allNovels.length
      ? `เชื่อมต่อแล้ว · ${allNovels.length} เรื่อง`
      : 'เชื่อมต่อแล้ว · ยังไม่มีนิยายที่เผยแพร่';
    render();
  } catch (error) {
    console.error('Supabase novels:', error);
    status.textContent = 'ยังเชื่อมต่อไม่สำเร็จ · โปรดตรวจสอบ Policy และชื่อตาราง';
    list.textContent = 'ระบบยังดึงรายการนิยายไม่ได้ค่ะ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล';
  }
})();


/* Site visit tracking: records one page load in Supabase */
(async function trackSiteVisit(){
  try {
    const SUPABASE_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
    const SUPABASE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
    if (!window.supabase?.createClient) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    if (!window.supabase?.createClient) return;
    console.info('เริ่มบันทึกสถิติการเข้าชม:', window.location.pathname);
    const visitDb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
    const { error } = await visitDb.from('site_visits').insert({
      page_path: window.location.pathname + window.location.search,
      referrer: document.referrer || null
    });
    if (error) console.error('บันทึกสถิติการเข้าชมไม่สำเร็จ:', error);
    else console.info('บันทึกสถิติการเข้าชมสำเร็จ');
  } catch (error) {
    console.warn('ระบบบันทึกสถิติการเข้าชมขัดข้อง:', error);
  }
})();
