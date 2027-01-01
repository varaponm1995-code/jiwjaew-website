(async function loadFeaturedPromotionCards(){
  const list=document.getElementById('featuredPromotionCards');
  if(!list||!window.supabase?.createClient)return;
  const PROJECT_URL='https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY='sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const client=window.supabase.createClient(PROJECT_URL,PUBLISHABLE_KEY);
  const escapeText=value=>String(value??'');
  const makeText=(tag,className,value)=>{
    const el=document.createElement(tag);
    if(className)el.className=className;
    el.textContent=escapeText(value);
    return el;
  };
  try{
    const {data,error}=await client.from('public_promoted_novels')
      .select('id,novel_title,author_name,synopsis,novel_link,cover_image,banner_image,package_name,expires_at,created_at')
      .order('created_at',{ascending:false});
    if(error)throw error;
    list.replaceChildren();
    const rows=data||[];
    if(!rows.length){
      list.appendChild(makeText('p','review-meta','ยังไม่มีนิยายที่ทีมงานเลือกขึ้นหน้าแรกในขณะนี้ค่ะ'));
      return;
    }
    for(const row of rows){
      const card=document.createElement('article');
      card.className='featured-promotion-card';
      const imagePath=row.cover_image||row.banner_image;
      if(imagePath){
        const bucket=row.cover_image?'promotion-submissions':'promotion-submissions';
        const {data:imageData,error:imageError}=await client.storage.from(bucket).createSignedUrl(imagePath,3600);
        if(!imageError&&imageData?.signedUrl){
          const img=document.createElement('img');
          img.className='featured-promotion-cover';
          img.src=imageData.signedUrl;
          img.alt='ปก '+escapeText(row.novel_title);
          img.loading='lazy';
          card.appendChild(img);
        }
      }
      const body=document.createElement('div');
      body.className='featured-promotion-body';
      body.appendChild(makeText('label','featured-promotion-label','ฝากโปรโมต'));
      body.appendChild(makeText('h3','',row.novel_title||'นิยายไม่มีชื่อ'));
      body.appendChild(makeText('p','featured-promotion-author','นามปากกา: '+(row.author_name||'ไม่ระบุ')));
      if(row.synopsis)body.appendChild(makeText('p','featured-promotion-summary',row.synopsis));
      if(row.expires_at)body.appendChild(makeText('small','featured-promotion-expiry','โปรโมตถึง '+new Date(row.expires_at).toLocaleDateString('th-TH')));
      if(row.novel_link){
        const link=document.createElement('a');
        link.className='featured-promotion-link';
        link.href=row.novel_link;
        link.target='_blank';
        link.rel='noopener noreferrer';
        link.textContent='อ่านนิยาย →';
        body.appendChild(link);
      }
      card.appendChild(body);
      list.appendChild(card);
    }
  }catch(error){
    console.error('Featured promotions could not be loaded:',error);
    list.replaceChildren(makeText('p','review-meta','ยังโหลดนิยายแนะนำไม่ได้ค่ะ กรุณาตรวจสอบการตั้งค่า public view และ Storage policy ใน Supabase'));
  }
})();
