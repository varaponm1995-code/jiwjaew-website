const menuButton = document.getElementById('menuBtn');
const mainNav = document.getElementById('nav');
menuButton?.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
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
    mainNav.classList.remove('open');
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

/* Public read-only connection to the บ้านจิ๋วแจ๋ว Supabase project */
(async () => {
 const status=document.getElementById('supabaseStatus'),list=document.getElementById('liveNovels');
 if(!status||!list)return;
 const PROJECT_URL='https://yvkabslbsfxkdsearcxx.supabase.co';
 const PUBLISHABLE_KEY='sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
 let allNovels=[];
 const pick=(row,keys)=>{for(const key of keys)if(row[key]!=null&&String(row[key]).trim())return row[key];return '';};
 const categoryOf=row=>pick(row,['category','genre','category_name','novel_category','genres','type']);
 const normalize=value=>String(value??'').toLocaleLowerCase('th').replace(/[\\s()]/g,'');
 const matchesCategory=(row,selected)=>{
   if(selected==='ทั้งหมด')return true;
   const raw=categoryOf(row);
   if(Array.isArray(raw))return raw.some(value=>normalize(value).includes(normalize(selected)));
   return normalize(raw).includes(normalize(selected));
 };
 const render=()=>{
   const query=normalize(window.novelSearchQuery||'');
   const selected=window.activeNovelCategory||'ทั้งหมด';
   const rows=allNovels.filter(row=>{
     const searchable=[pick(row,['title','novel_title','name']),pick(row,['pen_name','author_name','author','writer_name']),pick(row,['synopsis','description','summary','short_description']),categoryOf(row)].flat().join(' ');
     return matchesCategory(row,selected)&&(!query||normalize(searchable).includes(query));
   });
   list.replaceChildren();
   const empty=document.getElementById('novelEmpty');
   if(empty)empty.hidden=rows.length>0;
   if(!rows.length)return;
   rows.forEach(row=>{
     const card=document.createElement('article');card.className='live-novel-card';
     const cover=pick(row,['cover_image_url','cover_url','cover_image','cover','image_url','thumbnail_url']);
     if(cover){const img=document.createElement('img');img.className='live-novel-cover';img.src=cover;img.alt='ปก '+(pick(row,['title','name'])||'นิยาย');img.loading='lazy';img.onerror=()=>{img.replaceWith(Object.assign(document.createElement('div'),{className:'live-novel-cover live-novel-cover-empty',textContent:'📖'}));};card.appendChild(img);}
     else{const ph=document.createElement('div');ph.className='live-novel-cover live-novel-cover-empty';ph.textContent='📖';card.appendChild(ph);}
     const body=document.createElement('div');body.className='live-novel-body';
     const title=document.createElement('h4');title.textContent=pick(row,['title','novel_title','name'])||'นิยายไม่มีชื่อ';body.appendChild(title);
     const author=pick(row,['pen_name','author_name','author','writer_name']);
     if(author){const p=document.createElement('p');p.className='live-novel-author';p.textContent='โดย '+author;body.appendChild(p);}
     const summary=pick(row,['synopsis','description','summary','short_description']);
     if(summary){const p=document.createElement('p');p.className='live-novel-summary';p.textContent=summary;body.appendChild(p);}
     const category=categoryOf(row);
     if(category){const tag=document.createElement('span');tag.className='live-novel-category';tag.textContent=Array.isArray(category)?category.join(' · '):category;body.appendChild(tag);}
     card.appendChild(body);list.appendChild(card);
   });
 };
 window.filterLiveNovels=render;
 try{
  if(!window.supabase?.createClient)throw new Error('โหลด Supabase client ไม่สำเร็จ');
  const client=window.supabase.createClient(PROJECT_URL,PUBLISHABLE_KEY);
  const {data,error}=await client.from('novels').select('*').eq('is_published',true);
  if(error)throw error;
  allNovels=data||[];
  status.textContent=allNovels.length?'เชื่อมต่อแล้ว · '+allNovels.length+' เรื่อง':'เชื่อมต่อแล้ว · ยังไม่มีนิยายที่เผยแพร่';
  render();
 }catch(error){
  console.error('Supabase novels:',error);
  status.textContent='ยังเชื่อมต่อไม่สำเร็จ · โปรดตรวจสอบ Policy และชื่อตาราง';
  list.textContent='ระบบยังดึงรายการนิยายไม่ได้ค่ะ กรุณาตรวจสอบการตั้งค่าฐานข้อมูล';
 }
})();
