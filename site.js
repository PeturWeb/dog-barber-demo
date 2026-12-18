// Dog Barber: open-now line, before-and-after slider, gallery lightbox, booking form, small motions
const PHONE = '+359897248499';
// hours from the brief (Google Maps and the sticker on the door): day 0 = Sunday
const HOURS = { 0: [10, 14], 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [10, 14] };
const DAY = ['неделя', 'понеделник', 'вторник', 'сряда', 'четвъртък', 'петък', 'събота'];

function sofia(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Sofia' })
    .formatToParts(now).map(x => [x.type, x.value]));
  return { day: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), min: (+p.hour % 24) * 60 + +p.minute, date: `${p.year}-${p.month}-${p.day}` };
}

export function openLine(now = new Date()) {
  const { day: d, min } = sofia(now);
  const [o, c] = HOURS[d];
  if (min >= o * 60 && min < c * 60) return `Отворено сега, до ${c}:00`;
  if (min < o * 60) return `Затворено, отваряме днес в ${o}:00`;
  const n = (d + 1) % 7;
  return `Затворено, отваряме утре (${DAY[n]}) в ${HOURS[n][0]}:00`;
}

/* hourly start times for a date ("2026-12-19"); the last one starts an hour before closing.
   On today's date only the hours still ahead are offered. */
export function slotsFor(date, now = new Date()) {
  const [o, c] = HOURS[new Date(date + 'T12:00:00Z').getUTCDay()];
  const t = sofia(now);
  const out = [];
  for (let h = o; h < c; h++) if (date !== t.date || h * 60 > t.min) out.push(`${h}:00`);
  return out;
}

export function smsHref(f) {
  const d = new Date(f.date + 'T12:00:00Z');
  const day = `${DAY[d.getUTCDay()]}, ${d.getUTCDate()}.${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const body = `Здравейте! Искам час за ${f.service.toLowerCase()} в ${day} от ${f.time}. Куче: ${f.breed ? f.breed + ', ' : ''}${f.size}. ${f.name}, ${f.phone}`;
  return `sms:${PHONE}?&body=${encodeURIComponent(body)}`;
}

export function validPhone(v) { return (v.match(/\d/g) || []).length >= 8 && /^[+\d\s()-]+$/.test(v.trim()); }

if (typeof document !== 'undefined') page();

function page() {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* open now, and today's row in the hours */
  const line = openLine();
  $$('[data-otvoreno]').forEach(el => { el.textContent = line; });
  if (line.startsWith('Затворено')) document.documentElement.classList.add('is-closed');
  const today = sofia(new Date()).day;
  $$('.hours div')[today === 0 || today === 6 ? 1 : 0]?.classList.add('is-today');
  requestAnimationFrame(() => document.documentElement.classList.add('is-ready'));

  /* nav: solid after the first scroll, phone menu */
  const nav = $('#nav'), menu = $('#menu'), toggle = $('.nav__toggle');
  const solid = () => nav.classList.toggle('is-solid', scrollY > 20 || !menu.hidden);
  addEventListener('scroll', solid, { passive: true }); solid();
  const setMenu = open => { menu.hidden = !open; toggle.setAttribute('aria-expanded', open); document.body.style.overflow = open ? 'hidden' : ''; solid(); };
  toggle.addEventListener('click', () => setMenu(menu.hidden));
  menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-reveal]').forEach(el => io.observe(el));

  /* before and after: drag anywhere on the photograph, or the handle with the arrow keys */
  const ba = $('#ba');
  if (ba) {
    const handle = $('.ba__handle', ba);
    let pos = 50, touched = false;
    const set = v => {
      pos = Math.max(0, Math.min(100, v));
      ba.style.setProperty('--pos', pos + '%');
      handle.setAttribute('aria-valuenow', Math.round(pos));
      handle.setAttribute('aria-valuetext', `${Math.round(pos)}% преди`);
    };
    const fromX = x => { const r = ba.getBoundingClientRect(); set((x - r.left) / r.width * 100); };
    ba.addEventListener('pointerdown', e => {
      touched = true; ba.classList.remove('is-sweep');
      ba.setPointerCapture(e.pointerId); ba.classList.add('is-drag'); fromX(e.clientX);
    });
    ba.addEventListener('pointermove', e => { if (ba.classList.contains('is-drag')) fromX(e.clientX); });
    const end = () => ba.classList.remove('is-drag');
    ba.addEventListener('pointerup', end); ba.addEventListener('pointercancel', end);
    handle.addEventListener('keydown', e => {
      const step = e.shiftKey ? 10 : 2;
      const k = { ArrowLeft: pos - step, ArrowDown: pos - step, ArrowRight: pos + step, ArrowUp: pos + step, Home: 0, End: 100 }[e.key];
      if (k === undefined) return;
      e.preventDefault(); touched = true; ba.classList.remove('is-sweep'); set(k);
    });
    // once, when it first comes into view: a short sweep shows that it moves
    if (!calm) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return; o.disconnect();
      const seq = [22, 78, 50];
      ba.classList.add('is-sweep');
      seq.forEach((v, i) => setTimeout(() => { if (!touched) set(v); if (i === seq.length - 1) setTimeout(() => ba.classList.remove('is-sweep'), 950); }, 700 + i * 950));
    }, { threshold: .6 }).observe(ba);
  }

  /* gallery: opens the photograph here, never another page */
  const lb = $('#lightbox'), lbImg = $('#lb-img'), shots = $$('.shot');
  let cur = 0;
  const show = i => {
    cur = (i + shots.length) % shots.length;
    const s = shots[cur], img = $('img', s);
    lbImg.src = s.dataset.full; lbImg.alt = img.alt;
    $('#lb-count').textContent = `${cur + 1} / ${shots.length}`;
  };
  shots.forEach((s, i) => s.addEventListener('click', () => { show(i); lb.showModal(); }));
  $('.lb-close').addEventListener('click', () => lb.close());
  $('.lb-prev').addEventListener('click', () => show(cur - 1));
  $('.lb-next').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
  let sx = null;
  lb.addEventListener('pointerdown', e => { sx = e.clientX; });
  lb.addEventListener('pointerup', e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) show(cur + (e.clientX < sx ? 1 : -1)); sx = null; });

  /* booking: checked on submit, then a filled SMS to the salon */
  const form = $('#book');
  if (form) {
    const date = $('#f-date'), slots = $('#slots');
    date.min = sofia(new Date()).date;
    const fillSlots = () => {
      if (!date.value) return;
      const list = slotsFor(date.value);
      slots.innerHTML = list.length
        ? list.map(t => `<label><input type="radio" name="time" value="${t}"><span>${t}</span></label>`).join('')
        : '<p class="muted">За този ден свободните часове свършиха. Изберете друг ден.</p>';
    };
    date.addEventListener('change', () => { fillSlots(); err('date', false); });
    const err = (name, on) => {
      const p = $(`[data-err="${name}"]`, form); if (p) p.hidden = !on;
      const inp = form.elements[name]; if (inp && inp.setAttribute) inp.setAttribute('aria-invalid', on ? 'true' : 'false');
    };
    form.addEventListener('change', e => { if (e.target.name) err(e.target.name, false); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      const bad = {
        service: !f.service, size: !f.size, date: !f.date || f.date < date.min, time: !f.time,
        name: !(f.name || '').trim(), phone: !validPhone(f.phone || ''),
      };
      Object.entries(bad).forEach(([k, v]) => err(k, v));
      const first = Object.keys(bad).find(k => bad[k]);
      if (first) { const el = form.elements[first]; (el?.focus ? el : el?.[0])?.focus?.(); return; }
      const step1 = $('[data-step="1"]', form), step2 = $('[data-step="2"]', form);
      $('#summary').innerHTML = [['Услуга', f.service], ['Куче', (f.breed ? f.breed + ', ' : '') + f.size], ['Ден и час', `${f.date.split('-').reverse().join('.')} от ${f.time}`], ['Име', f.name], ['Телефон', f.phone]]
        .map(([k, v]) => `<dt>${k}</dt><dd>${String(v).replace(/[<>&]/g, '')}</dd>`).join('');
      $('#sms').href = smsHref(f);
      step1.hidden = true; step2.hidden = false; step2.focus();
      form.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    });
    $('#edit').addEventListener('click', () => { $('[data-step="2"]', form).hidden = true; $('[data-step="1"]', form).hidden = false; });
  }

  /* the phone's booking bar hides while the form or the hero's button is on screen */
  const bar = $('.bar');
  const seen = new Set();
  const barIO = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)); bar.classList.toggle('is-hidden', seen.size > 0); });
  [$('.hero__actions'), $('#zapis')].forEach(el => el && barIO.observe(el));

  /* pointer prints and hearts from pressed buttons (the brief) */
  if (calm) return;
  const mk = (cls, id) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('class', cls); s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); u.setAttribute('href', '#' + id); s.append(u);
    s.addEventListener('animationend', () => s.remove());
    return s;
  };
  const at = (el, x, y) => { el.style.left = x + scrollX + 'px'; el.style.top = y + scrollY + 'px'; document.body.append(el); };
  if (fine) {
    let last = null, side = 1;
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || e.target.closest('a, button, input, label, .ba, iframe, form, dialog')) { last = null; return; }
      if (!last) { last = { x: e.clientX, y: e.clientY }; return; }
      const dx = e.clientX - last.x, dy = e.clientY - last.y, d = Math.hypot(dx, dy);
      if (d < 54) return;
      side = -side;
      const p = mk('print', 'paw');
      p.style.transform = `rotate(${Math.atan2(dy, dx) * 180 / Math.PI + 90}deg)`;
      at(p, e.clientX - dy / d * 7 * side, e.clientY + dx / d * 7 * side);
      last = { x: e.clientX, y: e.clientY };
    }, { passive: true });
  }
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn--rose, .bar'); if (!b) return;
    const r = b.getBoundingClientRect();
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2 + Math.random() * .4, d = 38 + Math.random() * 24;
      const h = mk('burst' + (i % 3 === 2 ? ' burst--b' : ''), i % 2 ? 'heart' : 'paw');
      h.style.setProperty('--dx', Math.cos(a) * d + 'px'); h.style.setProperty('--dy', Math.sin(a) * d - 10 + 'px');
      at(h, r.left + r.width / 2, r.top + r.height / 2);
    }
  });
}
