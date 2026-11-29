const menuButton = document.getElementById('menuBtn');
const mainNav = document.getElementById('nav');
menuButton?.addEventListener('click', () => {
  const isOpen = mainNav.classList.toggle('open');
  menuButton.setAttribute('aria-expanded', String(isOpen));
});
document.getElementById('year').textContent = new Date().getFullYear();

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

// Main banner slider: three editable presentation states.
const heroSlides = [
  {title:'เปิดประตูสู่โลก<br><em>แห่งจินตนาการ</em>',description:'พื้นที่เล็ก ๆ ที่รวมเรื่องราวแสนอบอุ่น ความรัก การผจญภัย และนักเขียนมากความสามารถไว้ด้วยกัน',primary:'เลือกนิยายที่ใช่',primaryHref:'#recommended',secondary:'พื้นที่ของนักเขียน',secondaryHref:'#authors'},
  {title:'เรื่องราวดี ๆ <br><em>รอให้คุณค้นพบ</em>',description:'เลือกอ่านนิยายหลากหลายแนว และค้นพบเรื่องโปรดเรื่องใหม่ได้ที่บ้านจิ๋วแจ๋ว',primary:'ไปคลังนิยาย',primaryHref:'#library',secondary:'แนะนำอีบุ๊ก',secondaryHref:'#ebooks'},
  {title:'พื้นที่แห่งความฝัน<br><em>ของนักเขียนทุกคน</em>',description:'พบกับผลงานจากนักเขียน และพื้นที่ประชาสัมพันธ์เรื่องราวที่คุณอยากแบ่งปัน',primary:'แนะนำนักเขียน',primaryHref:'#authors',secondary:'ฝากโปรโมตนิยาย',secondaryHref:'#recommended'}
];
document.querySelectorAll('.hero-dot').forEach(dot => {
  dot.addEventListener('click', () => {
    const slide = heroSlides[Number(dot.dataset.slide)];
    document.getElementById('heroTitle').innerHTML = slide.title;
    document.getElementById('heroDescription').textContent = slide.description;
    const primary = document.getElementById('heroPrimary');
    primary.textContent = slide.primary; primary.href = slide.primaryHref;
    const secondary = document.getElementById('heroSecondary');
    secondary.textContent = slide.secondary; secondary.href = slide.secondaryHref;
    document.querySelectorAll('.hero-dot').forEach(item => item.classList.toggle('active', item === dot));
  });
});
