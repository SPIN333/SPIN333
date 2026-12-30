{
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Menu on small screens
  const menu = $('#menu'), menuBtn = $('#menuBtn');
  const showMenu = on => { menu.classList.toggle('show', on); menuBtn.setAttribute('aria-expanded', on); };
  menuBtn.addEventListener('click', () => showMenu(!menu.classList.contains('show')));
  menu.addEventListener('click', e => e.target.closest('a') && showMenu(false));

  // Draggable comparison: a and b are the two lines, in percent of the width
  const wipes = $$('.wipe').map(el => {
    const grips = $$('.grip', el), two = grips.length > 1;
    const at = two ? { a: 33, b: 57 } : { a: 50, b: 100 };
    const slant = () => { const w = el.clientWidth || 1; return two ? Math.min(64, Math.max(14, innerWidth * .044)) / w * 100 : Math.min(32, Math.max(12, innerWidth * .022)) / w * 100; };
    const draw = () => {
      const w = el.clientWidth, s = slant(), px = p => p / 100 * w;
      el.style.setProperty('--a', at.a + '%'); el.style.setProperty('--b', at.b + '%');
      for (const g of grips) g.setAttribute('aria-valuenow', Math.round(Math.min(100, Math.max(0, at[g.dataset.v]))));
      const last = two ? at.b : at.a;
      $('.t1', el).classList.toggle('off', px(at.a - s) < 76);
      $('.t2', el)?.classList.toggle('off', px(at.b - at.a) < 84 || px(at.a - s) < -8);
      $('.t3', el).classList.toggle('off', px(100 - last + s) < 76);
    };
    const move = (k, v) => {
      const s = slant(); v = Math.min(100 + s, Math.max(-s, v)); at[k] = v;
      if (two && k === 'a' && at.b < v) at.b = v;
      if (two && k === 'b' && at.a > v) at.a = v;
      draw();
    };
    let held = null;
    const where = e => { const r = el.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100 - slant() * (1 - 2 * (e.clientY - r.top) / r.height); };
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      api.touched = true;
      const v = where(e), grip = e.target.closest('.grip');
      held = grip ? grip.dataset.v : two && Math.abs(v - at.b) < Math.abs(v - at.a) ? 'b' : 'a';
      el.setPointerCapture(e.pointerId);
      if (!grip && e.pointerType === 'mouse') move(held, v);
    });
    el.addEventListener('pointermove', e => held && move(held, where(e)));
    for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { held = null; });
    for (const g of grips) g.addEventListener('keydown', e => {
      const k = g.dataset.v, step = { ArrowLeft: -3, ArrowDown: -3, ArrowRight: 3, ArrowUp: 3, Home: -200, End: 200 }[e.key];
      if (!step) return;
      e.preventDefault(); api.touched = true; move(k, at[k] + step);
    });
    addEventListener('resize', draw); draw();
    const api = { el, at, draw, touched: false };
    return api;
  });

  // Opening: the drawing fills the frame, then the model and the render are uncovered once
  const stage = wipes[0];
  if (!calm) {
    const end = { ...stage.at }, from = 106, long = 1900, ease = t => 1 - (1 - t) ** 3;
    stage.at.a = stage.at.b = from; stage.draw();
    const run = () => {
      let t0;
      const step = now => {
        if (stage.touched) return;
        t0 ??= now;
        const t = now - t0, part = d => ease(Math.min(1, Math.max(0, t - d) / long));
        stage.at.a = from + (end.a - from) * part(0); stage.at.b = Math.max(stage.at.a, from + (end.b - from) * part(500)); stage.draw();
        if (t < long + 500) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const ready = Promise.all($$('img', stage.el).map(i => i.decode ? i.decode().catch(() => {}) : 0));
    Promise.race([ready, new Promise(r => setTimeout(r, 3500))]).then(() => setTimeout(run, 350));
  }

  // One view, several versions
  for (const fig of $$('.swap')) {
    const frame = $('.frame', fig), buttons = $$('button', fig);
    let want = '';
    for (const b of buttons) b.addEventListener('click', () => {
      for (const o of buttons) o.setAttribute('aria-pressed', o === b);
      const n = want = b.dataset.img, first = $('img', frame), img = new Image();
      img.sizes = first.sizes; img.srcset = `img/${n}-960.webp 960w, img/${n}.webp 1920w`; img.src = `img/${n}.webp`;
      img.alt = `${fig.dataset.alt}, ${b.textContent}`; img.className = 'in';
      const put = () => { if (want !== n) return; frame.append(img); setTimeout(() => { for (const old of $$('img', frame)) if (old !== img && want === n) old.remove(); }, 500); };
      (img.decode ? img.decode() : Promise.resolve()).then(put, put);
    });
  }

  // Gallery filter: rows are rebuilt so that no gap is left
  const figures = $$('#gallery figure'), filters = $$('#filter button');
  const shown = () => figures.filter(f => !f.hidden);
  for (const b of filters) b.addEventListener('click', () => {
    for (const o of filters) o.setAttribute('aria-pressed', o === b);
    for (const f of figures) f.hidden = b.dataset.f !== 'all' && f.dataset.kind !== b.dataset.f;
    const list = shown();
    list.forEach((f, i) => { const alone = i === 0 || (i === list.length - 1 && i % 2 === 1), pair = (i - 1) >> 1, left = i % 2 === 1; f.className = alone ? 'w12' : left === (pair % 2 === 0) ? 'w7' : 'w5'; });
  });

  // Larger view
  const box = $('#box'), boxImg = $('#boxImg'); let now = 0;
  const show = i => { const l = shown(); now = (i + l.length) % l.length; const im = $('img', l[now]); boxImg.src = im.getAttribute('src'); boxImg.alt = im.alt; $('#boxText').textContent = $('figcaption', l[now]).textContent; };
  for (const f of figures) $('.open', f).addEventListener('click', () => { show(shown().indexOf(f)); box.showModal(); });
  $('#prev').addEventListener('click', () => show(now - 1));
  $('#next').addEventListener('click', () => show(now + 1));
  $('#shut').addEventListener('click', () => box.close());
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(now - 1); if (e.key === 'ArrowRight') show(now + 1); });

  // The form only writes the email. Nothing is sent from the page.
  const form = $('#brief'), letter = $('#letter'), mail = $('#mail'), said = $('#said');
  const list = n => $$(`input[name=${n}]:checked`, form).map(i => i.value);
  const val = id => $('#' + id).value.trim();
  const write = () => {
    const need = list('need'), have = list('have'), parts = ['Hello,'];
    parts.push(val('about') || 'I have a project I would like to see in 3D.');
    if (need.length) parts.push('What I need: ' + need.join(', ') + '.');
    if (have.length) parts.push('What I can send: ' + have.join(', ') + '.');
    if (val('when')) parts.push('When I need it: ' + val('when'));
    parts.push('Please send me a quote and timeline.', val('who') ? 'Thank you,\n' + val('who') : 'Thank you');
    letter.textContent = parts.join('\n\n');
    mail.href = 'mailto:info@nviz.space?subject=' + encodeURIComponent('Project enquiry') + '&body=' + encodeURIComponent(letter.textContent.replace(/\n/g, '\r\n'));
  };
  form.addEventListener('input', write); form.addEventListener('submit', e => e.preventDefault());
  $('#copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(letter.textContent); said.textContent = 'Copied. Paste it into an email to info@nviz.space.'; }
    catch { getSelection().selectAllChildren(letter); said.textContent = 'The message is selected. Copy it and paste it into an email to info@nviz.space.'; }
  });

  write();
}
