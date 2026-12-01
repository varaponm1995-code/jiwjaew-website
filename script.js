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

/* Public read-only connection to the บ้านจิ๋วแจ๋ว Supabase project */
(async () => {
 const status=document.getElementById('supabaseStatus'),list=document.getElementById('liveNovels');
 if(!status||!list)return;
 const PROJECT_URL='https://yvkabslbsfxkdsearcxx.supabase.co';
 const PUBLISHABLE_KEY='sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
 try{
  if(!window.supabase?.createClient)throw new Error('โหลด Supabase client ไม่สำเร็จ');
  const client=window.supabase.createClient(PROJECT_URL,PUBLISHABLE_KEY);
  const {data,error}=await client.from('novels').select('*').eq('is_published',true);
  if(error)throw error;
  const rows=data||[];
  status.textContent=rows.length?'เชื่อมต่อแล้ว · '+rows.length+' เรื่อง':'เชื่อมต่อแล้ว · ยังไม่มีนิยายที่เผยแพร่';
  if(!rows.length){list.textContent='ยังไม่มีนิยายที่เผยแพร่ในขณะนี้ค่ะ';return;}
  const pick=(row,keys)=>{for(const key of keys)if(row[key]!=null&&String(row[key]).trim())return row[key];return '';};
  rows.forEach(row=>{
   const card=document.createElement('article');card.className='live-novel-card';
   const cover=pick(row,['cover_image_url','cover_url','cover_image','cover','image_url','thumbnail_url']);
   if(cover){const img=document.createElement('img');img.className='live-novel-cover';img.src=cover;img.alt='ปก '+(pick(row,['title','name'])||'นิยาย');img.loading='lazy';card.appendChild(img);}
   else{const ph=document.createElement('div');ph.className='live-novel-cover live-novel-cover-empty';ph.textContent='📖';card.appendChild(ph);}
   const body=document.createElement('div');body.className='live-novel-body';
   const title=document.createElement('h4');title.textContent=pick(row,['title','novel_title','name'])||'นิยายไม่มีชื่อ';body.appendChild(title);
   const author=pick(row,['pen_name','author_name','author','writer_name']);
   if(author){const p=document.createElement('p');p.className='live-novel-author';p.textContent='โดย '+author;body.appendChild(p);}
   const summary=pick(row,['synopsis','description','summary','short_description']);
   if(summary){const p=document.createElement('p');p.className='live-novel-summary';p.textContent=summary;body.appendChild(p);}
   card.appendChild(body);list.appendChild(card);
  });
 }catch(error){console.error('Supabase novels:',error);status.textContent='ยังเชื่อมต่อไม่สำเร็จ · โปรดตรวจสอบ Policy และชื่อตาราง';list.textContent='ระบบยังดึงรายการนิยายไม่ได้ค่ะ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล';}
})();
