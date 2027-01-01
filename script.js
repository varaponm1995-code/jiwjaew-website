const menuButton = document.getElementById('menuBtn');
const mainNav = document.getElementById('nav');
const closeMainNav = () => {
  mainNav?.classList.remove('open');
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'เปิดเมนู');
};
menuButton?.addEventListener('click', () => {
  const isOpen = mainNav?.classList.toggle('open') ?? false;
  menuButton.setAttribute('aria-expanded', String(isOpen));
  menuButton.setAttribute('aria-label', isOpen ? 'ปิดเมนู' : 'เปิดเมนู');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeMainNav();
});
document.addEventListener('click', event => {
  if (!mainNav?.classList.contains('open')) return;
  if (mainNav.contains(event.target) || menuButton?.contains(event.target)) return;
  closeMainNav();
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
  link.addEventListener('click', closeMainNav);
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
    const selected = window.activeNovelCategory || new URLSearchParams(window.location.search).get('category') || 'ทั้งหมด';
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
    const sortMode = new URLSearchParams(window.location.search).get('sort') || 'all';
    const heading = document.querySelector('.library-section .section-heading h2');
    const description = document.querySelector('.library-section .section-heading p');
    const listHeading = document.querySelector('.live-novels-heading h3');
    if (sortMode === 'new') {
      if (heading) heading.textContent = 'นิยายมาใหม่';
      if (description) description.textContent = 'เรื่องที่เพิ่งเพิ่มเข้าบ้านจิ๋วแจ๋ว เรียงจากใหม่ไปเก่า';
      if (listHeading) listHeading.textContent = 'นิยายมาใหม่';
    } else if (sortMode === 'popular') {
      if (heading) heading.textContent = 'นิยายยอดฮิต';
      if (description) description.textContent = 'เรื่องที่นักอ่านเข้าชมมากที่สุด';
      if (listHeading) listHeading.textContent = 'นิยายยอดฮิตจากยอดเข้าชม';
    } else if (sortMode === 'updated') {
      if (heading) heading.textContent = 'นิยายอัปเดต';
      if (description) description.textContent = 'ติดตามเรื่องที่มีการอัปเดตล่าสุด';
      if (listHeading) listHeading.textContent = 'นิยายที่อัปเดตล่าสุด';
    } else {
      if (listHeading) listHeading.textContent = 'นิยายทั้งหมดที่เผยแพร่แล้ว';
    }
    const { data, error } = await client.from('novels').select('*').eq('is_published', true);
    if (error) throw error;
    allNovels = data || [];
    if (sortMode === 'new') {
      allNovels.sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    } else if (sortMode === 'updated') {
      allNovels.sort((a,b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
    } else if (sortMode === 'popular') {
      const { data: popularity, error: popularityError } = await client.rpc('get_popular_novel_views');
      if (popularityError) throw popularityError;
      const counts = new Map((popularity || []).map(item => [String(item.novel_id), Number(item.view_count || 0)]));
      allNovels.sort((a,b) => (counts.get(String(b.id)) || 0) - (counts.get(String(a.id)) || 0));
    }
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


/* Member notifications in the site-header bell */
(async function setupHeaderNotifications(){
  const bell = document.querySelector('.header-actions a[aria-label*="แจ้งเตือน"], .header-actions a[title*="การแจ้งเตือน"]');
  if (!bell || !window.supabase?.createClient) return;
  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const notifyDb = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);
  const wrap = document.createElement('div');
  wrap.className = 'header-notification-wrap';
  wrap.style.cssText = 'position:relative;display:inline-flex;align-items:center';
  bell.parentNode.insertBefore(wrap, bell);
  wrap.appendChild(bell);
  bell.href = '#';
  bell.setAttribute('aria-haspopup','dialog');
  bell.setAttribute('aria-expanded','false');
  const badge = document.createElement('span');
  badge.className = 'header-notification-badge';
  badge.style.cssText = 'position:absolute;top:-5px;right:-5px;min-width:18px;height:18px;padding:0 4px;border-radius:12px;background:#bd4e7d;color:#fff;font-size:11px;line-height:18px;text-align:center;display:none;pointer-events:none';
  wrap.appendChild(badge);
  const panel = document.createElement('div');
  panel.className = 'header-notification-panel';
  panel.hidden = true;
  panel.style.cssText = 'position:absolute;z-index:1000;right:0;top:calc(100% + 12px);width:min(360px, calc(100vw - 28px));max-height: min(70vh, 520px);overflow:auto;padding:14px;background:#fffafd;border:1px solid #ead5df;border-radius:18px;box-shadow:0 12px 32px #68405225;color:#684052;text-align:left';
  const panelTitle = document.createElement('strong');
  panelTitle.textContent = '🔔 การแจ้งเตือนของฉัน';
  panelTitle.style.cssText = 'display:block;color:#995474;font-size:16px;margin:2px 4px 10px';
  const list = document.createElement('div');
  list.textContent = 'กำลังโหลดการแจ้งเตือน...';
  panel.append(panelTitle,list);
  wrap.append(panel);

  const renderMessage = (message, color) => {
    const p=document.createElement('p');p.textContent=message;p.style.cssText='margin:8px 4px;color:'+color+';font-size:13px;line-height:1.6';return p;
  };
  async function refresh(){
    const {data:sessionData}=await notifyDb.auth.getSession();
    const user=sessionData.session?.user;
    list.replaceChildren();
    if(!user){badge.style.display='none';list.append(renderMessage('เข้าสู่ระบบสมาชิกเพื่อดูการแจ้งเตือนค่ะ', '#927d89'));const login=document.createElement('a');login.href='account.html';login.textContent='เข้าสู่ระบบ / สมัครสมาชิก';login.style.cssText='display:inline-block;margin:6px 4px;color:#bd4e7d;font-weight:700';list.append(login);return;}
    const {data,error}=await notifyDb.from('member_notifications').select('id,title,message,notification_type,is_read,created_at,order_id').eq('user_id',user.id).order('created_at',{ascending:false}).limit(20);
    if(error){list.append(renderMessage('โหลดการแจ้งเตือนไม่สำเร็จ กรุณาลองใหม่อีกครั้งค่ะ', '#a34e76'));console.error('Header notifications:',error);return;}
    const unread=(data||[]).filter(n=>!n.is_read).length;
    badge.textContent=unread>99?'99+':String(unread);
    badge.style.display=unread?'block':'none';
    if(!data?.length){list.append(renderMessage('ยังไม่มีการแจ้งเตือนค่ะ', '#927d89'));return;}
    data.forEach(n=>{
      const card=document.createElement('div');
      card.style.cssText='padding:10px;margin:8px 0;border:1px solid #ead5df;border-radius:12px;background:'+(n.is_read?'#fff':'#fff0f6');
      const title=document.createElement('strong');title.textContent=(n.is_read?'':'● ')+(n.title||'แจ้งเตือนจากบ้านจิ๋วแจ๋ว');title.style.cssText='display:block;color:#995474;font-size:13px';
      const msg=document.createElement('p');msg.textContent=n.message||'';msg.style.cssText='margin:5px 0;color:#765d68;font-size:12px;line-height:1.6;overflow-wrap:anywhere';
      const date=document.createElement('small');date.textContent=new Date(n.created_at).toLocaleString('th-TH');date.style.cssText='color:#927d89;font-size:11px';
      card.append(title,msg,date);
      if(!n.is_read){
        const read=document.createElement('button');read.type='button';read.textContent='ทำเครื่องหมายว่าอ่านแล้ว';read.style.cssText='display:block;margin-top:8px;padding:7px 12px;border:1px solid #ead5df;border-radius:18px;background:#fff;color:#995474;cursor:pointer;font:inherit;font-size:12px';
        read.addEventListener('click',async()=>{
          read.disabled=true;
          const {error:updateError}=await notifyDb.from('member_notifications').update({is_read:true}).eq('id',n.id).eq('user_id',user.id);
          if(updateError){read.disabled=false;return;}
          await refresh();
        });
        card.append(read);
      }
      list.append(card);
    });
    const more=document.createElement('a');more.href='account.html#memberNotificationsPanel';more.textContent='ดูการแจ้งเตือนทั้งหมด';more.style.cssText='display:block;text-align:center;margin:12px 0 2px;color:#bd4e7d;font-weight:700;font-size:13px';list.append(more);
  }
  bell.addEventListener('click',async event=>{
    event.preventDefault();
    const open=panel.hidden;
    panel.hidden=!open;
    bell.setAttribute('aria-expanded',String(open));
    if(open) await refresh();
  });
  document.addEventListener('click',event=>{if(!wrap.contains(event.target)){panel.hidden=true;bell.setAttribute('aria-expanded','false');}});
  await refresh();
  notifyDb.auth.onAuthStateChange(()=>{refresh();});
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


/* Homepage: show up to three published novel covers per genre */
(async function renderHomepageNovelShelves(){
  const root = document.getElementById('homeNovelShelves');
  if (!root || !window.supabase?.createClient) return;
  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const categories = [
    { name: '💕 โรแมนติก', key: 'โรแมนติก' },
    { name: '💔 ดราม่า', key: 'ดราม่า' },
    { name: '🌶️ แซ่บ', key: 'แซ่บ' },
    { name: '✨ แฟนตาซี', key: 'แฟนตาซี' },
    { name: '💜 วาย (BL)', key: 'วาย' },
    { name: '💗 ยูริ (GL)', key: 'ยูริ' },
    { name: '🏯 ไทยโบราณ', key: 'ไทยโบราณ' },
    { name: '🏮 จีนโบราณ', key: 'จีนโบราณ' },
    { name: '🔍 สืบสวน', key: 'สืบสวน' }
  ];
  const pick = (row, keys) => {
    for (const key of keys) if (row[key] != null && String(row[key]).trim()) return row[key];
    return '';
  };
  const normalize = value => String(value ?? '').toLocaleLowerCase('th').replace(/[\s()]/g, '');
  const categoryOf = row => pick(row, ['category','genre','category_name','novel_category','genres','type']);
  try {
    const client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);
    const { data, error } = await client.from('novels').select('*').eq('is_published', true).order('created_at', { ascending: false });
    if (error) throw error;
    const novels = data || [];
    root.replaceChildren();
    let shown = 0;
    categories.forEach(category => {
      const matches = novels.filter(row => {
        const raw = categoryOf(row);
        return (Array.isArray(raw) ? raw : [raw]).some(value => normalize(value).includes(normalize(category.key)));
      }).slice(0, 3);
      if (!matches.length) return;
      shown++;
      const shelf = document.createElement('section');
      shelf.className = 'home-novel-shelf';
      const heading = document.createElement('div');
      heading.className = 'home-novel-shelf-heading';
      const title = document.createElement('h3');
      title.textContent = category.name;
      const more = document.createElement('a');
      more.href = 'novels.html?category=' + encodeURIComponent(category.key);
      more.textContent = 'ดูทั้งหมด →';
      heading.append(title, more);
      const grid = document.createElement('div');
      grid.className = 'home-novel-shelf-grid';
      matches.forEach(row => {
        const card = document.createElement('a');
        card.className = 'home-novel-mini-card';
        card.href = 'reading.html?id=' + encodeURIComponent(row.id);
        const cover = pick(row, ['cover_image_url','cover_url','cover_image','cover','image_url','thumbnail_url']);
        if (cover) {
          const img = document.createElement('img');
          img.src = cover;
          img.alt = 'ปก ' + (pick(row, ['title','novel_title','name']) || 'นิยาย');
          img.loading = 'lazy';
          img.onerror = () => { img.replaceWith(Object.assign(document.createElement('div'), { className: 'home-novel-mini-placeholder', textContent: '📖' })); };
          card.appendChild(img);
        } else {
          const placeholder = document.createElement('div');
          placeholder.className = 'home-novel-mini-placeholder';
          placeholder.textContent = '📖';
          card.appendChild(placeholder);
        }
        const name = document.createElement('span');
        name.textContent = pick(row, ['title','novel_title','name']) || 'นิยายไม่มีชื่อ';
        card.appendChild(name);
        grid.appendChild(card);
      });
      shelf.append(heading, grid);
      root.appendChild(shelf);
    });
    if (!shown) root.innerHTML = '<p class="home-shelves-empty">ยังไม่มีนิยายที่เผยแพร่ในหมวดหมู่ต่าง ๆ ค่ะ</p>';
  } catch (error) {
    console.error('Homepage novel shelves:', error);
    root.innerHTML = '<p class="home-shelves-empty">ยังโหลดชั้นนิยายไม่สำเร็จ กรุณาลองใหม่ภายหลังค่ะ</p>';
  }
})();
 
/* Show real novel-cover previews inside the three library feature cards */
(async function renderLibraryFeaturePreviews(){
  const cards = [
    { sort: 'new', selector: '.promo-card[href*="sort=new"]' },
    { sort: 'popular', selector: '.promo-card[href*="sort=popular"]' },
    { sort: 'updated', selector: '.promo-card[href*="sort=updated"]' }
  ];
  if (!window.supabase?.createClient) return;
  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const pick = (row, keys) => {
    for (const key of keys) if (row[key] != null && String(row[key]).trim()) return row[key];
    return '';
  };
  try {
    const client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);
    const { data, error } = await client.from('novels').select('*').eq('is_published', true);
    if (error) throw error;
    const novels = data || [];
    let popularCounts = new Map();
    const { data: popularity, error: popularityError } = await client.rpc('get_popular_novel_views');
    if (!popularityError) popularCounts = new Map((popularity || []).map(item => [String(item.novel_id), Number(item.view_count || 0)]));
    cards.forEach(config => {
      const card = document.querySelector(config.selector);
      if (!card) return;
      let ordered = [...novels];
      if (config.sort === 'new') {
        ordered.sort((a,b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
      } else if (config.sort === 'updated') {
        ordered.sort((a,b) => new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0));
      } else {
        ordered.sort((a,b) => (popularCounts.get(String(b.id)) || 0) - (popularCounts.get(String(a.id)) || 0));
      }
      const preview = document.createElement('div');
      preview.className = 'library-card-preview';
      ordered.slice(0,3).forEach(row => {
        const item = document.createElement('span');
        item.className = 'library-card-preview-item';
        const cover = pick(row, ['cover_image_url','cover_url','cover_image','cover','image_url','thumbnail_url']);
        if (cover) {
          const img = document.createElement('img');
          img.src = cover;
          img.alt = 'ปก ' + (pick(row, ['title','novel_title','name']) || 'นิยาย');
          img.loading = 'lazy';
          img.onerror = () => item.remove();
          item.appendChild(img);
        }
        const title = document.createElement('small');
        title.textContent = pick(row, ['title','novel_title','name']) || 'นิยายไม่มีชื่อ';
        item.appendChild(title);
        preview.appendChild(item);
      });
      if (preview.children.length) card.appendChild(preview);
    });
  } catch (error) {
    console.error('Library card cover previews:', error);
  }
})();

