(() => {
  'use strict';
  const SUPABASE_URL='https://yvkabslbsfxkdsearcxx.supabase.co';
  const SUPABASE_KEY='sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const root=document.getElementById('homeNewsList');
  if(!root||!window.supabase?.createClient)return;
  const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);

  const archiveStyle=document.createElement('style');
  archiveStyle.textContent='.news-all-dialog{width:min(820px,calc(100% - 28px))}.news-all-list{margin-top:18px}.news-all-list .news-row-button{border-bottom:1px solid #f0e5eb}.news-pagination{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap;margin-top:18px}.news-page-info{margin-right:auto;color:#927b87;font-size:13px}.news-pagination button:disabled{opacity:.45;cursor:not-allowed}';
  document.head.append(archiveStyle);
  const categoryClass={ประกาศ:'',นักเขียน:'event',กิจกรรม:'update',อัปเดต:'update'};
  const dialog=document.createElement('dialog');
  dialog.className='news-article-dialog';
  dialog.innerHTML='<button type="button" class="news-dialog-close" aria-label="ปิด">×</button><div class="news-dialog-body"></div>';
  document.body.append(dialog);
  dialog.querySelector('.news-dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const allDialog=document.createElement('dialog');
  allDialog.className='news-article-dialog news-all-dialog';
  allDialog.innerHTML='<button type="button" class="news-dialog-close" aria-label="ปิด">×</button><div class="news-dialog-body"><h2>ข่าวสารทั้งหมด</h2><p class="review-meta">ประกาศและกิจกรรมย้อนหลังจากบ้านจิ๋วแจ๋ว</p><div class="news-all-list"></div><div class="news-pagination"></div></div>';
  document.body.append(allDialog);
  allDialog.querySelector('.news-dialog-close').addEventListener('click',()=>allDialog.close());
  allDialog.addEventListener('click',e=>{if(e.target===allDialog)allDialog.close();});
  let allNewsRows=[],allNewsPage=1;
  const pageSize=10;
  function renderAllNewsPage(){
    const list=allDialog.querySelector('.news-all-list');const pager=allDialog.querySelector('.news-pagination');list.replaceChildren();pager.replaceChildren();
    const pages=Math.max(1,Math.ceil(allNewsRows.length/pageSize));
    const start=(allNewsPage-1)*pageSize;
    allNewsRows.slice(start,start+pageSize).forEach(row=>{
      const button=document.createElement('button');button.type='button';button.className='news-row news-row-button';
      const tag=document.createElement('span');tag.className='news-tag '+(categoryClass[row.category]||'');tag.textContent=row.category||'ประกาศ';
      const copy=document.createElement('span');copy.className='news-copy';
      const title=document.createElement('strong');title.textContent=(row.is_pinned?'📌 ':'')+row.title;
      const summary=document.createElement('small');summary.textContent=row.summary||'อ่านรายละเอียดเพิ่มเติม';
      copy.append(title,summary);const arrow=document.createElement('span');arrow.className='news-arrow';arrow.textContent='›';
      button.append(tag,copy,arrow);button.addEventListener('click',()=>{allDialog.close();showArticle(row);});list.append(button);
    });
    if(!allNewsRows.length){const empty=document.createElement('p');empty.className='review-meta';empty.textContent='ยังไม่มีข่าวสารค่ะ';list.append(empty);}
    const info=document.createElement('span');info.className='news-page-info';info.textContent='หน้า '+allNewsPage+' / '+pages+' · ข่าวทั้งหมด '+allNewsRows.length+' รายการ';pager.append(info);
    if(pages>1){
      const prev=document.createElement('button');prev.type='button';prev.className='btn-soft';prev.textContent='‹ ก่อนหน้า';prev.disabled=allNewsPage===1;prev.addEventListener('click',()=>{allNewsPage--;renderAllNewsPage();});
      const next=document.createElement('button');next.type='button';next.className='btn-soft';next.textContent='ถัดไป ›';next.disabled=allNewsPage===pages;next.addEventListener('click',()=>{allNewsPage++;renderAllNewsPage();});
      pager.append(prev,next);
    }
  }
  async function openAllNews(){
    const list=allDialog.querySelector('.news-all-list');list.textContent='กำลังโหลดข่าวทั้งหมด...';
    allDialog.querySelector('.news-pagination').replaceChildren();
    if(typeof allDialog.showModal==='function')allDialog.showModal();else allDialog.setAttribute('open','');
    const {data,error}=await db.from('site_news').select('id,title,category,summary,content,image_url,is_pinned,published_at').eq('is_published',true).order('is_pinned',{ascending:false}).order('published_at',{ascending:false});
    if(error){list.textContent='ไม่สามารถโหลดข่าวทั้งหมดได้ กรุณาลองใหม่ภายหลัง';console.warn('โหลดข่าวทั้งหมดไม่สำเร็จ',error);return;}
    allNewsRows=data||[];allNewsPage=1;renderAllNewsPage();
  }
  document.getElementById('openAllNews')?.addEventListener('click',e=>{e.preventDefault();openAllNews();});
  function showArticle(row){
    const body=dialog.querySelector('.news-dialog-body');body.replaceChildren();
    const category=document.createElement('span');category.className='news-tag '+(categoryClass[row.category]||'');category.textContent=row.category||'ประกาศ';
    const title=document.createElement('h2');title.textContent=row.title;
    body.append(category,title);
    if(row.published_at){const date=document.createElement('small');date.className='news-article-date';date.textContent=new Date(row.published_at).toLocaleDateString('th-TH',{year:'numeric',month:'long',day:'numeric'});body.append(date);}
    if(row.image_url){const img=document.createElement('img');img.src=row.image_url;img.alt='ภาพประกอบข่าว';img.loading='lazy';body.append(img);}
    const content=document.createElement('p');content.className='news-article-content';content.textContent=row.content||row.summary||'';body.append(content);
    if(typeof dialog.showModal==='function')dialog.showModal();else dialog.setAttribute('open','');
  }
  async function load(){
    const {data,error}=await db.from('site_news').select('id,title,category,summary,content,image_url,is_pinned,published_at').eq('is_published',true).order('is_pinned',{ascending:false}).order('published_at',{ascending:false}).limit(5);
    root.replaceChildren();
    if(error){const msg=document.createElement('p');msg.className='review-meta';msg.textContent='ยังไม่สามารถโหลดข่าวสารได้ กรุณาลองใหม่ภายหลัง';root.append(msg);console.warn('โหลดข่าวสารไม่สำเร็จ',error);return;}
    if(!data?.length){const msg=document.createElement('p');msg.className='review-meta';msg.textContent='ยังไม่มีข่าวประกาศใหม่จากบ้านจิ๋วแจ๋ว';root.append(msg);return;}
    data.forEach(row=>{
      const button=document.createElement('button');button.type='button';button.className='news-row news-row-button';
      const tag=document.createElement('span');tag.className='news-tag '+(categoryClass[row.category]||'');tag.textContent=row.category||'ประกาศ';
      const copy=document.createElement('span');copy.className='news-copy';
      const strong=document.createElement('strong');strong.textContent=(row.is_pinned?'📌 ':'')+row.title;
      const small=document.createElement('small');small.textContent=row.summary||'อ่านรายละเอียดเพิ่มเติม';
      copy.append(strong,small);
      const arrow=document.createElement('span');arrow.className='news-arrow';arrow.textContent='›';
      button.append(tag,copy,arrow);button.addEventListener('click',()=>showArticle(row));root.append(button);
    });
  }
  load();
})();