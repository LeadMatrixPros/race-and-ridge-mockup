/* Race & Ridge — landing v1 interactions. No dependencies. */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 900px)').matches;
  const phoneMq = matchMedia('(max-width: 700px)');   // phone layout; watched live where the DOM changes
  const glide = reduce ? 'auto' : 'smooth';
  const usd = n => '$' + n.toLocaleString('en-US');

  /* The collection, in rail order (yellow through to white, Glacier in the middle).
     Prices and one-line descriptions are placeholders until the line is priced. */
  const JACKETS = [
    { id: 'apex',     name: 'Apex',     way: 'Podium Yellow', a: '#EEC813', b: '#161A1D', price: 1850, desc: 'Racing yellow down with black zips.' },
    { id: 'blaze',    name: 'Blaze',    way: 'Solar Orange',  a: '#F57A12', b: '#161A1D', price: 1850, desc: 'Orange down under a black yoke.' },
    { id: 'inferno',  name: 'Inferno',  way: 'Pit Lane Red',  a: '#C6202B', b: '#F26B1D', price: 1850, desc: 'Race red down with flame trim.' },
    { id: 'summit',   name: 'Summit',   way: 'Cobalt Rosso',  a: '#1D5CE8', b: '#D3232B', price: 1950, desc: 'Royal blue down with race-red zips.' },
    { id: 'glacier',  name: 'Glacier',  way: 'Cobalt Flame',  a: '#1D5CE8', b: '#F26B1D', price: 1950, desc: 'Royal blue down, slate yoke, flame zips.' },
    { id: 'velocity', name: 'Velocity', way: 'Paddock Pink',  a: '#E3378D', b: '#F1E9DC', price: 2250, desc: 'Hot pink down with a cream fur-trim hood.' },
    { id: 'midnight', name: 'Midnight', way: 'Black Rosso',   a: '#1B1E21', b: '#D3232B', price: 2050, desc: 'Black down under a race-red yoke.' },
    { id: 'eclipse',  name: 'Eclipse',  way: 'Carbon Flame',  a: '#1B1E21', b: '#F26B1D', price: 2050, desc: 'Black down under a flame yoke.' },
    { id: 'blizzard', name: 'Blizzard', way: 'Powder White',  a: '#ECEAE4', b: '#F26B1D', price: 2150, desc: 'Off-white down with flame panels.' },
  ];
  const byId = id => JACKETS.find(j => j.id === id);
  const START = JACKETS.findIndex(j => j.id === 'glacier');

  /* ---------- toast ---------- */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3200);
  }

  /* ---------- bag ---------- */
  const bag = [];
  function addToBag(id, size) {
    const j = byId(id);
    bag.push({ j, size });
    const count = $('#bagCount');
    count.textContent = bag.length;
    count.hidden = false;
    $('#bagEmpty').hidden = true;
    $('#bagList').innerHTML = bag.map(it =>
      `<li><span>${it.j.name}<small>${it.j.way}, size ${it.size}</small></span><span>${usd(it.j.price)}</span></li>`).join('');
    const total = $('#bagTotal');
    total.hidden = false;
    total.innerHTML = `<span>Total</span><span>${usd(bag.reduce((s, it) => s + it.j.price, 0))}</span>`;
    toast(`Added to bag: ${j.name}, size ${size}`);
  }
  const sizeOf = form => (new FormData(form)).get('size') || 'M';

  /* ---------- opening + hero ---------- */
  const root = document.documentElement;
  const intro = $('#intro');
  const heroTitle = $('.hero h1');
  const ready = () => { document.body.classList.add('ready'); heroTitle.classList.add('in'); };
  if (root.classList.contains('intro-on')) {
    setTimeout(ready, 1750);
    setTimeout(() => { intro.remove(); root.classList.remove('intro-on'); }, 2900);
  } else {
    intro.remove();
    requestAnimationFrame(ready);
  }

  const heroVideo = $('#heroVideo');
  const heroToggle = $('#heroToggle');
  const syncHero = () => {
    const paused = heroVideo.paused;
    heroToggle.setAttribute('aria-pressed', String(paused));
    heroToggle.setAttribute('aria-label', paused ? 'Play the film' : 'Pause the film');
  };
  heroVideo.addEventListener('play', syncHero);
  heroVideo.addEventListener('pause', syncHero);
  heroToggle.addEventListener('click', () => { heroVideo.paused ? heroVideo.play().catch(() => {}) : heroVideo.pause(); });
  if (reduce) { heroVideo.removeAttribute('autoplay'); heroVideo.pause(); }
  syncHero();

  // Sound: the film autoplays muted (browsers require it); this button turns its sound on and off.
  const heroSound = $('#heroSound');
  const soundLabel = $('.sound-label', heroSound);
  const syncSound = () => {
    const on = !heroVideo.muted;
    heroSound.setAttribute('aria-pressed', String(on));
    soundLabel.textContent = on ? 'Click sound off' : 'Click sound on';
  };
  heroSound.addEventListener('click', () => {
    heroVideo.muted = !heroVideo.muted;
    if (!heroVideo.muted) { heroVideo.volume = 1; heroVideo.play().catch(() => {}); }
    syncSound();
  });
  heroVideo.addEventListener('volumechange', syncSound);
  syncSound();

  /* header turns solid once the film has scrolled away */
  const hdr = $('#hdr');
  new IntersectionObserver(([e]) => hdr.classList.toggle('solid', !e.isIntersecting),
    { rootMargin: '-80px 0px 0px 0px' }).observe($('#hero'));

  /* zip scroll progress */
  const zip = $('.zip');
  let zipQueued = false;
  const paintZip = () => {
    zipQueued = false;
    const max = root.scrollHeight - innerHeight;
    zip.style.setProperty('--scroll', max > 0 ? (scrollY / max).toFixed(4) : 0);
  };
  addEventListener('scroll', () => { if (!zipQueued) { zipQueued = true; requestAnimationFrame(paintZip); } }, { passive: true });
  paintZip();

  /* headlines open out once, when seen */
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); }
  }), { threshold: .35 });
  $$('.stretch').filter(el => el !== heroTitle).forEach(el => seen.observe(el));

  /* ---------- the rack ---------- */
  const rail = $('#rail');
  const track = $('#railTrack');
  const prevBtn = $('#railPrev');
  const nextBtn = $('#railNext');
  const n = JACKETS.length;

  const hangs = JACKETS.map((j, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hang';
    b.dataset.i = i;
    b.setAttribute('role', 'option');
    b.innerHTML = `<span class="hang-img"><img src="media/jacket-${j.id}.png" alt="${j.name} jacket in ${j.way}" draggable="false"></span><span class="hang-name">${j.name}</span>`;
    b.addEventListener('click', e => { if (e.detail === 0) select(i); });   // keyboard activation only; pointer is handled on the rail
    track.append(b);
    return b;
  });

  const swatchBox = $('#rdSwatches');
  const swatches = JACKETS.map((j, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sw';
    b.style.setProperty('--a', j.a);
    b.style.setProperty('--b', j.b);
    b.setAttribute('aria-label', `${j.name}, ${j.way}`);
    b.addEventListener('click', () => select(i));
    swatchBox.append(b);
    return b;
  });

  let x = 0, v = 0, target = null, dragging = false, moved = 0, lastX = 0, sel = START, raf = 0;
  const lean = new Array(n).fill(0), leanV = new Array(n).fill(0);
  const centerX = i => rail.clientWidth / 2 - (hangs[i].offsetLeft + hangs[i].offsetWidth / 2);

  const rdName = $('#rdName'), rdWay = $('#rdWay'), rdPrice = $('#rdPrice'), rdCta = $('#rdCta');
  function renderDetail() {
    const j = JACKETS[sel];
    if (rdName.textContent !== j.name) {
      rdName.textContent = j.name;
      rdName.classList.remove('pop');
      void rdName.offsetWidth;
      rdName.classList.add('pop');
    }
    rdWay.textContent = j.way;
    rdPrice.textContent = usd(j.price);
    rdCta.textContent = j.id === 'glacier' ? 'Discover Glacier' : 'Quick view';
  }

  function select(i, immediate) {
    sel = clamp(i, 0, n - 1);
    hangs.forEach((h, k) => { h.setAttribute('aria-selected', String(k === sel)); h.tabIndex = k === sel ? 0 : -1; });
    swatches.forEach((s, k) => s.setAttribute('aria-pressed', String(k === sel)));
    prevBtn.disabled = sel === 0;
    nextBtn.disabled = sel === n - 1;
    target = centerX(sel);
    if (immediate || reduce) { x = target; v = 0; }
    renderDetail();
    wake();
  }

  function wake() { if (!raf) raf = requestAnimationFrame(tick); }
  function tick() {
    raf = 0;
    if (!dragging && target !== null) {
      v = (v + (target - x) * .085) * .8;
      x += v;
      if (Math.abs(target - x) < .2 && Math.abs(v) < .05) { x = target; v = 0; }
    }
    track.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    let alive = dragging || v !== 0;
    const want = reduce ? 0 : clamp(v * .42, -11, 11);   // jackets swing behind the rail's movement
    for (let i = 0; i < n; i++) {
      leanV[i] = (leanV[i] + (want - lean[i]) * (.07 + (i % 4) * .012)) * .9;
      lean[i] += leanV[i];
      if (want === 0 && Math.abs(lean[i]) < .01 && Math.abs(leanV[i]) < .01) { lean[i] = 0; leanV[i] = 0; }
      else alive = true;
      hangs[i].style.rotate = lean[i].toFixed(2) + 'deg';
    }
    if (dragging || target === null) { v *= .8; if (Math.abs(v) < .01) v = 0; }
    if (alive) wake();
  }

  rail.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.rail-arrow')) return;
    dragging = true; moved = 0; lastX = e.clientX; target = null;
    rail.setPointerCapture(e.pointerId);
    rail.classList.add('dragging');
    wake();
  });
  rail.addEventListener('pointermove', e => {
    if (!dragging) return;
    let dx = e.clientX - lastX;
    lastX = e.clientX;
    moved += Math.abs(dx);
    if (x > centerX(0) || x < centerX(n - 1)) dx *= .35;   // rubber band past the ends
    x += dx; v = dx;
    wake();
  });
  const endDrag = e => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove('dragging');
    if (moved < 6) {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const h = hit && hit.closest('.hang');
      select(h ? +h.dataset.i : sel);
    } else {
      settle(x + v * 9);
    }
  };
  function settle(landing) {
    let best = 0, bestD = Infinity;
    for (let i = 0; i < n; i++) { const d = Math.abs(centerX(i) - landing); if (d < bestD) { bestD = d; best = i; } }
    select(best);
  }
  /* trackpad: a sideways two-finger swipe moves the rail, then it settles on the nearest jacket */
  let wheelTimer;
  rail.addEventListener('wheel', e => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    let dx = -e.deltaX;
    if (x > centerX(0) || x < centerX(n - 1)) dx *= .35;
    target = null; x += dx; v = dx * .5;
    wake();
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => settle(x), 140);
  }, { passive: false });
  rail.addEventListener('pointerup', endDrag);
  rail.addEventListener('pointercancel', endDrag);
  rail.addEventListener('keydown', e => {
    const to = { ArrowRight: sel + 1, ArrowLeft: sel - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    select(to);
    hangs[sel].focus({ preventScroll: true });
  });
  prevBtn.addEventListener('click', () => select(sel - 1));
  nextBtn.addEventListener('click', () => select(sel + 1));
  addEventListener('resize', () => select(sel, true));
  addEventListener('load', () => select(sel, true));
  select(START, true);

  /* ---------- quick view ---------- */
  const qv = $('#qv');
  let qvId = null;
  function openQuick(id) {
    const j = byId(id);
    qvId = id;
    $('#qvImg').src = `media/jacket-${id}.png`;
    $('#qvImg').alt = `${j.name} jacket in ${j.way}`;
    $('#qvName').textContent = j.name;
    $('#qvWay').textContent = j.way;
    $('#qvDesc').textContent = j.desc;
    $('#qvPrice').textContent = usd(j.price);
    qv.showModal();
  }
  rdCta.addEventListener('click', () => {
    const j = JACKETS[sel];
    if (j.id === 'glacier') $('#glacier').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    else openQuick(j.id);
  });
  $$('[data-quick]').forEach(b => b.addEventListener('click', () => openQuick(b.dataset.quick)));
  $('#qvBuy').addEventListener('submit', e => { e.preventDefault(); addToBag(qvId, sizeOf(e.target)); qv.close(); });
  $('#glacierBuy').addEventListener('submit', e => { e.preventDefault(); addToBag('glacier', sizeOf(e.target)); });

  /* ---------- glacier: features around the jacket, joined to it by leader lines ---------- */
  const an = $('#anatomy');
  const anSvg = $('#anLines');
  const anImg = $('#anImg');
  const anItems = $$('.an-item', an);
  const NS = 'http://www.w3.org/2000/svg';
  const anMarks = anItems.map(li => {
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('pathLength', '1');
    const dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', '5');
    anSvg.append(path, dot);
    const hot = on => { li.classList.toggle('hot', on); path.classList.toggle('hot', on); };
    li.addEventListener('pointerenter', () => hot(true));
    li.addEventListener('pointerleave', () => hot(false));
    return { li, path, dot, left: !!li.closest('.an-left') };
  });
  function drawAnatomy() {
    const box = an.getBoundingClientRect();
    const img = anImg.getBoundingClientRect();
    if (!img.width || getComputedStyle(anSvg).display === 'none') return;
    anSvg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    anMarks.forEach(m => {
      const t = $('h3', m.li).getBoundingClientRect();
      const y0 = t.top + t.height / 2 - box.top;                       // level with the feature's title
      const x0 = (m.left ? t.right + 14 : t.left - 14) - box.left;     // just inside the label
      const x1 = (m.left ? img.left - 10 : img.right + 10) - box.left; // the jacket's edge
      const px = img.left - box.left + img.width * +m.li.dataset.px;
      const py = img.top - box.top + img.height * +m.li.dataset.py;
      m.path.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} L${x1.toFixed(1)} ${y0.toFixed(1)} L${px.toFixed(1)} ${py.toFixed(1)}`);
      m.dot.setAttribute('cx', px.toFixed(1));
      m.dot.setAttribute('cy', py.toFixed(1));
    });
  }
  addEventListener('resize', drawAnatomy);
  addEventListener('load', drawAnatomy);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAnatomy);
  anImg.addEventListener('load', drawAnatomy);
  new IntersectionObserver(([e], io) => {
    if (e.isIntersecting) { drawAnatomy(); an.classList.add('in'); io.disconnect(); }
  }, { threshold: .3 }).observe(an);
  drawAnatomy();

  /* phones: hotspots on the jacket + one swipe row of the seven features (JS off: the lists stack) */
  const anFig = $('.an-jacket', an);
  const anLeft = $('.an-left', an), anRight = $('.an-right', an);
  const anTrack = document.createElement('div');
  anTrack.className = 'ph-track';
  const anCount = document.createElement('div');
  anCount.className = 'ph-count';
  anCount.setAttribute('aria-hidden', 'true');
  anCount.innerHTML = `<span><b>1</b> / ${anItems.length}</span><span class="ph-line"><i></i></span>`;
  const anNum = $('b', anCount), anLine = $('.ph-line', anCount);
  const anDots = anItems.map((li, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ph-dot';
    b.style.left = (+li.dataset.px * 100) + '%';
    b.style.top = (+li.dataset.py * 100) + '%';
    b.setAttribute('aria-label', 'Show: ' + $('h3', li).textContent);
    b.addEventListener('click', () => centreIn(anTrack, li));
    anFig.append(b);
    return b;
  });
  function centreIn(box, el) {
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    box.scrollBy({ left: (r.left + r.width / 2) - (b.left + b.width / 2), behavior: glide });
  }
  const nearest = (box, els) => {
    const b = box.getBoundingClientRect(), mid = b.left + b.width / 2;
    let best = 0, bestD = Infinity;
    els.forEach((el, i) => { const r = el.getBoundingClientRect(); const d = Math.abs(r.left + r.width / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
    return best;
  };
  let anActive = -1;
  function syncAn() {
    const i = nearest(anTrack, anItems);
    const max = anTrack.scrollWidth - anTrack.clientWidth;
    const f = max > 0 ? clamp(anTrack.scrollLeft / max, 0, 1) : 0;
    anLine.style.setProperty('--p', ((f * (anItems.length - 1) + 1) / anItems.length).toFixed(3));
    if (i === anActive) return;
    anActive = i;
    anNum.textContent = i + 1;
    anItems.forEach((li, k) => li.classList.toggle('is-active', k === i));
    anDots.forEach((d, k) => { d.setAttribute('aria-current', String(k === i)); d.classList.toggle('is-active', k === i); });
  }
  let anQueued = false;
  anTrack.addEventListener('scroll', () => { if (!anQueued) { anQueued = true; requestAnimationFrame(() => { anQueued = false; syncAn(); }); } }, { passive: true });
  function layoutAn() {
    if (phoneMq.matches) {
      anTrack.append(anLeft, anRight);
      anFig.after(anTrack, anCount);
      anActive = -1;
      syncAn();
    } else if (anTrack.isConnected) {
      an.insertBefore(anLeft, anFig);
      anFig.after(anRight);
      anTrack.remove();
      anCount.remove();
      anItems.forEach(li => li.classList.remove('is-active'));
      drawAnatomy();
    }
  }
  phoneMq.addEventListener('change', layoutAn);
  layoutAn();

  /* phones: specifications fold behind a disclosure (always open on larger screens, by CSS) */
  const specs = $('.g-specs');
  const specsBtn = $('#specsBtn');
  const setSpecs = open => { specs.classList.toggle('is-shut', !open); specsBtn.setAttribute('aria-expanded', String(open)); };
  specsBtn.addEventListener('click', () => setSpecs(specsBtn.getAttribute('aria-expanded') !== 'true'));
  setSpecs(false);

  /* phones: slim buy bar while the Glacier is on screen and its Add to bag button is not (hidden by CSS elsewhere) */
  const buyBar = $('#buyBar');
  const buyForm = $('#glacierBuy');
  const buyBtn = $('.btn', buyForm);
  let gSeen = false, addSeen = false;
  const syncBar = () => {
    const on = gSeen && !addSeen && phoneMq.matches;
    buyBar.classList.toggle('show', on);
    buyBar.inert = !on;
    document.body.classList.toggle('bar-on', on);
  };
  new IntersectionObserver(([e]) => { gSeen = e.isIntersecting; syncBar(); }, { rootMargin: `-${hdr.offsetHeight + 1}px 0px 0px 0px` }).observe($('#glacier'));   // under the sticky header does not count
  new IntersectionObserver(([e]) => { addSeen = e.isIntersecting; syncBar(); }).observe(buyBtn);
  phoneMq.addEventListener('change', syncBar);
  $('#buyBarBtn').addEventListener('click', () => {
    buyForm.scrollIntoView({ behavior: glide, block: 'center' });
    $('input:checked', buyForm).focus({ preventScroll: true });
  });

  /* the detail loop only runs while it is on screen */
  const detail = $('#detailVideo');
  if (detail && !reduce) {
    new IntersectionObserver(([e]) => { e.isIntersecting ? detail.play().catch(() => {}) : detail.pause(); },
      { threshold: .25 }).observe(detail);
  }

  /* ---------- lookbook: one light across all three ---------- */
  const lookGrid = $('#lookGrid');
  const lookCards = $$('.look-card');
  lookGrid.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    lookCards.forEach(c => {
      const r = c.getBoundingClientRect();
      c.style.setProperty('--mx', (e.clientX - r.left).toFixed(0) + 'px');
      c.style.setProperty('--my', (e.clientY - r.top).toFixed(0) + 'px');
    });
  });
  lookGrid.addEventListener('pointerleave', () => lookCards.forEach(c => {
    c.style.removeProperty('--mx');
    c.style.removeProperty('--my');
  }));

  /* phones: the centred card is lit, the others dim; three dots under the row */
  const lookDots = document.createElement('div');
  lookDots.className = 'ph-dots';
  lookCards.forEach(c => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show ' + $('.look-name', c).textContent);
    b.addEventListener('click', () => centreIn(lookGrid, c));
    lookDots.append(b);
  });
  lookGrid.after(lookDots);
  const lookDotBtns = $$('button', lookDots);
  let lookActive = -1, lookQueued = false;
  function syncLook() {
    lookQueued = false;
    const i = nearest(lookGrid, lookCards);
    if (i === lookActive) return;
    lookActive = i;
    lookCards.forEach((c, k) => c.classList.toggle('is-active', k === i));
    lookDotBtns.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
  }
  lookGrid.addEventListener('scroll', () => { if (!lookQueued) { lookQueued = true; requestAnimationFrame(syncLook); } }, { passive: true });
  addEventListener('resize', () => { lookActive = -1; syncLook(); });
  syncLook();

  /* ---------- films ---------- */
  const lightbox = $('#lightbox');
  const lbVideo = $('#lightboxVideo');
  let heroWasPlaying = false;
  $$('[data-film]').forEach(b => b.addEventListener('click', () => {
    heroWasPlaying = !heroVideo.paused;
    heroVideo.pause();
    lbVideo.src = b.dataset.film;
    lightbox.setAttribute('aria-label', b.dataset.title || 'Film');
    lightbox.showModal();
    lbVideo.play().catch(() => {});
  }));
  lightbox.addEventListener('close', () => {
    lbVideo.pause();
    lbVideo.removeAttribute('src');
    lbVideo.load();
    if (heroWasPlaying) heroVideo.play().catch(() => {});
  });

  /* ---------- dialogs ---------- */
  $$('dialog').forEach(d => {
    d.addEventListener('click', e => {
      if (e.target === d || e.target.closest('[data-close]')) d.close();
    });
  });
  $('#menuOpen').addEventListener('click', () => $('#menu').showModal());
  $('#searchBtn').addEventListener('click', () => toast('Search opens with the full store.'));

  /* ---------- paddock list ---------- */
  const listForm = $('#listForm');
  const listMsg = $('#listMsg');
  listForm.addEventListener('submit', e => {
    e.preventDefault();
    const input = $('#listEmail');
    if (!input.value.trim() || !input.checkValidity()) {
      listMsg.textContent = 'Enter an email address, like name@example.com.';
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    input.value = '';
    listMsg.textContent = 'You are on the list. The first release note arrives before the snow does.';
  });
})();
