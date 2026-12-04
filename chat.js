(function () {
  "use strict";
  const SUPABASE_URL = "https://yvkabslbsfxkdsearcxx.supabase.co";
  const SUPABASE_KEY = "sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca";
  const TOKEN_KEY = "jiwjaew_chat_token_v1";
  const THREAD_KEY = "jiwjaew_chat_thread_v1";
  const NAME_KEY = "jiwjaew_chat_name_v1";

  function getToken() {
    let token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      const bytes = new Uint8Array(32);
      crypto.getRandomValues(bytes);
      token = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
      localStorage.setItem(TOKEN_KEY, token);
    }
    return token;
  }
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (window.supabase?.createClient) return resolve();
      const existing = document.querySelector('script[data-jiwjaew-supabase]');
      if (existing) {
        existing.addEventListener("load", resolve, { once: true });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = src; script.dataset.jiwjaewSupabase = "true";
      script.onload = resolve; script.onerror = reject;
      document.head.appendChild(script);
    });
  }
  function addStyles() {
    if (document.querySelector('link[data-jiwjaew-chat-css]')) return;
    const link = document.createElement("link");
    link.rel = "stylesheet"; link.href = "chat.css";
    link.dataset.jiwjaewChatCss = "true"; document.head.appendChild(link);
  }

  async function start() {
    addStyles();
    await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
    const token = getToken();
    const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      global: { headers: { "x-chat-token": token } },
      auth: { persistSession: true, autoRefreshToken: true }
    });

    const root = document.createElement("div");
    root.id = "jiwjaew-chat-root";
    root.innerHTML = `
   <button class="jw-chat-fab" type="button" aria-label="เปิดแชตสด">
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M8 12c0-6 6-10 14-10s14 4 14 10-6 10-14 10c-2 0-4-.3-6-1l-7 4 2-7c-2-2-3-4-3-6z" fill="white"/>
    <path d="M23 25c1 7 7 11 15 11h1l5 4-1-6c2-2 3-4 3-7 0-6-5-10-12-10" fill="white"/>
  </svg> 
<span class="jw-chat-badge" id="jwChatBadge" hidden>0</span>
</button>
      <section class="jw-chat-panel" aria-label="แชตสดบ้านจิ๋วแจ๋ว" hidden>
        <header class="jw-chat-head"><div><strong>แชตสดบ้านจิ๋วแจ๋ว</strong><small>พูดคุยกับทีมงานได้ที่นี่ค่ะ</small></div><button class="jw-chat-close" type="button" aria-label="ปิดแชต">×</button></header>
        <div class="jw-chat-name"><label for="jwChatName">ชื่อที่ใช้สนทนา</label><input id="jwChatName" maxlength="60" placeholder="กรอกชื่อของคุณ"><button id="jwChatStart" type="button">เริ่มสนทนา</button></div>
        <div class="jw-chat-conversation" hidden><div class="jw-chat-messages" aria-live="polite"></div><form class="jw-chat-send"><input id="jwChatMessage" maxlength="2000" autocomplete="off" placeholder="พิมพ์ข้อความ..." required><button type="submit">ส่ง</button></form></div>
        <p class="jw-chat-status" role="status"></p>
      </section>`;
    document.body.appendChild(root);

    const panel = root.querySelector(".jw-chat-panel");
    const fab = root.querySelector(".jw-chat-fab"); 
    const badge = root.querySelector("#jwChatBadge");
    let lastMessageCount = 0;
    const nameWrap = root.querySelector(".jw-chat-name");
    const nameInput = root.querySelector("#jwChatName");
    const startBtn = root.querySelector("#jwChatStart");
    const conversation = root.querySelector(".jw-chat-conversation");
    const messagesEl = root.querySelector(".jw-chat-messages");
    const form = root.querySelector(".jw-chat-send");
    const messageInput = root.querySelector("#jwChatMessage");
    const status = root.querySelector(".jw-chat-status"); 
    
    function updateChatBadge(count) {
    const unread = Math.max(0, count);

  if (unread > 0) {
    badge.textContent = unread > 99 ? "99+" : String(unread);
    badge.hidden = false;
  } else {
    badge.hidden = true;
  }
}
    nameInput.value = localStorage.getItem(NAME_KEY) || "";
    const setStatus = value => { status.textContent = value || ""; };

    function openPanel() {
      panel.hidden = false;
      if (localStorage.getItem(THREAD_KEY)) {
      nameWrap.hidden = true;
      conversation.hidden = false;
      updateChatBadge(0);
      loadMessages();
      }
    }
    fab.addEventListener("click", openPanel);
    root.querySelector(".jw-chat-close").addEventListener("click", () => { panel.hidden = true; });

    const contact = document.querySelector(".contact-page");
    const donate = contact?.querySelector(".donate-section");
    if (contact && !document.getElementById("jiwjaew-chat-embed")) {
      const embed = document.createElement("section");
      embed.id = "jiwjaew-chat-embed"; embed.className = "jw-chat-embed";
      embed.innerHTML = `<span>JIW JAEW LIVE CHAT</span><h2>💬 พูดคุยกับบ้านจิ๋วแจ๋ว</h2><p>มีคำถามหรือข้อเสนอแนะ ส่งข้อความหาเราได้เลยค่ะ</p><button type="button">เปิดหน้าต่างแชตสด</button>`;
      embed.querySelector("button").addEventListener("click", openPanel);
      if (donate) contact.insertBefore(embed, donate); else contact.appendChild(embed);
    }

    async function ensureThread() {
      let id = localStorage.getItem(THREAD_KEY);
      if (id) {
        const { data, error } = await db.from("chat_threads").select("id,status").eq("id", id).maybeSingle();
        if (error) throw error;
        if (data?.status === "open") return id;
        localStorage.removeItem(THREAD_KEY);
      }
      const guestName = nameInput.value.trim();
      if (!guestName) throw new Error("กรุณากรอกชื่อก่อนเริ่มสนทนาค่ะ");
      const { data, error } = await db.from("chat_threads").insert({
        guest_token: token, guest_name: guestName
      }).select("id").single();
      if (error) throw error;
      localStorage.setItem(NAME_KEY, guestName);
      localStorage.setItem(THREAD_KEY, data.id);
      return data.id;
    }

    async function loadMessages() {
      const id = localStorage.getItem(THREAD_KEY);
      if (!id) return;
      const { data, error } = await db.from("chat_messages")
        .select("id,sender_type,message,created_at").eq("thread_id", id)
        .order("created_at", { ascending: true }).limit(100);
      if (error) { setStatus("ยังโหลดข้อความไม่ได้ กรุณาลองใหม่ค่ะ"); console.error(error); return; }
      messagesEl.replaceChildren();
      (data || []).forEach(item => {
        const bubble = document.createElement("div");
        bubble.className = "jw-chat-bubble " + (item.sender_type === "guest" ? "is-guest" : "is-admin");
        const body = document.createElement("div"); body.textContent = item.message;
        const time = document.createElement("small");
        time.textContent = new Date(item.created_at).toLocaleString("th-TH", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" });
        bubble.append(body, time); messagesEl.appendChild(bubble);
      });
      messagesEl.scrollTop = messagesEl.scrollHeight; setStatus("");
    }

    startBtn.addEventListener("click", async () => {
      startBtn.disabled = true; setStatus("กำลังเชื่อมต่อ...");
      try {
        await ensureThread(); nameWrap.hidden = true; conversation.hidden = false;
        await loadMessages(); messageInput.focus();
      } catch (error) {
        console.error("Jiwjaew chat start error:", error);
        setStatus(error.message || "เริ่มแชตไม่สำเร็จ กรุณาลองใหม่ค่ะ");
      } finally { startBtn.disabled = false; }
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const message = messageInput.value.trim();
      const threadId = localStorage.getItem(THREAD_KEY);
      if (!message || !threadId) return;
      const button = form.querySelector("button"); button.disabled = true;
      try {
        const { error } = await db.from("chat_messages").insert({ thread_id: threadId, sender_type: "guest", message });
        if (error) throw error;
        messageInput.value = ""; await loadMessages();
      } catch (error) {
        console.error("Jiwjaew chat send error:", error);
        setStatus("ส่งข้อความไม่สำเร็จ กรุณาลองอีกครั้งค่ะ");
      } finally { button.disabled = false; }
    });

    if (localStorage.getItem(THREAD_KEY)) { nameWrap.hidden = true; conversation.hidden = false; }
function getChatReadKey(id) {
  return "jiwjaew_chat_last_read_" + id;
}

async function checkNewAdminMessages() {
  const id = localStorage.getItem(THREAD_KEY);
  if (!id) return;

  const { data, error } = await db
    .from("chat_messages")
    .select("id,created_at")
    .eq("thread_id", id)
    .eq("sender_type", "admin")
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) {
    console.error("Chat notification error:", error);
    return;
  }

  if (!data || data.length === 0) {
    updateChatBadge(0);
    return;
  }

  const latest = data[0].created_at;
  const readKey = getChatReadKey(id);

  // ถ้าเปิดอ่านข้อความอยู่ ให้บันทึกว่าอ่านข้อความล่าสุดแล้ว
  if (!panel.hidden && !conversation.hidden) {
    localStorage.setItem(readKey, latest);
    updateChatBadge(0);
    return;
  }

  let lastRead = localStorage.getItem(readKey);

  // ครั้งแรกให้ตั้งต้นจากข้อความล่าสุด ไม่แจ้งเตือนข้อความเก่า
  if (!lastRead) {
    localStorage.setItem(readKey, latest);
    updateChatBadge(0);
    return;
  }

  const { count, error: countError } = await db
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("thread_id", id)
    .eq("sender_type", "admin")
    .gt("created_at", lastRead);

  if (countError) {
    console.error("Chat unread count error:", countError);
    return;
  }

  updateChatBadge(count || 0);
}
   window.setInterval(() => {
  checkNewAdminMessages();

  if (!panel.hidden && !conversation.hidden) {
    loadMessages();
  }
}, 5000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => start().catch(console.error), { once:true });
  else start().catch(console.error);
})();
