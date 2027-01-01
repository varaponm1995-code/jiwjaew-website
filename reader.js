(() => {
  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';

  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const menuButton = document.getElementById('menuBtn');
  const nav = document.getElementById('nav');
  menuButton?.addEventListener('click', () => {
    const open = nav?.classList.toggle('open') ?? false;
    menuButton.setAttribute('aria-expanded', String(open));
  });

  const status = document.getElementById('readerStatus');
  const header = document.getElementById('novelHeader');
  const episodeList = document.getElementById('episodeList');
  const episodeTitle = document.getElementById('episodeTitle');
  const episodeBody = document.getElementById('episodeBody');
  const params = new URLSearchParams(window.location.search);
  const novelId = params.get('id');
  const requestedEpisodeId = params.get('episode');

  const text = (value, fallback = '') => value == null || value === '' ? fallback : String(value);
  const addText = (parent, tag, className, value) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = value;
    parent.appendChild(el);
    return el;
  };

  if (!novelId) {
    status.textContent = 'ไม่พบรหัสนิยาย กรุณากลับไปเลือกนิยายจากหน้ารวมนิยายค่ะ';
    header.replaceChildren();
    addText(header, 'p', 'reader-empty', 'ลิงก์นี้ไม่มีรหัสนิยาย');
    episodeList.replaceChildren();
    return;
  }

  (async () => {
    try {
      if (!window.supabase?.createClient) throw new Error('โหลด Supabase client ไม่สำเร็จ');
      const client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);

      const { data: novel, error: novelError } = await client
        .from('novels')
        .select('*')
        .eq('id', novelId)
        .eq('is_published', true)
        .maybeSingle();
      if (novelError) throw novelError;
      if (!novel) {
        status.textContent = 'ไม่พบนิยาย หรือเรื่องนี้ยังไม่ได้เผยแพร่ค่ะ';
        header.replaceChildren();
        addText(header, 'p', 'reader-empty', 'ไม่พบนิยายที่เผยแพร่แล้ว');
        episodeList.replaceChildren();
        return;
      }

      const novelTitle = text(novel.title, 'นิยายไม่มีชื่อ');
      const recordReadingEvent = async (eventType, episode = null) => {
        const { error } = await client.from('site_visits').insert({
          page_path: window.location.pathname + window.location.search,
          referrer: document.referrer || null,
          event_type: eventType,
          item_id: String(novel.id),
          item_title: novelTitle,
          event_detail: episode
            ? `ตอนที่ ${episode.episode_number} · ${text(episode.title, 'ไม่มีชื่อตอน')}`
            : null
        });
        if (error) console.warn('บันทึกกิจกรรมการอ่านไม่สำเร็จ:', error.message);
        else console.info('บันทึกกิจกรรมการอ่านสำเร็จ:', eventType, novelTitle);
      };
      await recordReadingEvent('novel_open');
      const { error: viewCountError } = await client.rpc('record_novel_view', { p_novel_id: String(novel.id) });
      if (viewCountError) console.warn('นับยอดเข้าชมไม่สำเร็จ:', viewCountError.message);

      header.replaceChildren();
      const coverUrl = novel.cover_url || novel.cover_image_url || novel.cover_image || novel.image_url;
      if (coverUrl) {
        const cover = document.createElement('img');
        cover.className = 'reader-cover';
        cover.src = coverUrl;
        cover.alt = 'ปก ' + text(novel.title, 'นิยาย');
        header.appendChild(cover);
      }
      const details = document.createElement('div');
      addText(details, 'h1', 'reader-title', text(novel.title, 'นิยายไม่มีชื่อ'));
      addText(details, 'p', 'reader-meta', 'โดย ' + text(novel.author_name || novel.pen_name, 'ไม่ระบุนามปากกา'));
      addText(details, 'p', 'reader-summary', text(novel.synopsis, 'ยังไม่มีเรื่องย่อ'));
      if (novel.category) addText(details, 'span', 'live-novel-category', text(novel.category));
      const shelfActions = document.createElement('div');
      shelfActions.className = 'reader-shelf-actions';
      details.appendChild(shelfActions);

      const { data: sessionData } = await client.auth.getSession();
      const signedInUser = sessionData.session?.user || null;
      const shelfTypes = [
        { type: 'saved', label: '📚 เก็บเข้าชั้น' },
        { type: 'favorite', label: '💗 เล่มโปรด' }
      ];
      let shelfRows = [];
      if (signedInUser) {
        const { data: savedRows, error: shelfReadError } = await client
          .from('member_novel_shelf')
          .select('shelf_type')
          .eq('user_id', signedInUser.id)
          .eq('novel_id', novel.id);
        if (shelfReadError) console.warn('อ่านชั้นหนังสือไม่สำเร็จ:', shelfReadError);
        shelfRows = savedRows || [];
      }

      shelfTypes.forEach(item => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'reader-shelf-button';
        const isActive = () => shelfRows.some(row => row.shelf_type === item.type);
        const updateButton = () => {
          button.classList.toggle('active', isActive());
          button.setAttribute('aria-pressed', String(isActive()));
          button.textContent = isActive()
            ? (item.type === 'saved' ? '✓ อยู่ในชั้นหนังสือ' : '✓ เป็นเล่มโปรด')
            : item.label;
        };
        updateButton();
        button.addEventListener('click', async () => {
          if (!signedInUser) {
            const next = 'reading.html?id=' + encodeURIComponent(novel.id);
            window.location.href = 'account.html?next=' + encodeURIComponent(next);
            return;
          }
          button.disabled = true;
          try {
            if (isActive()) {
              const { error } = await client.from('member_novel_shelf')
                .delete()
                .eq('user_id', signedInUser.id)
                .eq('novel_id', novel.id)
                .eq('shelf_type', item.type);
              if (error) throw error;
              shelfRows = shelfRows.filter(row => row.shelf_type !== item.type);
            } else {
              const { error } = await client.from('member_novel_shelf')
                .insert({ user_id: signedInUser.id, novel_id: novel.id, shelf_type: item.type });
              if (error) throw error;
              shelfRows.push({ shelf_type: item.type });
            }
            updateButton();
          } catch (error) {
            console.error('บันทึกชั้นหนังสือไม่สำเร็จ:', error);
            alert('บันทึกไม่สำเร็จค่ะ กรุณาลองใหม่อีกครั้ง');
          } finally {
            button.disabled = false;
          }
        });
        shelfActions.appendChild(button);
      });
      // แสดงรายละเอียดนิยายและปุ่มชั้นหนังสือในส่วนหัวหน้าอ่าน
      header.appendChild(details);

      const { data: episodes, error: episodeError } = await client
        .from('episodes')
        .select('id, novel_id, episode_number, title, content, is_published')
        .eq('novel_id', novelId)
        .eq('is_published', true)
        .order('episode_number', { ascending: true });
      if (episodeError) throw episodeError;

      const publishedEpisodes = episodes || [];
      status.textContent = publishedEpisodes.length
        ? `เผยแพร่แล้ว ${publishedEpisodes.length} ตอน`
        : 'นิยายเรื่องนี้ยังไม่มีตอนที่เผยแพร่ค่ะ';
      episodeList.replaceChildren();

      if (!publishedEpisodes.length) {
        addText(episodeList, 'p', 'reader-empty', 'ยังไม่มีตอนที่เปิดให้อ่านค่ะ');
        episodeTitle.textContent = 'ยังไม่มีตอน';
        episodeBody.textContent = '';
        return;
      }

      const showEpisode = episode => {
        recordReadingEvent('episode_read', episode);
        episodeTitle.textContent = `ตอนที่ ${episode.episode_number} · ${text(episode.title, 'ไม่มีชื่อตอน')}`;
        episodeBody.textContent = text(episode.content, 'ตอนนี้ยังไม่มีเนื้อหาค่ะ');
        episodeList.querySelectorAll('button').forEach(button => {
          const active = button.dataset.episodeId === String(episode.id);
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
        });
        const url = new URL(window.location.href);
        url.searchParams.set('episode', episode.id);
        window.history.replaceState({}, '', url);
      };

      publishedEpisodes.forEach(episode => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'episode-button';
        button.dataset.episodeId = episode.id;
        button.textContent = `ตอนที่ ${episode.episode_number} · ${text(episode.title, 'ไม่มีชื่อตอน')}`;
        button.addEventListener('click', () => showEpisode(episode));
        episodeList.appendChild(button);
      });

      const initialEpisode = publishedEpisodes.find(item => String(item.id) === requestedEpisodeId) || publishedEpisodes[0];
      showEpisode(initialEpisode);
    } catch (error) {
      console.error('Reader page:', error);
      status.textContent = 'โหลดข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อและ Policy ของ Supabase';
      header.replaceChildren();
      addText(header, 'p', 'reader-empty', 'ระบบไม่สามารถโหลดข้อมูลนิยายได้ในขณะนี้ค่ะ');
      episodeList.replaceChildren();
      addText(episodeList, 'p', 'reader-empty', text(error.message, 'เกิดข้อผิดพลาด'));
    }
  })();
})();