(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const body = document.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ====== 店舗写真が読み込めないときは枠の表示に戻す ====== */
  $$('.ph img').forEach((im) => {
    const drop = () => im.remove();
    im.addEventListener('error', drop);
    if (im.complete && im.naturalWidth === 0 && im.getAttribute('loading') !== 'lazy') drop();
  });

  /* ====== 文末の数文字をひとまとめにして、最終行に1〜2文字だけ残るのを防ぐ ====== */
  $$('.lead p,.shop-body p,.shop-msg,.point-list span,.benefits li,.flow span,.entry-side>p,.form-note,.form-demo,.footer-info,.footer-legal,.agegate-note').forEach((el) => {
    [...el.childNodes].forEach((n) => {
      if (n.nodeType !== 3) return;
      const t = n.textContent.replace(/\s+$/, '');
      if (t.trim().length < 12) return;
      const keep = 6;
      const tail = document.createElement('span');
      tail.className = 'nb';
      tail.textContent = t.slice(-keep);
      n.textContent = t.slice(0, -keep);
      n.after(tail);
    });
  });

  /* ====== シルクのような光のゆらぎ（canvas） ====== */
  const TONES = {
    light: [[247, 247, 249], [198, 198, 204]],
    pearl: [[238, 238, 240], [170, 170, 176]],
    silver: [[228, 228, 231], [150, 150, 157]],
    dark: [[6, 6, 6], [74, 74, 78]],
  };
  const W = 72, H = 44;
  const silks = $$('canvas.silk').map((cv) => {
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d');
    return { cv, ctx, img: ctx.createImageData(W, H), tone: TONES[cv.dataset.tone] || TONES.light, seed: +(cv.dataset.seed || 0) * 1.7, on: false };
  });
  function drawSilk(s, t) {
    const [a, b] = s.tone, px = s.img.data, k = s.seed;
    let i = 0;
    for (let y = 0; y < H; y++) {
      const v = y / H;
      for (let x = 0; x < W; x++) {
        const u = x / W;
        const w = Math.sin(u * 5.2 + k + t * 0.35 + Math.sin(v * 3.1 + t * 0.22 + k) * 1.6)
                + 0.6 * Math.sin((u + v) * 4.3 - t * 0.27 + k * 2)
                + 0.4 * Math.sin(v * 7.0 + u * 2.0 + t * 0.18);
        let m = 0.5 + 0.25 * w; m = m < 0 ? 0 : m > 1 ? 1 : m; m = m * m * (3 - 2 * m);
        px[i++] = a[0] + (b[0] - a[0]) * m;
        px[i++] = a[1] + (b[1] - a[1]) * m;
        px[i++] = a[2] + (b[2] - a[2]) * m;
        px[i++] = 255;
      }
    }
    s.ctx.putImageData(s.img, 0, 0);
  }
  const silkIO = new IntersectionObserver((es) => es.forEach((e) => {
    const s = silks.find((x) => x.cv === e.target); if (s) s.on = e.isIntersecting;
  }));
  silks.forEach((s) => { silkIO.observe(s.cv); drawSilk(s, 0); });
  let last = 0;
  function loop(ms) {
    if (ms - last > 40) {
      last = ms;
      const t = ms / 1000;
      silks.forEach((s) => {
        const slide = s.cv.closest('.hero-slide');
        if (s.on && (!slide || slide.classList.contains('is-active'))) drawSilk(s, t);
      });
    }
    requestAnimationFrame(loop);
  }
  if (!reduce) requestAnimationFrame(loop);

  /* ====== メインビジュアル ====== */
  const slides = $$('.hero-slide');
  const heroText = $('.hero-text');
  const texts = JSON.parse(heroText.dataset.texts);
  const dots = $('.hero-dots');
  let cur = 0, timer = null;
  function typeText(str) {
    heroText.classList.remove('is-out');
    let i = 0;
    heroText.innerHTML = str.split(' ').map((word) => '<span class="w">' + [...word].map((ch) =>
      `<span style="animation-delay:${(0.25 + (i++) * 0.045).toFixed(3)}s">${ch}</span>`).join('') + '</span>').join(' ');
    heroText.setAttribute('aria-label', str);
  }
  function go(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('is-active', i === cur));
    $$('button', dots).forEach((b, i) => b.classList.toggle('is-active', i === cur));
    heroText.classList.add('is-out');
    setTimeout(() => typeText(texts[cur % texts.length]), 800);
  }
  const auto = () => { clearInterval(timer); timer = setInterval(() => go(cur + 1), 6500); };
  slides.forEach((_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', `スライド${i + 1}`);
    if (i === 0) b.classList.add('is-active');
    b.addEventListener('click', () => { go(i); auto(); });
    dots.appendChild(b);
  });

  /* ====== ローディング → 年齢確認 ====== */
  let ok = false;
  try { ok = sessionStorage.getItem('age-ok') === '1'; } catch (e) {}
  const gate = $('#agegate');
  if (!ok) body.classList.add('is-gated');
  const startHero = () => { typeText(texts[0]); auto(); };
  let opened = false;
  function open() {
    if (opened) return; opened = true;
    body.classList.remove('is-loading');
    if (ok) setTimeout(startHero, 500);
    else $('#age-enter').focus({ preventScroll: true });
  }
  if (document.readyState === 'complete') setTimeout(open, 1500);
  else window.addEventListener('load', () => setTimeout(open, 1700));
  setTimeout(open, 4000);
  $('#age-enter').addEventListener('click', () => {
    try { sessionStorage.setItem('age-ok', '1'); } catch (e) {}
    ok = true;
    gate.classList.add('is-leaving');
    setTimeout(() => { body.classList.remove('is-gated'); startHero(); }, 1100);
  });

  /* ====== スクロールで表示 ====== */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
  $$('.mask,.js-fade,.js-fade-up,.js-fade-down,.js-reveal').forEach((el) => io.observe(el));

  /* ====== 数字のカウントアップ ====== */
  const countIO = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    countIO.unobserve(e.target);
    const el = e.target, to = +el.dataset.count;
    if (reduce || !to) return;
    const t0 = performance.now(), dur = 1600;
    (function tick(now) {
      const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(to * k);
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ====== パララックス・ヘッダー ====== */
  const header = $('#header'), totop = $('#totop'), spbar = $('#spbar');
  const para = $$('.js-parallax'), paraIn = $$('.js-parallax-in');
  let ticking = false;
  function onScroll() {
    ticking = false;
    const y = window.scrollY, vh = window.innerHeight;
    header.classList.toggle('is-stuck', y > vh * 0.82);
    totop.classList.toggle('is-show', y > vh);
    spbar.classList.toggle('is-show', y > vh * 0.5);
    if (reduce) return;
    para.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0,${(p * -70).toFixed(1)}px,0)`;
    });
    paraIn.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.translate = `0 ${(p * -30).toFixed(1)}px`;
    });
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
  totop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ====== スマホメニュー ====== */
  const burger = $('.burger'), drawer = $('#drawer');
  $$('#drawer nav a').forEach((a, i) => a.style.setProperty('--i', i));
  function setDrawer(on) {
    body.classList.toggle('is-drawer', on);
    burger.setAttribute('aria-expanded', on);
    burger.setAttribute('aria-label', on ? 'メニューを閉じる' : 'メニューを開く');
    drawer.setAttribute('aria-hidden', !on);
  }
  burger.addEventListener('click', () => setDrawer(!body.classList.contains('is-drawer')));
  $$('a', drawer).forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setDrawer(false); });

  /* ====== 応募フォーム ======
     送信先はまだ未設定です。ENDPOINT に受け取り用のURLを入れると実際に送信されます。 */
  const ENDPOINT = '';
  const form = $('#entry-form'), err = $('#form-error'), done = $('#form-done');
  const msg = form.elements.message, cnt = $('#msg-count');
  msg.addEventListener('input', () => { cnt.textContent = msg.value.length; });
  $$('select', form).forEach((s) => {
    const f = () => s.classList.toggle('is-empty', !s.value);
    s.addEventListener('change', f); f();
  });
  form.addEventListener('input', (e) => { e.target.classList.remove('is-bad'); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bad = $$('input,select,textarea', form).filter((el) => !el.checkValidity());
    $$('.is-bad', form).forEach((el) => el.classList.remove('is-bad'));
    if (bad.length) {
      bad.forEach((el) => el.classList.add('is-bad'));
      const age = form.elements.age;
      err.textContent = bad.includes(age) && age.value && +age.value < 18
        ? '18歳未満の方はご応募いただけません。'
        : '未入力、または入力内容に誤りのある項目があります。ご確認ください。';
      err.hidden = false;
      bad[0].focus();
      return;
    }
    err.hidden = true;
    if (ENDPOINT) {
      const btn = $('button', form);
      btn.disabled = true;
      try {
        const res = await fetch(ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        if (!res.ok) throw new Error(res.status);
        $('.form-demo', done).hidden = true;
      } catch (ex) {
        btn.disabled = false;
        err.textContent = '送信できませんでした。お手数ですが、時間をおいて再度お試しいただくか、LINEからご連絡ください。';
        err.hidden = false;
        return;
      }
    }
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
    done.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  });
})();
