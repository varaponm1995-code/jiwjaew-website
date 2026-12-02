(() => {
  'use strict';

  const SUPABASE_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const $ = (id) => document.getElementById(id);
  const loginPanel = $('loginPanel');
  const dashboard = $('dashboard');
  const loginMessage = $('loginMessage');
  const dashboardMessage = $('dashboardMessage');
  const submissionList = $('submissionList');
  const template = $('submissionTemplate');
  let currentRows = [];

  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  }[ch]));

  function message(el, text, kind = '') {
    el.textContent = text;
    el.className = `message ${kind}`;
  }

  function showLogin(text = '') {
    loginPanel.hidden = false;
    dashboard.hidden = true;
    $('logoutBtn').hidden = true;
    $('changePasswordBtn').hidden = true;
    $('passwordPanel').hidden = true;
    if (text) message(loginMessage, text, 'error');
  }

  function showDashboard() {
    loginPanel.hidden = true;
    dashboard.hidden = false;
    $('logoutBtn').hidden = false;
    $('changePasswordBtn').hidden = false;
  }

  async function verifyAdmin(user) {
    const { data, error } = await client
      .from('user_roles')
      .select('is_admin')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) throw new Error('ตรวจสอบสิทธิ์ผู้ดูแลไม่สำเร็จ: ' + error.message);
    if (!data || data.is_admin !== true) {
      await client.auth.signOut();
      throw new Error('บัญชีนี้ยังไม่มีสิทธิ์ผู้ดูแล กรุณาใช้บัญชีแอดมิน');
    }
  }

  function updateStats(rows) {
    $('countAll').textContent = rows.length;
    $('countPending').textContent = rows.filter(x => x.status === 'pending').length;
    $('countApproved').textContent = rows.filter(x => x.status === 'approved').length;
    $('countRejected').textContent = rows.filter(x => x.status === 'rejected').length;
  }

  function statusLabel(status) {
    return ({pending:'รอพิจารณา', approved:'อนุมัติแล้ว', rejected:'ไม่ผ่าน'})[status] || status;
  }

  function renderRows() {
    const filter = $('statusFilter').value;
    const rows = filter === 'all' ? currentRows : currentRows.filter(row => row.status === filter);
    submissionList.replaceChildren();

    if (!rows.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'ยังไม่มีรายการในสถานะนี้';
      submissionList.append(empty);
      return;
    }

    rows.forEach(row => {
      const fragment = template.content.cloneNode(true);
      const card = fragment.querySelector('.submission-card');
      card.dataset.id = row.id;
      fragment.querySelector('.status').textContent = statusLabel(row.status);
      fragment.querySelector('.status').classList.add(`status-${row.status}`);
      fragment.querySelector('.novel-title').textContent = row.novel_title || 'ไม่มีชื่อเรื่อง';
      fragment.querySelector('.author').textContent = `ผู้เขียน: ${row.author_name || '-'}`;
      fragment.querySelector('.created').textContent = row.created_at
        ? new Date(row.created_at).toLocaleString('th-TH') : '';
      fragment.querySelector('.category').textContent = row.category || '-';
      fragment.querySelector('.samples').textContent = `${row.sample_episode_count ?? '-'} ตอน`;
      fragment.querySelector('.contact').textContent = row.contact_email || '-';
      fragment.querySelector('.synopsis').textContent = row.synopsis || 'ไม่มีเรื่องย่อ';
      fragment.querySelector('.admin-note').value = row.admin_note || '';

      const links = fragment.querySelector('.links');
      if (row.cover_url) {
        const cover = document.createElement('a');
        cover.href = row.cover_url; cover.target = '_blank'; cover.rel = 'noopener';
        cover.textContent = 'เปิดภาพปก';
        links.append(cover);
      }
      if (row.destination_url) {
        const destination = document.createElement('a');
        destination.href = row.destination_url; destination.target = '_blank'; destination.rel = 'noopener';
        destination.textContent = 'เปิดลิงก์ต้นทาง';
        links.append(destination);
      }
      card.querySelectorAll('button[data-action]').forEach(button => {
        button.addEventListener('click', () => handleAction(row, card, button.dataset.action));
      });
      submissionList.append(fragment);
    });
  }

  async function loadSubmissions() {
    message(dashboardMessage, 'กำลังโหลดรายการ…');
    const { data, error } = await client
      .from('author_submissions')
      .select('id, user_id, author_name, contact_email, novel_title, synopsis, category, cover_url, destination_url, sample_episode_count, status, admin_note, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      message(dashboardMessage, 'โหลดข้อมูลไม่สำเร็จ: ' + error.message, 'error');
      return;
    }
    currentRows = data || [];
    updateStats(currentRows);
    renderRows();
    message(dashboardMessage, `โหลดข้อมูลแล้ว ${currentRows.length} รายการ`, 'success');
  }

  async function handleAction(row, card, action) {
    const note = card.querySelector('.admin-note').value.trim();
    const update = { admin_note: note, updated_at: new Date().toISOString() };
    if (action === 'approved' || action === 'rejected') {
      update.status = action;
      const confirmText = action === 'approved' ? 'ยืนยันอนุมัติผลงานนี้หรือไม่?' : 'ยืนยันไม่อนุมัติผลงานนี้หรือไม่?';
      if (!window.confirm(confirmText)) return;
    }

    const buttons = [...card.querySelectorAll('button')];
    buttons.forEach(button => button.disabled = true);
    const { error } = await client.from('author_submissions').update(update).eq('id', row.id);
    buttons.forEach(button => button.disabled = false);

    if (error) {
      message(dashboardMessage, 'บันทึกไม่สำเร็จ: ' + error.message, 'error');
      return;
    }
    message(dashboardMessage, action === 'note' ? 'บันทึกหมายเหตุแล้ว' : 'อัปเดตสถานะผลงานแล้ว', 'success');
    await loadSubmissions();
  }

  $('loginForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    message(loginMessage, 'กำลังเข้าสู่ระบบ…');
    const { data, error } = await client.auth.signInWithPassword({
      email: $('email').value.trim(),
      password: $('password').value
    });
    if (error) {
      message(loginMessage, 'เข้าสู่ระบบไม่สำเร็จ: ' + error.message, 'error');
      return;
    }
    try {
      await verifyAdmin(data.user);
      showDashboard();
      await loadSubmissions();
    } catch (err) {
      showLogin(err.message);
    }
  });

  $('forgotPasswordBtn').addEventListener('click', async () => {
    const email = $('email').value.trim();

    if (!email) {
      message(loginMessage, 'กรุณากรอกอีเมลก่อนกดลืมรหัสผ่านค่ะ', 'error');
      $('email').focus();
      return;
    }

    message(loginMessage, 'กำลังส่งลิงก์รีเซ็ตรหัสผ่าน…');

    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: 'https://varaponm1995-code.github.io/jiwjaew-website/reset-password.html'
    });

    if (error) {
      message(loginMessage, 'ส่งลิงก์ไม่สำเร็จ: ' + error.message, 'error');
      return;
    }

    message(loginMessage, 'ส่งลิงก์รีเซ็ตรหัสผ่านแล้ว กรุณาตรวจสอบอีเมลค่ะ', 'success');
  }); 

  $('changePasswordBtn').addEventListener('click', () => {
    $('passwordPanel').hidden = !$('passwordPanel').hidden;
    if (!$('passwordPanel').hidden) {
      $('passwordForm').reset();
      message($('passwordMessage'), '');
      $('newPassword').focus();
    }
  });

  $('cancelPasswordBtn').addEventListener('click', () => {
    $('passwordPanel').hidden = true;
    $('passwordForm').reset();
    message($('passwordMessage'), '');
  });

  $('passwordForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const newPassword = $('newPassword').value;
    const confirmPassword = $('confirmPassword').value;
    if (newPassword.length < 8) {
      message($('passwordMessage'), 'รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      message($('passwordMessage'), 'รหัสผ่านทั้งสองช่องไม่ตรงกัน', 'error');
      return;
    }

    const saveButton = $('savePasswordBtn');
    saveButton.disabled = true;
    message($('passwordMessage'), 'กำลังบันทึกรหัสผ่าน…');
    const { error } = await client.auth.updateUser({ password: newPassword });
    saveButton.disabled = false;

    if (error) {
      message($('passwordMessage'), 'เปลี่ยนรหัสผ่านไม่สำเร็จ: ' + error.message, 'error');
      return;
    }
    $('passwordForm').reset();
    message($('passwordMessage'), 'เปลี่ยนรหัสผ่านเรียบร้อยแล้วค่ะ กรุณาเก็บรหัสผ่านใหม่ไว้ในที่ปลอดภัย', 'success');
  });

  $('logoutBtn').addEventListener('click', async () => {
    await client.auth.signOut();
    showLogin('ออกจากระบบแล้ว');
  });
  $('refreshBtn').addEventListener('click', loadSubmissions);
  $('statusFilter').addEventListener('change', renderRows);

  client.auth.getSession().then(async ({ data, error }) => {
    if (error || !data.session) return showLogin();
    try {
      await verifyAdmin(data.session.user);
      showDashboard();
      await loadSubmissions();
    } catch (err) {
      showLogin(err.message);
    }
  });
})();
