/* ==========================================================================
   New Ganesh Bakers — site behaviour
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------
     EDIT HERE: the WhatsApp number every enquiry button opens.
     Country code + number, digits only (no "+", spaces or dashes).
     ------------------------------------------------------------------ */
  const CONFIG = {
    whatsapp: '919575159847',
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const waLink = (text) =>
    `https://wa.me/${CONFIG.whatsapp}${text ? '?text=' + encodeURIComponent(text) : ''}`;

  /* ---------- WhatsApp links ---------- */
  $$('[data-wa]').forEach((a) => { a.href = waLink(a.dataset.wa); });

  /* ---------- Page load-in ---------- */
  const markLoaded = () => document.body.classList.add('is-loaded');
  const fontsReady = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  Promise.race([fontsReady, new Promise((r) => setTimeout(r, 800))]).then(() => requestAnimationFrame(markLoaded));

  /* ---------- Header ---------- */
  const header = $('.site-header');
  const nav = $('#nav');
  const burger = $('#burger');

  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 961px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  // highlight the nav link for the section in view
  const navLinks = $$('#nav a[href^="#"]:not(.btn)');
  const linkFor = (id) => navLinks.find((a) => a.getAttribute('href') === '#' + id);
  const sectionSpy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.classList.remove('is-active'));
      const link = linkFor(en.target.id);
      if (link) link.classList.add('is-active');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach((s) => sectionSpy.observe(s));

  /* ---------- Scroll reveal ---------- */
  const revealEls = $$('[data-reveal]');
  const reveal = (el) => {
    el.classList.add('is-in');
    // once the entrance has played, hand the element back to its own hover transitions
    const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    setTimeout(() => el.removeAttribute('data-reveal'), delay + 2000);
  };
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => { el.classList.add('is-in'); el.removeAttribute('data-reveal'); });
  }

  /* ---------- Counters ---------- */
  const counters = $$('[data-count]');
  const runCounter = (el) => {
    const target = Number(el.dataset.count);
    if (reduceMotion) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 1700;
    const tick = (now) => {
      const p = clamp((now - t0) / dur, 0, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const counterIO = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) { runCounter(en.target); counterIO.unobserve(en.target); }
    });
  }, { threshold: 0.6 });
  counters.forEach((el) => counterIO.observe(el));

  /* ---------- Signature carousel ---------- */
  const track = $('#sigTrack');
  if (track) {
    const step = () => {
      const card = $('.sig-card', track);
      return card ? card.getBoundingClientRect().width + 20 : 300;
    };
    $('#sigPrev').addEventListener('click', () => track.scrollBy({ left: -step() * 2, behavior: 'smooth' }));
    $('#sigNext').addEventListener('click', () => track.scrollBy({ left: step() * 2, behavior: 'smooth' }));

    // click-and-drag with a mouse
    let down = false, startX = 0, startLeft = 0, moved = false;
    track.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
    });
    window.addEventListener('pointermove', (e) => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = startLeft - dx;
    });
    window.addEventListener('pointerup', () => {
      if (!down) return;
      down = false; track.classList.remove('is-dragging');
    });
  }

  /* ---------- Pointer glow on export feature cards ---------- */
  $$('.feat').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- Scroll-driven bits: header, process line, band parallax ---------- */
  const processEl = $('#process');
  const processItems = processEl ? $$('li', processEl) : [];
  const bandImg = $('.band__bg img');
  const band = $('.band');
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const vh = window.innerHeight;
    header.classList.toggle('is-scrolled', window.scrollY > 40);

    if (processEl) {
      const r = processEl.getBoundingClientRect();
      const line = vh * 0.62;
      processEl.style.setProperty('--p', clamp((line - r.top) / r.height, 0, 1).toFixed(3));
      processItems.forEach((li) => li.classList.toggle('is-on', li.getBoundingClientRect().top < line));
    }
    if (bandImg && !reduceMotion) {
      const r = band.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2); // -1..1
        bandImg.style.transform = `translate3d(0, ${(-p * 7).toFixed(2)}%, 0) scale(1.06)`;
      }
    }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Hero pointer parallax ---------- */
  const heroVisual = $('#heroVisual');
  if (heroVisual && !reduceMotion && window.matchMedia('(hover: hover)').matches) {
    const layers = $$('[data-depth]', heroVisual);
    const hero = $('.hero');
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      layers.forEach((el) => {
        const d = Number(el.dataset.depth);
        el.style.transform = `translate3d(${(x * d).toFixed(1)}px, ${(y * d).toFixed(1)}px, 0)`;
      });
    });
    hero.addEventListener('pointerleave', () => layers.forEach((el) => { el.style.transform = ''; }));
  }

  /* ---------- Enquiry form → WhatsApp ---------- */
  const form = $('#enquiryForm');
  if (form) {
    const error = $('#formError');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = new FormData(form);
      const val = (k) => String(data.get(k) || '').trim();
      const required = ['name', 'country'];
      let ok = true;
      required.forEach((k) => {
        const input = form.elements[k];
        const bad = !val(k);
        input.classList.toggle('is-invalid', bad);
        if (bad && ok) { input.focus(); ok = false; }
      });
      error.hidden = ok;
      if (!ok) return;

      const products = data.getAll('products');
      const lines = ['Hello New Ganesh Bakers, I would like to make an enquiry.', '', `Name: ${val('name')}`];
      if (val('company')) lines.push(`Company: ${val('company')}`);
      lines.push(`Country: ${val('country')}`, `I am a: ${val('role')}`);
      if (products.length) lines.push(`Interested in: ${products.join(', ')}`);
      if (val('message')) lines.push(`Message: ${val('message')}`);

      window.open(waLink(lines.join('\n')), '_blank', 'noopener');
    });
    form.addEventListener('input', (e) => {
      if (e.target.classList.contains('is-invalid') && e.target.value.trim()) e.target.classList.remove('is-invalid');
    });
  }

  /* ---------- Floating WhatsApp label ---------- */
  const waFloat = $('#waFloat');
  if (waFloat) {
    setTimeout(() => waFloat.classList.add('is-open'), 2600);
    setTimeout(() => waFloat.classList.remove('is-open'), 9500);
  }

  /* ---------- Footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  /* ==========================================================================
     Ambient dust — drifting flour & gold specks behind the whole page
     ========================================================================== */
  (function initDust() {
    const canvas = $('#dust');
    if (!canvas || reduceMotion) return;
    const ctx = canvas.getContext('2d');

    const sprite = (size, stops) => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([o, col]) => grad.addColorStop(o, col));
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    };
    const SPECK = sprite(32, [[0, 'rgba(246,212,143,1)'], [0.3, 'rgba(226,166,63,.85)'], [1, 'rgba(226,166,63,0)']]);
    const FLOUR = sprite(32, [[0, 'rgba(255,249,236,1)'], [0.35, 'rgba(255,244,220,.55)'], [1, 'rgba(255,244,220,0)']]);
    const BOKEH = sprite(128, [[0, 'rgba(246,212,143,.5)'], [0.55, 'rgba(226,166,63,.2)'], [1, 'rgba(226,166,63,0)']]);

    let w = 0, h = 0, parts = [];
    let mx = 0, my = 0, tmx = 0, tmy = 0;
    let lastScroll = window.scrollY, lastT = performance.now(), raf = 0;

    const spawn = (anywhere) => {
      const roll = Math.random();
      const z = Math.random();                      // depth 0 (far) → 1 (near)
      const p = {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : h + 40,
        z,
        vx: (Math.random() - 0.5) * 0.012,
        vy: -(0.008 + z * 0.03),
        ph: Math.random() * Math.PI * 2,
        tw: 0.5 + Math.random() * 1.6,
      };
      if (roll < 0.1) { p.s = BOKEH; p.size = 50 + Math.random() * 90; p.a = 0.1 + Math.random() * 0.12; p.vy *= 0.5; }
      else if (roll < 0.34) { p.s = FLOUR; p.size = 3 + z * 6; p.a = 0.25 + z * 0.45; }
      else { p.s = SPECK; p.size = 4 + z * 9; p.a = 0.3 + z * 0.5; }
      return p;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = clamp(Math.round((w * h) / 15000), 28, 110);
      parts = Array.from({ length: n }, () => spawn(true));
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(48, t - lastT); lastT = t;
      const sy = window.scrollY, ds = sy - lastScroll; lastScroll = sy;
      mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;

      ctx.clearRect(0, 0, w, h);
      const span = h + 80;
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += p.vx * dt + Math.sin(t * 0.0006 * p.tw + p.ph) * 0.18;
        p.y += p.vy * dt - ds * (0.06 + p.z * 0.22);   // nearer specks slide faster with scroll
        if (p.y < -40) p.y += span; else if (p.y > h + 40) p.y -= span;
        if (p.x < -40) p.x += w + 80; else if (p.x > w + 40) p.x -= w + 80;

        const x = p.x + mx * p.z * 26, y = p.y + my * p.z * 26;
        ctx.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(t * 0.0012 * p.tw + p.ph));
        ctx.drawImage(p.s, x - p.size / 2, y - p.size / 2, p.size, p.size);
      }
      ctx.globalAlpha = 1;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', (e) => {
      tmx = e.clientX / w - 0.5; tmy = e.clientY / h - 0.5;
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
    });

    resize();
    raf = requestAnimationFrame(frame);
  })();

  /* ==========================================================================
     Export globe — dotted earth with animated routes from Indore
     ========================================================================== */
  (function initGlobe() {
    const canvas = $('#globe');
    const mask = window.NGB_LAND;
    if (!canvas || !mask) return;
    const ctx = canvas.getContext('2d');
    const D2R = Math.PI / 180;

    // --- land mask ---
    const bin = atob(mask.d);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const isLand = (lat, lon) => {
      const x = Math.floor((((lon + 180) % 360 + 360) % 360) / 360 * mask.w) % mask.w;
      const y = clamp(Math.floor((90 - lat) / 180 * mask.h), 0, mask.h - 1);
      const idx = y * mask.w + x;
      return (bytes[idx >> 3] >> (7 - (idx & 7))) & 1;
    };
    const vec = (lat, lon) => {
      const p = lat * D2R, l = lon * D2R;
      return [Math.cos(p) * Math.sin(l), Math.sin(p), Math.cos(p) * Math.cos(l)];
    };

    // --- evenly spaced land dots ---
    const STEP = 2.05;
    const dotList = [];
    let row = 0;
    for (let lat = -56; lat <= 83; lat += STEP, row++) {
      const n = Math.max(1, Math.round(360 * Math.cos(lat * D2R) / STEP));
      for (let i = 0; i < n; i++) {
        const lon = -180 + (i + (row % 2 ? 0.5 : 0)) * 360 / n;
        if (isLand(lat, lon)) dotList.push(vec(lat, lon));
      }
    }
    const dots = new Float32Array(dotList.length * 3);
    dotList.forEach((v, i) => dots.set(v, i * 3));

    // --- routes ---
    const ORIGIN = { name: 'Indore, India', v: vec(22.72, 75.86) };
    const DEST = [
      { name: 'Dubai', lat: 25.2, lon: 55.27 },
      { name: 'London', lat: 51.51, lon: -0.13 },
      { name: 'New York', lat: 40.71, lon: -74.01 },
      { name: 'Los Angeles', lat: 34.05, lon: -118.24 },
      { name: 'Singapore', lat: 1.35, lon: 103.82 },
      { name: 'Sydney', lat: -33.87, lon: 151.21 },
      { name: 'Nairobi', lat: -1.29, lon: 36.82 },
      { name: 'Johannesburg', lat: -26.2, lon: 28.05 },
    ];
    const SEG = 60;
    DEST.forEach((d, i) => {
      d.v = vec(d.lat, d.lon);
      const a = ORIGIN.v, b = d.v;
      const omega = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1));
      const lift = 0.1 + 0.32 * (omega / Math.PI);
      d.path = new Float32Array((SEG + 1) * 3);
      for (let s = 0; s <= SEG; s++) {
        const t = s / SEG;
        const k1 = Math.sin((1 - t) * omega) / Math.sin(omega), k2 = Math.sin(t * omega) / Math.sin(omega);
        const r = 1 + lift * Math.sin(Math.PI * t);
        d.path[s * 3] = (a[0] * k1 + b[0] * k2) * r;
        d.path[s * 3 + 1] = (a[1] * k1 + b[1] * k2) * r;
        d.path[s * 3 + 2] = (a[2] * k1 + b[2] * k2) * r;
      }
      d.phase = i * 0.37;
      d.speed = 0.85 + (i % 3) * 0.12;
      d.pts = new Float32Array((SEG + 1) * 3);   // projected, reused each frame
    });

    // --- view state ---
    let size = 0, cx = 0, cy = 0, R = 0;
    let theta = -58 * D2R, tilt = 0.3;
    let vTheta = 0, dragging = false, lastX = 0, lastY = 0, resumeAt = 0;
    let visible = false, raf = 0, lastT = 0;
    let cT = 1, sT = 0, cTi = 1, sTi = 0;
    const out = [0, 0, 0];

    const project = (x, y, z) => {
      const x1 = x * cT + z * sT, z1 = z * cT - x * sT;
      const y2 = y * cTi - z1 * sTi, z2 = y * sTi + z1 * cTi;
      out[0] = cx + R * x1; out[1] = cy - R * y2; out[2] = z2;
      return out;
    };
    // a raised point is hidden only when it sits behind the sphere's disc
    const hidden = (px, py, z) => z < 0 && (px - cx) * (px - cx) + (py - cy) * (py - cy) < R * R * 0.985;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = canvas.clientWidth;
      canvas.width = canvas.height = Math.round(size * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cx = cy = size / 2;
      R = size * 0.345;
    };

    const BUCKETS = 4;
    const draw = (t) => {
      cT = Math.cos(theta); sT = Math.sin(theta); cTi = Math.cos(tilt); sTi = Math.sin(tilt);
      ctx.clearRect(0, 0, size, size);

      // atmosphere
      let g = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R * 1.42);
      g.addColorStop(0, 'rgba(226,166,63,.26)'); g.addColorStop(0.45, 'rgba(208,106,23,.08)'); g.addColorStop(1, 'rgba(208,106,23,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.42, 0, 6.2832); ctx.fill();

      // sphere
      g = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      g.addColorStop(0, '#4a2e1c'); g.addColorStop(0.55, '#26160d'); g.addColorStop(1, '#150b06');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = 'rgba(246,212,143,.32)'; ctx.lineWidth = 1; ctx.stroke();

      // land dots, grouped by depth so each group is one fill
      for (let b = 0; b < BUCKETS; b++) {
        const lo = b / BUCKETS, hi = (b + 1) / BUCKETS;
        const rad = size * (0.0019 + 0.0016 * (lo + 0.12));
        ctx.fillStyle = `rgba(240,196,112,${(0.22 + 0.74 * hi).toFixed(2)})`;
        ctx.beginPath();
        for (let i = 0; i < dots.length; i += 3) {
          const p = project(dots[i], dots[i + 1], dots[i + 2]);
          if (p[2] <= lo || p[2] > hi) continue;
          ctx.moveTo(p[0] + rad, p[1]); ctx.arc(p[0], p[1], rad, 0, 6.2832);
        }
        ctx.fill();
      }

      // routes
      ctx.lineCap = 'round';
      for (const d of DEST) {
        const pts = d.pts;
        for (let s = 0; s <= SEG; s++) {
          const p = project(d.path[s * 3], d.path[s * 3 + 1], d.path[s * 3 + 2]);
          pts[s * 3] = p[0]; pts[s * 3 + 1] = p[1]; pts[s * 3 + 2] = p[2];
        }
        // faint full route
        ctx.strokeStyle = 'rgba(246,212,143,.2)'; ctx.lineWidth = 1;
        ctx.beginPath();
        let pen = false;
        for (let s = 0; s <= SEG; s++) {
          if (hidden(pts[s * 3], pts[s * 3 + 1], pts[s * 3 + 2])) { pen = false; continue; }
          if (pen) ctx.lineTo(pts[s * 3], pts[s * 3 + 1]); else { ctx.moveTo(pts[s * 3], pts[s * 3 + 1]); pen = true; }
        }
        ctx.stroke();

        // travelling comet
        const cyc = ((t * 0.00021 * d.speed + d.phase) % 1.4 + 1.4) % 1.4;
        if (cyc <= 1) {
          const head = cyc * SEG, tail = Math.max(0, head - SEG * 0.26);
          for (let s = Math.floor(tail); s < head; s++) {
            const e = Math.min(s + 1, SEG);
            if (hidden(pts[s * 3], pts[s * 3 + 1], pts[s * 3 + 2]) || hidden(pts[e * 3], pts[e * 3 + 1], pts[e * 3 + 2])) continue;
            const a = (s - tail) / (head - tail);
            ctx.strokeStyle = `rgba(255,224,160,${(a * 0.95).toFixed(2)})`;
            ctx.lineWidth = 0.8 + a * 1.8;
            ctx.beginPath(); ctx.moveTo(pts[s * 3], pts[s * 3 + 1]); ctx.lineTo(pts[e * 3], pts[e * 3 + 1]); ctx.stroke();
          }
          const hi = Math.min(SEG, Math.round(head));
          if (!hidden(pts[hi * 3], pts[hi * 3 + 1], pts[hi * 3 + 2])) {
            ctx.fillStyle = 'rgba(255,238,200,.28)';
            ctx.beginPath(); ctx.arc(pts[hi * 3], pts[hi * 3 + 1], 6.5, 0, 6.2832); ctx.fill();
            ctx.fillStyle = '#fff3d6';
            ctx.beginPath(); ctx.arc(pts[hi * 3], pts[hi * 3 + 1], 2.4, 0, 6.2832); ctx.fill();
          }
        }

        // destination marker + arrival pulse + label
        const p = project(d.v[0], d.v[1], d.v[2]);
        if (p[2] > 0.02) {
          const vis = clamp(p[2] * 3, 0, 1);
          if (cyc > 1) {
            const k = (cyc - 1) / 0.4;
            ctx.strokeStyle = `rgba(246,212,143,${((1 - k) * 0.8 * vis).toFixed(2)})`; ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.arc(p[0], p[1], 3 + k * 15, 0, 6.2832); ctx.stroke();
          }
          ctx.fillStyle = `rgba(255,236,196,${vis.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(p[0], p[1], 2.8, 0, 6.2832); ctx.fill();
          if (size > 380) {
            ctx.font = '600 11px "DM Sans", system-ui, sans-serif';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(251,245,233,${(vis * 0.9).toFixed(2)})`;
            ctx.fillText(d.name, p[0] + 8, p[1]);
          }
        }
      }

      // origin — Indore
      const o = project(ORIGIN.v[0], ORIGIN.v[1], ORIGIN.v[2]);
      if (o[2] > 0.02) {
        const vis = clamp(o[2] * 3, 0, 1), ox = o[0], oy = o[1];
        for (let k = 0; k < 2; k++) {
          const q = ((t * 0.0005 + k * 0.5) % 1);
          ctx.strokeStyle = `rgba(226,120,40,${((1 - q) * 0.9 * vis).toFixed(2)})`; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(ox, oy, 4 + q * 20, 0, 6.2832); ctx.stroke();
        }
        ctx.fillStyle = `rgba(232,128,40,${vis.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(ox, oy, 5, 0, 6.2832); ctx.fill();
        ctx.fillStyle = `rgba(255,243,214,${vis.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(ox, oy, 2, 0, 6.2832); ctx.fill();

        // label pill
        ctx.font = '700 11.5px "DM Sans", system-ui, sans-serif';
        const label = ORIGIN.name, tw = ctx.measureText(label).width;
        const bw = tw + 18, bh = 24, bx = ox - bw / 2, by = oy - 38;
        ctx.globalAlpha = vis;
        ctx.fillStyle = 'rgba(28,17,11,.92)'; ctx.strokeStyle = 'rgba(226,166,63,.85)'; ctx.lineWidth = 1;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 12); else ctx.rect(bx, by, bw, bh);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f6d48f'; ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + 9, by + bh / 2 + 0.5);
        ctx.globalAlpha = 1;
      }
    };

    const frame = (t) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(48, t - (lastT || t)); lastT = t;
      if (!dragging) {
        if (t > resumeAt) vTheta += (0.00011 - vTheta) * 0.03;   // ease back to cruising speed
        else vTheta *= 0.94;                                      // coast after a flick
        theta += vTheta * dt;
      }
      draw(t);
    };
    const start = () => { if (!raf && !reduceMotion) { lastT = 0; raf = requestAnimationFrame(frame); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };

    // drag to rotate
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; lastX = e.clientX; lastY = e.clientY; vTheta = 0;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      theta += dx * 0.006;
      tilt = clamp(tilt + dy * 0.004, -0.5, 0.95);
      vTheta = dx * 0.0004;
      if (reduceMotion) draw(performance.now());
    });
    const endDrag = () => { if (dragging) { dragging = false; resumeAt = performance.now() + 1600; } };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    new ResizeObserver(() => { resize(); draw(performance.now()); }).observe(canvas);
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }, { rootMargin: '120px' }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else if (visible) start(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw(performance.now()));

    resize();
    draw(0);
  })();
})();
