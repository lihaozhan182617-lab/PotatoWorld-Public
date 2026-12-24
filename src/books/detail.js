/**
 * detail.js —— 书籍详情页：每本书独立的背景（图片 / 视频）+ 书籍信息
 *
 * 背景规则：
 *   backgroundType   "image" | "video"
 *   backgroundUrl    资源地址
 *   backgroundPosition  CSS object-position，例如 "center" / "50% 30%"
 *   overlayOpacity   0~1，压在背景上的暗色遮罩，保证文字可读
 *   未指定时回退到 books.json 里的 defaults；再没有则使用内置纸色背景。
 *   图片与视频都用 object-fit: cover，不拉伸。
 */

const FALLBACK_BG = {
  backgroundType: 'image',
  backgroundUrl: '',
  backgroundPosition: 'center',
  overlayOpacity: 0.5,
};

export function createDetail({ defaults = {}, onClose, onPrev, onNext, signal }) {
  const root = document.getElementById('detail');
  const bgs = {
    a: document.getElementById('bgA'),
    b: document.getElementById('bgB'),
  };
  const overlay = document.getElementById('bgOverlay');
  const poster = document.getElementById('poster');
  const posterImg = document.getElementById('posterImg');
  const elLayer = document.getElementById('detailLayer');
  const elTitle = document.getElementById('detailTitle');
  const elAuthor = document.getElementById('detailAuthor');
  const elDesc = document.getElementById('detailDesc');
  const elSpecs = document.getElementById('detailSpecs');
  const closeBtn = document.getElementById('closeBtn');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  let active = 'a';
  let token = 0;
  let isOpen = false;

  const merged = { ...FALLBACK_BG, ...defaults };

  function resolveBackground(book) {
    const type = String(book.backgroundType || merged.backgroundType || 'image').toLowerCase();
    return {
      type: type === 'video' ? 'video' : 'image',
      url: book.backgroundUrl || merged.backgroundUrl || '',
      position: book.backgroundPosition || merged.backgroundPosition || 'center',
      overlay:
        typeof book.overlayOpacity === 'number'
          ? Math.min(1, Math.max(0, book.overlayOpacity))
          : merged.overlayOpacity,
    };
  }

  function clear(layer) {
    for (const v of layer.querySelectorAll('video')) {
      v.pause();
      v.removeAttribute('src');
      v.load();
    }
    layer.replaceChildren();
  }

  function buildMedia(bg) {
    let el;
    if (bg.type === 'video') {
      el = document.createElement('video');
      el.autoplay = true;
      el.loop = true;
      el.muted = true;
      el.playsInline = true;
      el.setAttribute('muted', '');
      el.setAttribute('playsinline', '');
      el.setAttribute('autoplay', '');
      el.setAttribute('loop', '');
    } else {
      el = document.createElement('img');
      el.alt = '';
    }
    el.style.objectPosition = bg.position;
    el.src = bg.url;
    return el;
  }

  function waitReady(el, type) {
    return new Promise((resolve, reject) => {
      if (type === 'video') {
        if (el.readyState >= 2) return resolve();
        el.addEventListener('loadeddata', () => resolve(), { once: true });
        el.addEventListener('error', () => reject(new Error('video error')), { once: true });
      } else {
        if (el.complete && el.naturalWidth > 0) return resolve();
        el.addEventListener('load', () => resolve(), { once: true });
        el.addEventListener('error', () => reject(new Error('image error')), { once: true });
      }
    });
  }

  async function setBackground(book) {
    const my = ++token;
    const bg = resolveBackground(book);
    const targetKey = active === 'a' ? 'b' : 'a';
    const target = bgs[targetKey];
    const other = bgs[active];

    const holder = document.createElement('div');
    holder.className = 'detail__media';
    const el = buildMedia(bg);
    holder.appendChild(el);
    clear(target); target.replaceChildren(holder);

    let failed = false;
    try {
      await waitReady(el, bg.type);
    } catch (err) {
      failed = true;
    }
    if (my !== token) return;

    if (failed && merged.backgroundUrl && merged.backgroundUrl !== bg.url) {
      // 资源加载失败 → 回退到默认背景
      const el2 = buildMedia({ ...bg, type: 'image', url: merged.backgroundUrl });
      holder.replaceChildren(el2);
      try {
        await waitReady(el2, 'image');
      } catch (err) {
        /* 保持纸色背景 */
      }
      if (my !== token) return;
    }

    if (bg.type === 'video') {
      const v = holder.querySelector('video');
      if (v) v.play().catch(() => {});
    }

    // 交叉淡入：新背景层淡入，旧背景层淡出
    target.classList.add('is-active');
    other.classList.remove('is-active');
    active = targetKey;
    setTimeout(() => { if (my === token && !other.classList.contains('is-active')) clear(other); }, 750);
    overlay.style.opacity = String(bg.overlay);
  }

  function fill(book, info) {
    elLayer.textContent = info.layerLabel || '';
    elTitle.textContent = book.title || '';
    elAuthor.textContent = book.author || '';
    elDesc.textContent = book.description || '';
    // Group characters by their actual wrapped line, including on narrow screens.
    const node = elDesc.firstChild;
    if (node) {
      const range = document.createRange();
      let offset = 0, top = -1;
      const lines = [];
      for (const ch of node.data) {
        range.setStart(node, offset);
        offset += ch.length;
        range.setEnd(node, offset);
        const y = Math.round(range.getBoundingClientRect().top);
        if (y !== top) { lines.push(''); top = y; }
        lines[lines.length - 1] += ch;
      }
      elDesc.replaceChildren(...lines.map((line,i) => {
        const span = document.createElement('span');
        span.textContent = line;
        span.style.animationDelay = (310 + i * 115) + 'ms';
        return span;
      }));
    }
    elSpecs.replaceChildren();
    const rows = [];
    if (info.dims) rows.push(['尺寸', info.dims]);
    if (info.position) rows.push(['位置', info.position]);
    if (book.year) rows.push(['年份', String(book.year)]);
    if (Array.isArray(book.tags) && book.tags.length) rows.push(['标签', book.tags.join(' / ')]);
    for (const [k, v] of rows) {
      const dt = document.createElement('dt');
      dt.textContent = k;
      const dd = document.createElement('dd');
      dd.textContent = v;
      elSpecs.append(dt, dd);
    }
    if (book.cover) {
      posterImg.src = book.cover;
      posterImg.alt = `${book.title} 封面`;
      poster.hidden = false;
    } else {
      poster.hidden = true;
    }
  }

  function open(book, info) {
    root.inert = false;
    fill(book, info);
    root.dataset.book = book.id;
    poster.classList.remove('is-revealing');
    void poster.offsetWidth;
    poster.classList.add('is-revealing');
    if (!isOpen) {
      isOpen = true;
      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-detail');

    }
    closeBtn.focus({ preventScroll: true }); setBackground(book);
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    ++token;
    root.inert = true;
    for (const bg of Object.values(bgs)) bg.querySelector('video')?.pause();
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-detail');
    // 过渡结束后停掉视频，释放资源
    window.setTimeout(() => {
      if (isOpen || signal.aborted) return;
      for (const key of ['a', 'b']) {

        clear(bgs[key]); bgs[key].classList.remove("is-active");
      }
    }, 700);
  }

  signal.addEventListener('abort', () => {
    ++token;
    for (const bg of Object.values(bgs)) clear(bg);
  }, {once:true});

  closeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onClose?.();
  }, {signal});
  prevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onPrev?.();
  }, {signal});
  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    onNext?.();
  }, {signal});
  root.addEventListener('click', (e) => {
    // 点击背景或空白处关闭；点击信息区不关闭
    if (e.target.closest('.detail__sheet') || e.target.closest('.detail__nav')) return;
    onClose?.();
  }, {signal});

  return {
    open,
    close,
    get isOpen() {
      return isOpen;
    },
  };
}



