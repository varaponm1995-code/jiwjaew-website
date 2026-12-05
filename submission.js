(() => {
"use strict";
const URL = "https://yvkabslbsfxkdsearcxx.supabase.co";
const KEY = "sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca";
function css(){if(document.querySelector('[data-jw-sub-css]'))return;const l=document.createElement("link");l.rel="stylesheet";l.href="submission.css";l.dataset.jwSubCss="1";document.head.appendChild(l);}
function load(){return new Promise((ok,no)=>{if(window.supabase?.createClient)return ok();const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";s.onload=ok;s.onerror=no;document.head.appendChild(s);});}
async function init(){
 css(); if(document.getElementById("jw-sub-root"))return;
 const root=document.createElement("div");root.id="jw-sub-root";
 root.innerHTML=`<div class="jw-sub-backdrop" hidden><section class="jw-sub-modal" role="dialog" aria-modal="true"><button class="jw-sub-close" type="button">×</button><h2>ส่งผลงานกับบ้านจิ๋วแจ๋ว</h2><p>สมัครสมาชิกหรือเข้าสู่ระบบเพื่อส่งนิยายให้ทีมงานพิจารณา</p>
 <div class="jw-sub-auth"><label>อีเมล<input id="jw-sub-email" type="email" required></label><label>รหัสผ่าน<input id="jw-sub-pass" type="password" minlength="6" required></label><div class="jw-sub-actions"><button id="jw-sub-login" type="button">เข้าสู่ระบบ</button><button id="jw-sub-register" type="button">สมัครสมาชิก</button></div></div>
 <form class="jw-sub-form" hidden>
 <label>ชื่อผู้เขียน / นามปากกา<input name="author_name" required></label><label>อีเมลติดต่อ<input name="contact_email" type="email"></label><label>ชื่อเรื่องนิยาย<input name="novel_title" required></label><label>เรื่องย่อ<textarea name="synopsis" rows="3"></textarea></label>
 <label>หมวดหมู่<select name="category"><option value="">เลือกหมวดหมู่</option><option>โรแมนติก</option><option>ดราม่า</option><option>แฟนตาซี</option><option>สืบสวน</option><option>วาย</option><option>พีเรียดไทย</option><option>จีนโบราณ</option><option>อื่น ๆ</option></select></label>
 <label>ลิงก์รูปปก<input name="cover_url" type="url"></label><label>ลิงก์แพลตฟอร์มต้นทาง<input name="destination_url" type="url" required></label>
 <label>จำนวนตอนตัวอย่าง<select name="sample_episode_count"><option value="5">5 ตอน</option><option value="6">6 ตอน</option><option value="7">7 ตอน</option><option value="8">8 ตอน</option><option value="9">9 ตอน</option><option value="10">10 ตอน</option></select></label>
 <button type="submit">ส่งผลงานให้ทีมงานพิจารณา</button></form><p class="jw-sub-status" role="status"></p></section></div>`;
 document.body.appendChild(root);
 const back=root.querySelector(".jw-sub-backdrop"), auth=root.querySelector(".jw-sub-auth"), form=root.querySelector("form"), status=root.querySelector(".jw-sub-status");
 const open=()=>{back.hidden=false;document.body.classList.add("jw-sub-open");status.textContent="";};
 const close=()=>{back.hidden=true;document.body.classList.remove("jw-sub-open");};
 document.querySelectorAll('a[href="#submit-work"]').forEach(a=>a.addEventListener("click",e=>{e.preventDefault();open();}));
 root.querySelector(".jw-sub-close").onclick=close;back.addEventListener("click",e=>{if(e.target===back)close();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!back.hidden)close();});
 try{
  await load();const db=window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true}});
  async function sync(){const {data,error}=await db.auth.getSession();if(error)throw error;auth.hidden=!!data.session;form.hidden=!data.session;}
  root.querySelector("#jw-sub-register").onclick=async()=>{status.textContent="กำลังสมัครสมาชิก...";const {data,error}=await db.auth.signUp({email:root.querySelector("#jw-sub-email").value.trim(),password:root.querySelector("#jw-sub-pass").value});if(error){status.textContent=error.message;return;}await sync();status.textContent=data.session?"สมัครสำเร็จ กรอกข้อมูลผลงานต่อได้เลย":"สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ";};
  root.querySelector("#jw-sub-login").onclick=async()=>{status.textContent="กำลังเข้าสู่ระบบ...";const {error}=await db.auth.signInWithPassword({email:root.querySelector("#jw-sub-email").value.trim(),password:root.querySelector("#jw-sub-pass").value});if(error){status.textContent=error.message;return;}await sync();status.textContent="เข้าสู่ระบบสำเร็จ";};
  form.onsubmit=async e=>{e.preventDefault();const {data}=await db.auth.getSession();const user=data.session?.user;if(!user){status.textContent="กรุณาเข้าสู่ระบบก่อน";return;}const v=Object.fromEntries(new FormData(form).entries());const row={user_id:user.id,author_name:v.author_name.trim(),contact_email:v.contact_email.trim()||user.email,novel_title:v.novel_title.trim(),synopsis:v.synopsis.trim()||null,category:v.category||null,cover_url:v.cover_url.trim()||null,destination_url:v.destination_url.trim(),sample_episode_count:Number(v.sample_episode_count),status:"pending"};const b=form.querySelector('button[type="submit"]');b.disabled=true;status.textContent="กำลังส่งผลงาน...";const {error}=await db.from("author_submissions").insert(row);b.disabled=false;if(error){status.textContent="ส่งไม่สำเร็จ: "+error.message;console.error(error);return;}form.reset();status.textContent="ส่งผลงานเรียบร้อยแล้ว ทีมงานจะตรวจสอบและแจ้งผลภายหลัง";};
  await sync();
 }catch(err){console.error(err);status.textContent="ระบบเชื่อมต่อไม่สำเร็จ กรุณาลองใหม่ภายหลัง";}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();