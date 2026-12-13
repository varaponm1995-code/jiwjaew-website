/* Public shop catalog: reads active products only. */
(() => {
  const root = document.getElementById('shopProducts');
  if (!root) return;

  const PROJECT_URL = 'https://yvkabslbsfxkdsearcxx.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_JGA8LYWsmQdKyXJheSZfsA_-KOsx6ca';

  const showMessage = (title, message, isError = false) => {
    const box = document.createElement('div');
    box.className = 'shop-empty' + (isError ? ' shop-empty-error' : '');
    const icon = document.createElement('div');
    icon.className = 'icon';
    icon.textContent = isError ? '🌷' : '🛍️';
    const heading = document.createElement('h2');
    heading.textContent = title;
    const paragraph = document.createElement('p');
    paragraph.textContent = message;
    box.append(icon, heading, paragraph);
    root.replaceChildren(box);
  };

  const money = value => Number(value || 0).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const makeGallery = product => {
    const urls = Array.isArray(product.image_urls) && product.image_urls.length
      ? product.image_urls
      : (product.image_url ? [product.image_url] : []);
    const gallery = document.createElement('div');
    gallery.className = 'shop-gallery';

    if (!urls.length) {
      const empty = document.createElement('div');
      empty.className = 'shop-gallery-empty';
      empty.textContent = product.product_type === 'digital' ? '📖' : '🎁';
      gallery.append(empty);
      return gallery;
    }

    let active = 0;
    const img = document.createElement('img');
    img.src = urls[0];
    img.alt = product.name;
    img.loading = 'lazy';
    img.onerror = () => { img.alt = 'ไม่สามารถโหลดรูปสินค้าได้'; };
    gallery.append(img);

    if (urls.length > 1) {
      const prev = document.createElement('button');
      prev.type = 'button';
      prev.className = 'shop-gallery-btn prev';
      prev.textContent = '‹';
      prev.setAttribute('aria-label', 'ดูรูปก่อนหน้า');
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'shop-gallery-btn next';
      next.textContent = '›';
      next.setAttribute('aria-label', 'ดูรูปถัดไป');
      const count = document.createElement('span');
      count.className = 'shop-gallery-count';
      const update = () => {
        img.src = urls[active];
        count.textContent = (active + 1) + ' / ' + urls.length;
      };
      prev.addEventListener('click', () => { active = (active - 1 + urls.length) % urls.length; update(); });
      next.addEventListener('click', () => { active = (active + 1) % urls.length; update(); });
      gallery.append(prev, next, count);
      update();
    }
    return gallery;
  };

  const readCart = () => {
    try { return JSON.parse(localStorage.getItem('jiwjaew_cart') || '[]'); }
    catch (_) { return []; }
  };

  const addToCart = product => {
    const cart = readCart();
    const found = cart.find(item => item.id === product.id);
    if (found) found.quantity += 1;
    else cart.push({
      id: product.id,
      name: product.name || 'สินค้า',
      price: Number(product.price || 0),
      product_type: product.product_type || 'physical',
      image_url: (Array.isArray(product.image_urls) && product.image_urls[0]) || product.image_url || '',
      quantity: 1
    });
    localStorage.setItem('jiwjaew_cart', JSON.stringify(cart));
    alert('เพิ่ม ' + (product.name || 'สินค้า') + ' ลงตะกร้าแล้วค่ะ');
  };

  const render = products => {
    root.replaceChildren();
    if (!products.length) {
      showMessage('ยังไม่มีสินค้าในร้าน', 'ขณะนี้ยังไม่มีสินค้าที่เปิดขายค่ะ กลับมาเยี่ยมชมใหม่อีกครั้งนะคะ');
      return;
    }

    products.forEach(product => {
      const card = document.createElement('article');
      card.className = 'shop-product-card';
      card.append(makeGallery(product));

      const info = document.createElement('div');
      info.className = 'shop-product-info';
      const title = document.createElement('h3');
      title.textContent = product.name || 'สินค้าไม่มีชื่อ';
      const type = document.createElement('span');
      type.className = 'shop-product-type';
      type.textContent = product.product_type === 'digital' ? '📖 สินค้าดิจิทัล' : '📦 สินค้าจัดส่งจริง';
      info.append(title, type);

      if (product.category) {
        const category = document.createElement('div');
        category.className = 'shop-product-stock';
        category.textContent = 'หมวดหมู่: ' + product.category;
        info.append(category);
      }
      if (product.description) {
        const description = document.createElement('p');
        description.className = 'shop-product-description';
        description.textContent = product.description;
        info.append(description);
      }

      const price = document.createElement('p');
      price.className = 'shop-product-price';
      price.textContent = money(product.price) + ' บาท';
      info.append(price);

      const stock = document.createElement('p');
      stock.className = 'shop-product-stock';
      stock.textContent = product.product_type === 'digital'
        ? 'ดาวน์โหลดสินค้าได้หลังชำระเงินและตรวจสอบเรียบร้อย'
        : (Number(product.stock || 0) > 0 ? 'คงเหลือ ' + product.stock + ' ชิ้น' : 'สินค้าหมดชั่วคราว');
      info.append(stock);

      const addButton = document.createElement('button');
      addButton.type = 'button';
      addButton.className = 'shop-add-to-cart';
      const canBuy = product.product_type === 'digital' || Number(product.stock || 0) > 0;
      const alreadyInCart = readCart().some(item => item.id === product.id);
      const showCartButton = () => {
        addButton.textContent = '🛒 ไปดูตะกร้าของฉัน';
        addButton.disabled = false;
        addButton.onclick = () => { window.location.href = 'cart.html'; };
      };
      if (alreadyInCart && canBuy) showCartButton();
      else {
        addButton.textContent = canBuy ? '🛒 เพิ่มลงตะกร้า' : 'สินค้าหมด';
        addButton.disabled = !canBuy;
        addButton.addEventListener('click', () => {
          addToCart(product);
          showCartButton();
        });
      }
      info.append(addButton);

      card.append(info);
      root.append(card);
    });
  };

  const load = async () => {
    showMessage('กำลังโหลดสินค้า', 'กำลังรวบรวมสินค้าจากบ้านจิ๋วแจ๋วค่ะ');
    try {
      if (!window.supabase?.createClient) throw new Error('โหลดระบบเชื่อมต่อฐานข้อมูลไม่สำเร็จ');
      const client = window.supabase.createClient(PROJECT_URL, PUBLISHABLE_KEY);
      const request = client.from('products')
        .select('id,name,description,price,stock,category,image_url,image_urls,product_type,is_active')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      const timeout = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('เชื่อมต่อใช้เวลานานเกินไป กรุณาลองรีเฟรชหน้าเว็บค่ะ')), 15000)
      );
      const { data, error } = await Promise.race([request, timeout]);
      if (error) throw error;
      render(data || []);
    } catch (error) {
      console.error('Shop products:', error);
      showMessage('ยังโหลดสินค้าไม่สำเร็จ', error.message || 'กรุณาลองใหม่อีกครั้งค่ะ', true);
    }
  };

  load();
})();
