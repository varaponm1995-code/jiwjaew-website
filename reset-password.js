(() => {
  'use strict';
  const SUPABASE_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);
  const message = (text, kind = '') => {
    $('resetMessage').textContent = text;
    $('resetMessage').className = 'message ' + kind;
  };

  async function prepareRecovery() {
    const params = new URLSearchParams(window.location.search);
    const tokenHash = params.get('token_hash');
    const type = params.get('type');
    if (tokenHash && type === 'recovery') {
      const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (error) {
        message('ลิงก์ตั้งรหัสผ่านไม่ถูกต้องหรือหมดอายุ กรุณาขออีเมลรีเซ็ตรหัสผ่านใหม่ค่ะ', 'error');
        $('resetForm').hidden = true;
        return;
      }
      message('ยืนยันลิงก์แล้วค่ะ กรุณาตั้งรหัสผ่านใหม่');
      return;
    }

    const { data } = await client.auth.getSession();
    if (!data.session) {
      message('ไม่พบลิงก์รีเซ็ตรหัสผ่าน กรุณาเปิดจากอีเมลฉบับล่าสุดอีกครั้งค่ะ', 'error');
      $('resetForm').hidden = true;
    }
  }

  $('resetForm').addEventListener('submit', async event => {
    event.preventDefault();
    const password = $('newPassword').value;
    const confirm = $('confirmPassword').value;
    if (password.length < 8) return message('รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษรค่ะ', 'error');
    if (password !== confirm) return message('รหัสผ่านทั้งสองช่องไม่ตรงกันค่ะ', 'error');

    $('saveButton').disabled = true;
    message('กำลังบันทึกรหัสผ่านใหม่…');
    const { error } = await client.auth.updateUser({ password });
    $('saveButton').disabled = false;
    if (error) return message('บันทึกรหัสผ่านไม่สำเร็จ: ' + error.message, 'error');

    $('resetForm').hidden = true;
    $('backLink').hidden = false;
    message('ตั้งรหัสผ่านใหม่เรียบร้อยแล้วค่ะ ตอนนี้เข้าสู่ระบบหลังบ้านได้เลย', 'success');
  });

  prepareRecovery();
})();