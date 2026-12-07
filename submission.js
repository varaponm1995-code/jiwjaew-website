
(() => {
  "use strict";

  const SUPABASE_URL = "https://yvkabslbsfxkdsearcxx.supabase.co";
  const SUPABASE_KEY = "sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca";
  const COVER_BUCKET = "novel-covers-pending";
  const MAX_COVER_SIZE = 5 * 1024 * 1024;

  function loadCSS() {
    if (document.querySelector("[data-jw-sub-css]")) return;

    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "submission.css";
    link.dataset.jwSubCss = "1";
    document.head.appendChild(link);
  }

  function loadSupabase() {
    return new Promise((resolve, reject) => {
      if (window.supabase?.createClient) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src =
        "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";

      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async function init() {
    loadCSS();

    if (document.getElementById("jw-sub-root")) return;

    const root = document.createElement("div");
    root.id = "jw-sub-root";

    root.innerHTML = `
      <div class="jw-sub-backdrop" hidden>
        <section
          class="jw-sub-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="jw-sub-title"
        >
          <button class="jw-sub-close" type="button">×</button>

          <h2 id="jw-sub-title">ส่งผลงานกับบ้านจิ๋วแจ๋ว</h2>
          <p>สมัครสมาชิกหรือเข้าสู่ระบบเพื่อส่งนิยายให้ทีมงานพิจารณา</p>

          <div class="jw-sub-auth">
            <label>
              อีเมล
              <input id="jw-sub-email" type="email" required>
            </label>

            <label>
              รหัสผ่าน
              <input
                id="jw-sub-pass"
                type="password"
                minlength="6"
                required
              >
            </label>

            <div class="jw-sub-actions">
              <button id="jw-sub-login" type="button">
                เข้าสู่ระบบ
              </button>

              <button id="jw-sub-register" type="button">
                สมัครสมาชิก
              </button>
            </div>
          </div>

          <form class="jw-sub-form" hidden>
            <label>
              ชื่อผู้เขียน / นามปากกา
              <input name="author_name" required>
            </label>

            <label>
              อีเมลติดต่อ
              <input name="contact_email" type="email">
            </label>

            <label>
              ชื่อเรื่องนิยาย
              <input name="novel_title" required>
            </label>

            <label>
              เรื่องย่อ
              <textarea name="synopsis" rows="3"></textarea>
            </label>

            <label>
              หมวดหมู่
              <select name="category">
                <option value="">เลือกหมวดหมู่</option>
                <option>โรแมนติก</option>
                <option>ดราม่า</option>
                <option>แฟนตาซี</option>
                <option>สืบสวน</option>
                <option>วาย</option>
                <option>พีเรียดไทย</option>
                <option>จีนโบราณ</option>
                <option>อื่น ๆ</option>
              </select>
            </label>

            <label>
              รูปปกนิยาย
              <input
                id="jw-sub-cover"
                name="cover_file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
              >
            </label>

            <small>
              รองรับ JPG, PNG และ WEBP ขนาดไม่เกิน 5 MB
            </small>

            <label>
              ลิงก์แพลตฟอร์มต้นทาง
              <input
                name="destination_url"
                type="url"
                required
                placeholder="https://..."
              >
            </label>

            <label>
              จำนวนตอนตัวอย่าง
              <select name="sample_episode_count">
                <option value="5">5 ตอน</option>
                <option value="6">6 ตอน</option>
                <option value="7">7 ตอน</option>
                <option value="8">8 ตอน</option>
                <option value="9">9 ตอน</option>
                <option value="10">10 ตอน</option>
              </select>
            </label>

            <button type="submit">
              ส่งผลงานให้ทีมงานพิจารณา
            </button>
          </form>

          <p class="jw-sub-status" role="status" aria-live="polite"></p>
        </section>
      </div>
    `;

    document.body.appendChild(root);

    const backdrop = root.querySelector(".jw-sub-backdrop");
    const auth = root.querySelector(".jw-sub-auth");
    const form = root.querySelector("form");
    const status = root.querySelector(".jw-sub-status");
    const coverInput = root.querySelector("#jw-sub-cover");
    const submitButton = form.querySelector('button[type="submit"]');

    const open = () => {
      backdrop.hidden = false;
      document.body.classList.add("jw-sub-open");
      status.textContent = "";
    };

    const close = () => {
      backdrop.hidden = true;
      document.body.classList.remove("jw-sub-open");
    };

    document
      .querySelectorAll('a[href="#submit-work"]')
      .forEach((link) => {
        link.addEventListener("click", (event) => {
          event.preventDefault();
          open();
        });
      });

    root.querySelector(".jw-sub-close").onclick = close;

    backdrop.addEventListener("click", (event) => {
      if (event.target === backdrop) close();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !backdrop.hidden) close();
    });

    try {
      await loadSupabase();

      const db = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true
          }
        }
      );

      async function syncSession() {
        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        auth.hidden = !!data.session;
        form.hidden = !data.session;
      }

      root.querySelector("#jw-sub-register").onclick = async () => {
        status.textContent = "กำลังสมัครสมาชิก...";

        const email = root.querySelector("#jw-sub-email").value.trim();
        const password = root.querySelector("#jw-sub-pass").value;

        const { data, error } = await db.auth.signUp({
          email,
          password
        });

        if (error) {
          status.textContent = error.message;
          return;
        }

        await syncSession();

        status.textContent = data.session
          ? "สมัครสมาชิกสำเร็จ กรอกข้อมูลผลงานต่อได้เลย"
          : "สมัครแล้ว กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ";
      };

      root.querySelector("#jw-sub-login").onclick = async () => {
        status.textContent = "กำลังเข้าสู่ระบบ...";

        const email = root.querySelector("#jw-sub-email").value.trim();
        const password = root.querySelector("#jw-sub-pass").value;

        const { error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) {
          status.textContent = error.message;
          return;
        }

        await syncSession();
        status.textContent = "เข้าสู่ระบบสำเร็จ";
      };

      form.onsubmit = async (event) => {
        event.preventDefault();

        if (submitButton.disabled) return;

        const { data: sessionData, error: sessionError } =
          await db.auth.getSession();

        if (sessionError) {
          status.textContent = "ตรวจสอบบัญชีไม่สำเร็จ กรุณาลองใหม่";
          return;
        }

        const user = sessionData.session?.user;

        if (!user) {
          status.textContent = "กรุณาเข้าสู่ระบบก่อน";
          return;
        }

        const values = Object.fromEntries(
          new FormData(form).entries()
        );

        const coverFile = coverInput.files?.[0] || null;

        if (coverFile) {
          const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
          ];

          if (!allowedTypes.includes(coverFile.type)) {
            status.textContent =
              "กรุณาเลือกไฟล์ JPG, PNG หรือ WEBP เท่านั้น";
            return;
          }

          if (coverFile.size > MAX_COVER_SIZE) {
            status.textContent =
              "รูปปกมีขนาดเกิน 5 MB กรุณาเลือกไฟล์ใหม่";
            return;
          }
        }

        submitButton.disabled = true;

        try {
          let coverPath = null;

          if (coverFile) {
            status.textContent = "กำลังอัปโหลดรูปปก...";

            const extension = coverFile.name
              .split(".")
              .pop()
              .toLowerCase();

            const safeExtension = ["jpg", "jpeg", "png", "webp"]
              .includes(extension)
              ? extension
              : "jpg";

            const filePath =
              `${user.id}/${crypto.randomUUID()}.${safeExtension}`;

            const { data: uploadData, error: uploadError } =
              await db.storage
                .from(COVER_BUCKET)
                .upload(filePath, coverFile, {
                  cacheControl: "3600",
                  upsert: false,
                  contentType: coverFile.type
                });

            if (uploadError) throw uploadError;

            coverPath = uploadData.path;
          }

          status.textContent = "กำลังส่งข้อมูลผลงาน...";

          const row = {
            user_id: user.id,
            author_name: values.author_name.trim(),
            contact_email:
              values.contact_email.trim() || user.email,
            novel_title: values.novel_title.trim(),
            synopsis: values.synopsis.trim() || null,
            category: values.category || null,

            // เก็บตำแหน่งไฟล์ใน Private Bucket
            cover_url: coverPath,

            destination_url: values.destination_url.trim(),
            sample_episode_count:
              Number(values.sample_episode_count),
            status: "pending"
          };

          const { error: insertError } = await db
            .from("author_submissions")
            .insert(row);

          if (insertError) throw insertError;

          form.reset();

          status.textContent =
            "ส่งผลงานเรียบร้อยแล้ว ทีมงานจะตรวจสอบและแจ้งผลภายหลัง";

        } catch (error) {
          console.error("Submission error:", error);

          status.textContent =
            "ส่งผลงานไม่สำเร็จ: " +
            (error.message || "กรุณาลองใหม่อีกครั้ง");

        } finally {
          submitButton.disabled = false;
        }
      };

      await syncSession();

    } catch (error) {
      console.error(error);

      status.textContent =
        "ระบบเชื่อมต่อไม่สำเร็จ กรุณาลองใหม่ภายหลัง";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {
      once: true
    });
  } else {
    init();
  }
})();
