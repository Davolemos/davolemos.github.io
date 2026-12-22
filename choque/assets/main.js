// choque — interacciones compartidas
document.documentElement.classList.add('js');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Language (ES / EN). Texts carry their English version in data-en (innerHTML),
// data-en-alt (image alt) and data-en-aria (aria-label). Visitors whose browser
// isn't in Spanish get English by default; their choice is remembered.
const STRINGS = {
  es: {
    menu: 'Menú', close: 'Cerrar', pause: 'Pausar', play: 'Reproducir', viewProject: 'Ver proyecto', copied: 'Correo copiado',
    pauseAnim: 'Pausar animación', playAnim: 'Reproducir animación',
    needName: 'Escribe tu nombre.', needContact: 'Déjanos un email o un WhatsApp para responderte.', badEmail: 'Revisa el email, parece incompleto.',
    sending: 'Enviando…', sendError: 'No se pudo enviar. Intenta de nuevo o escríbenos por WhatsApp.',
  },
  en: {
    menu: 'Menu', close: 'Close', pause: 'Pause', play: 'Play', viewProject: 'View project', copied: 'Email copied',
    pauseAnim: 'Pause animation', playAnim: 'Play animation',
    needName: 'Write your name.', needContact: 'Leave an email or a WhatsApp number so we can reply.', badEmail: 'Check the email, it looks incomplete.',
    sending: 'Sending…', sendError: "Couldn't send it. Try again or message us on WhatsApp.",
  },
};
const LANG_KEY = 'choque-lang';
// Pages with a version in each language (home and services) link to each other with hreflang:
// they always show their own language and the ES · EN switch goes to the other address.
// The rest of the pages (projects) switch language in place.
const ALT = {};
document.querySelectorAll('link[rel="alternate"][hreflang="es"], link[rel="alternate"][hreflang="en"]').forEach((l) => {
  ALT[l.hreflang] = new URL(l.href).pathname;
});
const PAGE_LANG = ALT.es && ALT.en ? document.documentElement.lang : null;
const saveLang = (value) => { try { localStorage.setItem(LANG_KEY, value); } catch {} };
let lang = PAGE_LANG || (() => { try { return localStorage.getItem(LANG_KEY); } catch { return null; } })()
  || ((navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en');
if (PAGE_LANG) saveLang(PAGE_LANG);
const t = (key) => STRINGS[lang][key];
const applyLang = (next) => {
  lang = next;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-en]').forEach((el) => {
    if (el.dataset.es === undefined) el.dataset.es = el.innerHTML;
    el.innerHTML = lang === 'en' ? el.dataset.en : el.dataset.es;
  });
  for (const [attr, sel, en, es] of [['alt', 'en-alt', 'enAlt', 'esAlt'], ['aria-label', 'en-aria', 'enAria', 'esAria'], ['placeholder', 'en-ph', 'enPh', 'esPh']]) {
    document.querySelectorAll(`[data-${sel}]`).forEach((el) => {
      if (el.dataset[es] === undefined) el.dataset[es] = el.getAttribute(attr);
      el.setAttribute(attr, lang === 'en' ? el.dataset[en] : el.dataset[es]);
    });
  }
  document.querySelectorAll('.lang button[data-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  document.dispatchEvent(new CustomEvent('langchange'));
};
// Page id and visit source, shared by the visit counter, WhatsApp messages and the brief form
const PAGE = (() => {
  const EN_SERVICES = { 'branding-agency-panama': 'branding-panama', 'logo-design-panama': 'diseno-de-logos-panama',
    'packaging-design-panama': 'diseno-de-empaques-panama', 'graphic-design-panama': 'diseno-grafico-panama', 'web-design-panama': 'diseno-web-panama' };
  const m = location.pathname.match(/\/(proyectos|servicios|services)\/([a-z0-9-]+)/);
  if (!m) return /\/brief\/?/.test(location.pathname) ? 'brief' : 'inicio';
  return m[1] === 'services' ? `servicios~${EN_SERVICES[m[2]] || m[2]}` : `${m[1]}~${m[2]}`;
})();
const SOURCES = [['google', 'google'], ['bing', 'bing'], ['instagram', 'instagram'], ['facebook', 'facebook'], ['fb.', 'facebook'],
  ['behance', 'behance'], ['linkedin', 'linkedin'], ['lnkd.in', 'linkedin'], ['tiktok', 'tiktok'], ['whatsapp', 'whatsapp'], ['wa.me', 'whatsapp']];
let newVisit = false;
const SOURCE = (() => {
  try { const saved = sessionStorage.getItem('choque-fuente'); if (saved) return saved; } catch {}
  newVisit = true;
  let ref = new URLSearchParams(location.search).get('utm_source') || '';
  if (!ref && document.referrer) {
    try { const host = new URL(document.referrer).hostname; if (host !== location.hostname) ref = host; } catch {}
  }
  ref = ref.toLowerCase();
  const found = !ref ? 'directo' : (SOURCES.find(([needle]) => ref.includes(needle)) || [, 'otro'])[1];
  try { sessionStorage.setItem('choque-fuente', found); } catch {}
  return found;
})();

// Anonymous visit counter: no cookies and nothing personal, only page, visit source
// and type of contact. The studio's own devices are skipped (the admin panel marks them).
const count = (type) => {
  try { if (localStorage.getItem('choque-yo') === '1') return; } catch {}
  if (navigator.webdriver || !navigator.sendBeacon) return;
  try { navigator.sendBeacon('/api/evento', JSON.stringify({ t: type, f: SOURCE, p: PAGE })); } catch {}
};
count(newVisit ? 'entrada' : 'vista');
document.addEventListener('click', (e) => {
  const a = e.target instanceof Element && e.target.closest('a[href]');
  if (!a) return;
  if (a.href.includes('wa.me/')) count('whatsapp');
  else if (a.href.startsWith('mailto:') && a.classList.contains('btn')) count('email');
}, true);

// Brief form ("Cuéntanos tu proyecto"): a dialog opened by any [data-brief] button.
// It is sent to Netlify Forms (form "brief"; the static copy Netlify detects is in __forms.html).
const briefBtns = document.querySelectorAll('[data-brief]');
if (briefBtns.length) {
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" d="M6 6l12 12M18 6L6 18"/></svg>';
  const chip = (value, es, en) => `<label><input type="checkbox" name="servicio" value="${value}"><span${en ? ` data-en="${en}"` : ''}>${es}</span></label>`;
  const opt = (value, en) => `<option value="${value}" data-en="${en}">${value}</option>`;
  document.body.insertAdjacentHTML('beforeend', `
<dialog class="brief" id="brief" aria-labelledby="brief-title">
  <form name="brief" method="post" netlify-honeypot="bot-field" novalidate>
    <input type="hidden" name="form-name" value="brief">
    <p class="brief-hp" aria-hidden="true"><label>No llenar <input name="bot-field" tabindex="-1" autocomplete="off"></label></p>
    <div class="brief-head">
      <h2 id="brief-title" data-en="Tell us about your project">Cuéntanos tu proyecto</h2>
      <button class="brief-close" type="button" aria-label="Cerrar" data-en-aria="Close">${X}</button>
    </div>
    <p class="brief-sub" data-en="Two minutes. We reply within 24 hours.">Dos minutos. Te respondemos en menos de 24 horas.</p>
    <fieldset class="brief-chips">
      <legend data-en="What do you need?">¿Qué necesitas?</legend>
      <div>${chip('Branding', 'Branding')}${chip('Logo', 'Logo')}${chip('Empaque', 'Empaque', 'Packaging')}${chip('Diseño gráfico', 'Diseño gráfico', 'Graphic design')}${chip('Web', 'Web')}${chip('Otro', 'Otro', 'Other')}</div>
    </fieldset>
    <div class="brief-row">
      <label class="field"><span data-en="Your name">Tu nombre</span><input name="nombre" autocomplete="name" required></label>
      <label class="field"><span data-en="Brand or company">Marca o empresa</span><input name="marca" autocomplete="organization"></label>
    </div>
    <div class="brief-row">
      <label class="field"><span>Email</span><input type="email" name="email" autocomplete="email" spellcheck="false" aria-describedby="brief-hint"></label>
      <label class="field"><span>WhatsApp</span><input type="tel" name="whatsapp" autocomplete="tel" aria-describedby="brief-hint"></label>
    </div>
    <p class="brief-hint" id="brief-hint" data-en="Leave at least one so we can reply.">Deja al menos uno para poder responderte.</p>
    <div class="brief-row">
      <label class="field"><span data-en="Budget (USD)">Presupuesto (USD)</span><select name="presupuesto">
        ${opt('Aún no lo sé', 'Not sure yet')}${opt('Menos de $1,000', 'Under $1,000')}${opt('$1,000 – $3,000', '$1,000 – $3,000')}${opt('$3,000 – $6,000', '$3,000 – $6,000')}${opt('Más de $6,000', 'Over $6,000')}
      </select></label>
      <label class="field"><span data-en="When">Para cuándo</span><select name="tiempo">
        ${opt('Lo antes posible', 'As soon as possible')}${opt('En 1 a 3 meses', 'In 1 to 3 months')}${opt('Más adelante', 'Later on')}
      </select></label>
    </div>
    <label class="field"><span data-en="About your brand">Cuéntanos de tu marca</span><textarea name="mensaje" rows="4" placeholder="Qué hacen, qué necesitan, alguna referencia que te guste…" data-en-ph="What you do, what you need, a reference you like…"></textarea></label>
    <button class="btn btn-dark" type="submit" data-en="Send brief">Enviar brief</button>
    <p class="brief-msg" role="status" aria-live="polite"></p>
    <p class="brief-legal" data-en="We only use this information to reply to you about your project. No advertising, no mailing lists. Details in our privacy policy.">Solo usaremos estos datos para responderte sobre tu proyecto. Nada de publicidad ni listas de correo. Más detalles en nuestra política de privacidad.</p>
  </form>
  <div class="brief-done" hidden tabindex="-1">
    <svg class="brief-check" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg>
    <h2 data-en="Got it!">¡Recibido!</h2>
    <p data-en="Thanks. We'll write to you within 24 hours. If it's urgent, message us on WhatsApp.">Gracias. Te escribimos en menos de 24 horas. Si es urgente, escríbenos por WhatsApp.</p>
    <div class="actions">
      <a class="btn btn-dark" href="https://wa.me/50764228672" target="_blank" rel="noopener">WhatsApp</a>
      <button class="btn btn-ghost" type="button" data-close data-en="Close">Cerrar</button>
    </div>
  </div>
</dialog>`);

  const dialog = document.getElementById('brief');
  const form = dialog.querySelector('form');
  const done = dialog.querySelector('.brief-done');
  const msg = dialog.querySelector('.brief-msg');
  const send = form.querySelector('[type="submit"]');
  const PRESELECT = {
    'servicios~branding-panama': 'Branding', 'servicios~diseno-de-logos-panama': 'Logo', 'servicios~diseno-de-empaques-panama': 'Empaque',
    'servicios~diseno-grafico-panama': 'Diseño gráfico', 'servicios~diseno-web-panama': 'Web',
  };
  const reset = () => {
    form.reset(); form.hidden = false; done.hidden = true; msg.textContent = '';
    form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    const pre = form.querySelector(`[name="servicio"][value="${PRESELECT[PAGE]}"]`);
    if (pre) pre.checked = true;
  };
  briefBtns.forEach((b) => b.addEventListener('click', () => {
    if (!done.hidden) reset();
    dialog.showModal();
  }));
  reset();
  const close = () => dialog.close();
  dialog.querySelector('.brief-close').addEventListener('click', close);
  done.querySelector('[data-close]').addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); }); // click on the backdrop

  const fail = (field, key) => {
    field.setAttribute('aria-invalid', 'true');
    msg.textContent = t(key); msg.className = 'brief-msg err';
    field.focus();
  };
  form.addEventListener('input', (e) => e.target.removeAttribute?.('aria-invalid'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = form.elements;
    const name = f.nombre.value.trim(), email = f.email.value.trim(), phone = f.whatsapp.value.trim();
    if (!name) return fail(f.nombre, 'needName');
    if (!email && !phone) return fail(f.email, 'needContact');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(f.email, 'badEmail');

    const data = new FormData(form);
    data.set('servicio', data.getAll('servicio').join(', ') || '—');
    data.set('subject', `Nuevo brief: ${name}${f.marca.value.trim() ? ` (${f.marca.value.trim()})` : ''}`);
    data.set('pagina', PAGE); data.set('fuente', SOURCE); data.set('idioma', lang);
    send.disabled = true; msg.textContent = t('sending'); msg.className = 'brief-msg';
    try {
      const r = await fetch('/', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(data).toString(),
      });
      if (!r.ok) throw new Error(r.status);
      count('brief');
      form.hidden = true; done.hidden = false; done.focus();
    } catch {
      msg.textContent = t('sendError'); msg.className = 'brief-msg err';
    } finally { send.disabled = false; }
  });
}

document.querySelectorAll('.lang [data-lang]').forEach((b) => b.addEventListener('click', () => {
  const next = b.dataset.lang;
  saveLang(next);
  if (b.tagName === 'A') return; // a real link to the other language: the browser follows it
  if (PAGE_LANG && next !== PAGE_LANG) { location.href = ALT[next]; return; }
  applyLang(next);
}));

// On pages that switch in place, links to the home and services point to the version
// in the chosen language
const EN_PATHS = {
  '/': '/en/', '/index.html': '/en/',
  '/brief/': '/brief/en/', '/brief/index.html': '/brief/en/',
  '/servicios/branding-panama.html': '/en/services/branding-agency-panama.html',
  '/servicios/diseno-de-logos-panama.html': '/en/services/logo-design-panama.html',
  '/servicios/diseno-de-empaques-panama.html': '/en/services/packaging-design-panama.html',
  '/servicios/diseno-grafico-panama.html': '/en/services/graphic-design-panama.html',
  '/servicios/diseno-web-panama.html': '/en/services/web-design-panama.html',
};
if (!PAGE_LANG) {
  const links = [...document.querySelectorAll('a[href]')].filter((a) => {
    const u = new URL(a.href, location.href);
    return u.origin === location.origin && EN_PATHS[u.pathname];
  });
  const localize = () => links.forEach((a) => {
    if (!a.dataset.hrefEs) a.dataset.hrefEs = a.getAttribute('href');
    const u = new URL(a.dataset.hrefEs, location.href);
    a.href = lang === 'en' ? EN_PATHS[u.pathname] + u.hash : a.dataset.hrefEs;
  });
  localize();
  document.addEventListener('langchange', localize);
}
applyLang(lang);

document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

// Reveal on scroll
const io = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

// Rotating phrase: on the home page it advances with every reel photo
// (event "reel:change"); other pages rotate on their own timer
const words = [...document.querySelectorAll('.rotator > span')];
if (words.length > 1) {
  let w = 0;
  const nextWord = () => {
    const cur = words[w], nxt = words[(w = (w + 1) % words.length)];
    cur.classList.add('out'); cur.setAttribute('aria-hidden', 'true');
    nxt.classList.remove('out'); nxt.removeAttribute('aria-hidden');
    setTimeout(() => cur.classList.remove('out'), 160);
  };
  if (document.getElementById('reel')) document.addEventListener('reel:change', nextWord);
  else setInterval(() => { if (!document.hidden) nextWord(); }, 2800);
}

// Carousel: an endless row. Two copies of the projects follow the originals, and once the row has
// gone a full lap it jumps back by exactly one lap (the copies look identical), so after the last
// project the first one comes again.
const track = document.getElementById('track');
if (track) {
  const cards = [...track.children];
  const n = cards.length;
  // The copies are only made where the row is a sideways row (900px and up); on phones the
  // projects are stacked, and extra copies of the animated covers would only cost data and
  // can stop iOS from playing the real one.
  let all = cards;
  const rowView = matchMedia('(min-width: 900px)');
  const makeCopies = () => {
    if (all.length > n || !rowView.matches) return;
    for (let k = 0; k < 2; k++) cards.forEach((c) => {
      const d = c.cloneNode(true);
      d.removeAttribute('id');
      d.setAttribute('aria-hidden', 'true');
      d.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
      d.querySelectorAll('a, button, video').forEach((x) => { x.tabIndex = -1; });
      d.querySelectorAll('.reveal').forEach((x) => x.classList.add('in'));
      d.querySelectorAll('video[autoplay]').forEach((v) => { v.muted = true; v.play().catch(() => {}); });
      track.appendChild(d);
    });
    all = [...track.children];
  };
  makeCopies();
  rowView.addEventListener('change', () => { makeCopies(); update(); });
  const rel = (i) => all[i].offsetLeft - all[0].offsetLeft;
  const lap = () => (all.length > n ? rel(n) : 0);

  const prev = document.getElementById('prev'), next = document.getElementById('next');
  const cur = document.getElementById('cur');
  const pad = (k) => String(k).padStart(2, '0');
  document.getElementById('tot').textContent = pad(n);
  const index = () => {
    let best = 0, d = Infinity;
    all.forEach((c, i) => { const k = Math.abs(rel(i) - track.scrollLeft); if (k < d) { d = k; best = i; } });
    return best;
  };
  // scroll position at which the last project sits fully in view, against the right edge
  const endLeft = () => {
    const cs = getComputedStyle(track);
    return parseFloat(cs.paddingLeft) + rel(n - 1) + all[n - 1].offsetWidth + parseFloat(cs.paddingRight) - track.clientWidth;
  };
  const update = () => {
    const W = lap(), m = W ? ((track.scrollLeft % W) + W) % W : track.scrollLeft, e = endLeft();
    const atEnd = e > 0 && Math.abs(m - e) < 2;
    cur.textContent = pad(atEnd ? n : (index() % n) + 1);
    prev.disabled = track.scrollLeft < 4;
  };

  // Desktop: scrolling down through the projects pins the row and walks it sideways past the last
  // project, then the page carries on. A sideways swipe, drag or the arrows move the row on its own.
  const section = track.closest('.work');
  const wide = matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
  let pin = null, spacer = null, start = 0, dist = 0, base = 0, prog = 0, own = null, drag = null, settle;
  const setLeft = (v) => { own = v; track.scrollLeft = v; };
  const wrap = () => {
    if (drag) return;
    const W = lap();
    if (W > 0 && track.scrollLeft >= W - 1) { base -= W; setLeft(track.scrollLeft - W); }
  };
  const navH = () => (document.querySelector('.nav')?.offsetHeight || 60);
  const onScroll = () => {
    if (!pin) return;
    prog = Math.max(0, Math.min(dist, scrollY - start));
    const W = lap();
    const v = W ? (((base + prog) % W) + W) % W : Math.max(0, base + prog);
    if (Math.abs(track.scrollLeft - v) > 0.5) setLeft(v);
  };
  const layout = () => {
    if (!pin) return;
    dist = Math.max(0, endLeft());
    const vh = innerHeight, ph = pin.offsetHeight;
    const top = Math.min(Math.max(navH() + 16, (vh - ph) / 2 + navH() / 2), vh - ph - 16);
    section.style.setProperty('--pin-top', top + 'px');
    spacer.style.height = dist + 'px';
    // measured from the section: the pin itself moves while it is stuck
    start = Math.max(0, section.getBoundingClientRect().top + scrollY + parseFloat(getComputedStyle(section).paddingTop) - top);
    onScroll();
  };
  const enable = () => {
    if (pin || reduce || !wide.matches || !section) return;
    pin = document.createElement('div');
    pin.className = 'pin';
    while (section.firstChild) pin.appendChild(section.firstChild);
    spacer = document.createElement('div');
    spacer.setAttribute('aria-hidden', 'true');
    section.append(pin, spacer);
    section.classList.add('pinned');
    base = track.scrollLeft; prog = 0;
  };
  const disable = () => {
    if (!pin) return;
    while (pin.firstChild) section.insertBefore(pin.firstChild, pin);
    pin.remove(); spacer.remove(); pin = spacer = null;
    section.classList.remove('pinned');
  };
  const sync = () => { wide.matches && !reduce ? enable() : disable(); layout(); update(); };

  track.addEventListener('scroll', () => {
    if (own !== null && Math.abs(track.scrollLeft - own) < 1) own = null;
    else { own = null; base = track.scrollLeft - prog; }   // the visitor moved the row
    requestAnimationFrame(update);
    clearTimeout(settle); settle = setTimeout(wrap, 160);
  }, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { layout(); update(); });
  addEventListener('load', layout);
  wide.addEventListener('change', sync);
  cards.forEach((c) => c.querySelectorAll('img').forEach((img) => img.complete || img.addEventListener('load', layout, { once: true })));

  const go = (dir) => {
    const i = Math.max(0, Math.min(all.length - 1, index() + dir));
    track.scrollTo({ left: rel(i), behavior: reduce ? 'auto' : 'smooth' });
  };
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));

  // Desktop: drag the row with the mouse; a drag never opens the card it started on
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag = { x: e.clientX, left: track.scrollLeft, moved: false };
  });
  addEventListener('pointermove', (e) => {
    if (!drag || drag.suppress) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    if (!drag.moved) { drag.moved = true; track.classList.add('dragging'); }
    track.scrollLeft = Math.max(0, drag.left - dx);
  });
  addEventListener('pointerup', () => {
    if (!drag || drag.suppress) return;
    const moved = drag.moved; drag = null;
    if (!moved) return;
    track.classList.remove('dragging');
    go(0);
    drag = { suppress: true }; setTimeout(() => { drag = null; }, 0);
  });
  track.addEventListener('click', (e) => { if (drag && drag.suppress) { e.preventDefault(); e.stopPropagation(); } }, true);
  track.addEventListener('dragstart', (e) => e.preventDefault());

  sync();

  // Deep link to a project card (#chavela, #mansa-galleta…)
  const target = location.hash && track.querySelector(location.hash);
  if (target) { const left = rel(cards.indexOf(target)); base = left - prog; setLeft(left); }
}

// Reel: flips through project photos; the link always points to the visible project
const reel = document.getElementById('reel');
if (reel) {
  const INTERVAL = 700; // ms por foto (la frase del titular cambia al mismo tiempo)
  const imgs = [...reel.querySelectorAll('img')];
  const name = document.getElementById('reel-name');
  const cur = document.getElementById('reel-cur');
  const toggle = document.getElementById('reel-toggle');
  const toggleLabel = document.getElementById('reel-toggle-label');
  const pad = (n) => String(n).padStart(2, '0');
  document.getElementById('reel-tot').textContent = pad(imgs.length);
  let i = 0, userPaused = reduce, hover = false, timer;

  const show = (n) => {
    imgs[i].classList.remove('on');
    i = (n + imgs.length) % imgs.length;
    const img = imgs[i];
    img.classList.add('on');
    reel.href = img.dataset.href;
    name.textContent = img.dataset.name;
    cur.textContent = pad(i + 1);
    reel.setAttribute('aria-label', `${t('viewProject')} ${img.dataset.name}`);
  };
  const tick = () => {
    if (userPaused || hover || document.hidden) return;
    show(i + 1);
    document.dispatchEvent(new CustomEvent('reel:change'));
  };
  const sync = () => {
    toggle.setAttribute('aria-pressed', String(userPaused));
    toggleLabel.textContent = userPaused ? t('play') : t('pause');
  };
  toggle.addEventListener('click', () => { userPaused = !userPaused; sync(); });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    reel.addEventListener('pointerenter', () => { hover = true; });
    reel.addEventListener('pointerleave', () => { hover = false; });
  }
  reel.addEventListener('focus', () => { hover = true; });
  reel.addEventListener('blur', () => { hover = false; });
  show(0); sync();
  document.addEventListener('langchange', () => { sync(); reel.setAttribute('aria-label', `${t('viewProject')} ${imgs[i].dataset.name}`); });
  timer = setInterval(tick, INTERVAL);
}

// Mobile menu
const menuBtn = document.getElementById('menu-btn');
const menu = document.getElementById('menu');
if (menuBtn && menu) {
  const setOpen = (open) => {
    menu.classList.toggle('open', open);
    menu.inert = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.firstChild.textContent = `${open ? t('close') : t('menu')} `;
    document.documentElement.style.overflow = open ? 'hidden' : '';
    if (open) menu.querySelector('a').focus({ preventScroll: true });
  };
  menuBtn.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  const label = () => { menuBtn.firstChild.textContent = `${menu.classList.contains('open') ? t('close') : t('menu')} `; };
  document.addEventListener('langchange', label); label();
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setOpen(false); menuBtn.focus(); }
  });
  matchMedia('(min-width: 1180px)').addEventListener('change', (e) => { if (e.matches) setOpen(false); });
}

// Email buttons open the mail app. If no app opens (the page keeps focus),
// the address is copied and the button says so, so the visitor can paste it.
// The copy itself happens on the tap, because browsers only allow it then.
document.querySelectorAll('a.btn[href^="mailto:"]').forEach((btn) => {
  const email = btn.getAttribute('href').slice(7).split('?')[0];
  btn.title = email;
  let timer;
  btn.addEventListener('click', () => {
    const copied = navigator.clipboard?.writeText(email);
    let left = false;
    const leave = () => { left = true; };
    addEventListener('blur', leave, { once: true });
    document.addEventListener('visibilitychange', leave, { once: true });
    setTimeout(() => {
      removeEventListener('blur', leave);
      document.removeEventListener('visibilitychange', leave);
      if (left || !copied) return;
      copied.then(() => {
        if (!timer) btn.dataset.label = btn.innerHTML;
        clearTimeout(timer);
        btn.innerHTML = `<svg class="mail" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" d="M5 12.5l4.5 4.5L19 7.5"/></svg> ${t('copied')}`;
        timer = setTimeout(() => { btn.innerHTML = btn.dataset.label; timer = null; }, 2500);
      }).catch(() => {});
    }, 1000);
  });
});

// WhatsApp opens with a message already written for the page the visitor is on,
// and the email gets a matching subject, so the studio knows what they saw
const PROJECTS = { chavela: 'Chavela', 'mansa-galleta': 'Mansa Galleta', sultavolo: 'Sultavolo', 'fondas-de-colon': 'Fondas de Colón', 'ricketts-lab': 'Ricketts Lab', 'smile-journey': 'Smile Journey' };
const SERVICES = { // [subject, phrase] in each language
  'branding-panama': { es: ['Branding', 'el branding para mi marca'], en: ['Branding', 'branding for my brand'] },
  'diseno-de-logos-panama': { es: ['Diseño de logo', 'el diseño de un logo'], en: ['Logo design', 'a logo design'] },
  'diseno-de-empaques-panama': { es: ['Diseño de empaque', 'el diseño de empaque para mi producto'], en: ['Packaging design', 'packaging design for my product'] },
  'diseno-grafico-panama': { es: ['Diseño gráfico', 'diseño gráfico para mi marca'], en: ['Graphic design', 'graphic design for my brand'] },
  'diseno-web-panama': { es: ['Diseño web', 'el diseño de una web'], en: ['Web design', 'a website design'] },
};
const contactCopy = () => {
  const [kind, slug] = PAGE.split('~');
  const es = lang === 'es';
  if (kind === 'proyectos' && PROJECTS[slug]) {
    const p = PROJECTS[slug];
    return es
      ? { wa: `Hola choque, vi el proyecto ${p} en su web y quiero algo así para mi marca.`, subject: `Un proyecto como ${p}` }
      : { wa: `Hi choque, I saw the ${p} project on your website and I'd like something like it for my brand.`, subject: `A project like ${p}` };
  }
  if (kind === 'servicios' && SERVICES[slug]) {
    const [subject, phrase] = SERVICES[slug][lang];
    return es
      ? { wa: `Hola choque, me interesa ${phrase}. ¿Me pueden cotizar?`, subject: `Cotización: ${subject}` }
      : { wa: `Hi choque, I'm interested in ${phrase}. Could you send me a quote?`, subject: `Quote: ${subject}` };
  }
  return es
    ? { wa: 'Hola choque, vi su web y quiero contarles sobre un proyecto.', subject: 'Nuevo proyecto' }
    : { wa: "Hi choque, I saw your website and I'd like to tell you about a project.", subject: 'New project' };
};
const setContactLinks = () => {
  const { wa, subject } = contactCopy();
  document.querySelectorAll('a[href*="wa.me/"]').forEach((a) => {
    a.href = `${a.href.split('?')[0]}?text=${encodeURIComponent(wa)}`;
  });
  document.querySelectorAll('a.btn[href^="mailto:"]').forEach((a) => {
    a.href = `${a.getAttribute('href').split('?')[0]}?subject=${encodeURIComponent(subject)}`;
  });
};
setContactLinks();
document.addEventListener('langchange', setContactLinks);

// Google "Add as a preferred source" button in the footer. Google's script is only
// loaded when the visitor gets near the footer, so most visits never contact Google.
const prefSrc = document.querySelector('[google-add-preferred-source-btn]');
if (prefSrc) {
  const loadPrefSrc = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    loadPrefSrc.disconnect();
    prefSrc.dataset.lang = lang;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://news.google.com/swg/js/v1/publisher.js';
    document.head.append(s);
  }, { rootMargin: '600px 0px' });
  loadPrefSrc.observe(prefSrc);
}

// Privacy policy bubble in the footer
const privacyBtn = document.querySelector('.privacy-btn');
const privacy = document.getElementById('privacy');
if (privacyBtn && privacy) {
  const setPrivacy = (open) => {
    privacy.classList.toggle('open', open);
    privacy.inert = !open;
    privacyBtn.setAttribute('aria-expanded', String(open));
    if (open) privacy.querySelector('.privacy-close').focus({ preventScroll: true });
  };
  const isOpen = () => privacy.classList.contains('open');
  privacyBtn.addEventListener('click', () => setPrivacy(!isOpen()));
  privacy.querySelector('.privacy-close').addEventListener('click', () => { setPrivacy(false); privacyBtn.focus(); });
  document.addEventListener('click', (e) => {
    if (isOpen() && !privacy.contains(e.target) && !privacyBtn.contains(e.target)) setPrivacy(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) { setPrivacy(false); privacyBtn.focus(); }
  });
}

// Animated covers: stay still for visitors who prefer reduced motion, and every one
// gets a pause / play button (moving content must be stoppable, WCAG 2.2.2)
const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l10.5-6.5z"/></svg>';
document.querySelectorAll('video[autoplay]').forEach((v) => {
  if (reduce) { v.removeAttribute('autoplay'); v.pause(); }
  const link = v.closest('a');
  const host = link ? link.parentElement : v.parentElement;
  host.classList.add('has-vtoggle');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'vtoggle';
  const sync = () => {
    const paused = v.paused;
    btn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    btn.setAttribute('aria-label', paused ? t('playAnim') : t('pauseAnim'));
  };
  btn.addEventListener('click', () => { if (v.paused) { v.dataset.userPaused = ''; v.play().catch(() => {}); } else { v.dataset.userPaused = '1'; v.pause(); } });
  // iOS sometimes leaves an autoplay cover on its poster; start it once it is on screen
  if (!reduce && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting && v.paused && !v.dataset.userPaused) { v.muted = true; v.play().catch(() => {}); }
    }), { threshold: 0.2 }).observe(v);
  }
  v.addEventListener('play', sync);
  v.addEventListener('pause', sync);
  document.addEventListener('langchange', sync);
  if (host.closest('[aria-hidden="true"]')) btn.tabIndex = -1;   // copies of the endless row stay out of the tab order
  host.append(btn);
  sync();
});

// Basic image protection: no right-click "Save image" and no drag-to-desktop on photos and videos
const isMedia = (el) => el instanceof Element && el.closest('img, video, .media');
document.addEventListener('contextmenu', (e) => { if (isMedia(e.target)) e.preventDefault(); });
document.addEventListener('dragstart', (e) => { if (isMedia(e.target)) e.preventDefault(); });
document.querySelectorAll('img').forEach((img) => { img.draggable = false; });
document.querySelectorAll('video').forEach((v) => {
  v.setAttribute('controlslist', 'nodownload noplaybackrate noremoteplayback');
  v.disablePictureInPicture = true;
});

// Agenda status pill: the HTML holds a default; when the site runs on Netlify the
// current status set from the admin panel (/api/estado) replaces it.
const statusPills = document.querySelectorAll('.status[data-status]');
if (statusPills.length) {
  const MONTHS = {
    enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June',
    julio: 'July', agosto: 'August', septiembre: 'September', octubre: 'October', noviembre: 'November', diciembre: 'December',
  };
  fetch('/api/estado', { cache: 'no-store' })
    .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('json') ? r.json() : null))
    .then((s) => {
      if (!s || typeof s.abierta !== 'boolean' || !MONTHS[s.mes]) return;
      const mesEs = s.mes[0].toUpperCase() + s.mes.slice(1);
      const back = !s.abierta && MONTHS[s.regreso];
      statusPills.forEach((pill) => {
        const label = pill.querySelector('[data-en]');
        label.dataset.es = `${s.abierta ? 'Agenda abierta' : 'Agenda cerrada'} · ${mesEs}${back ? ` · Regresamos en ${s.regreso}` : ''}`;
        label.dataset.en = `${s.abierta ? 'Booking open' : 'Booking closed'} · ${MONTHS[s.mes]}${back ? ` · Back in ${MONTHS[s.regreso]}` : ''}`;
        label.innerHTML = lang === 'en' ? label.dataset.en : label.dataset.es;
        const short = pill.querySelector('.st-short');
        if (short) {
          short.dataset.es = `${s.abierta ? 'Abierta' : 'Cerrada'} · ${mesEs.slice(0, 3)}`;
          short.dataset.en = `${s.abierta ? 'Open' : 'Closed'} · ${MONTHS[s.mes].slice(0, 3)}`;
          short.innerHTML = lang === 'en' ? short.dataset.en : short.dataset.es;
        }
        pill.dataset.status = s.abierta ? 'abierta' : 'cerrada';
      });
    })
    .catch(() => {});
}
