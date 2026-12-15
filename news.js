(() => {
  'use strict';
  const SUPABASE_URL='https://yvkabslbsfxkdsearcxx.supabase.co';
  const SUPABASE_KEY='sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const root=document.getElementById('homeNewsList');
  if(!root||!window.supabase?.createClient)return;
  const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
  const categoryClass={ประกาศ:'',นักเขียน:'event',กิจกรรม:'update',อัปเดต:'update'};
  const dialog=document.createElement('dialog');
  dialog.className='news-article-dialog';
  dialog.innerHTML='<button type="button" class="news-dialog-close" aria-label="ปิด">×</button><div class="news-dialog-body"></div>';
  document.body.append(dialog);
  dialog.querySelector('.news-dialog-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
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