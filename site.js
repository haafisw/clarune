// Clarune site motion: smooth scroll, reveals, scroll-linked parallax and the "noise" story.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Phones: real app captures with a clean 9:41 status bar.
  const icons = (c) => `<span class="sb-ic"><svg viewBox="0 0 190 40" fill="${c}" aria-hidden="true"><rect x="0" y="24" width="9" height="13" rx="2.5"/><rect x="14" y="17" width="9" height="20" rx="2.5"/><rect x="28" y="10" width="9" height="27" rx="2.5"/><rect x="42" y="3" width="9" height="34" rx="2.5"/><path d="M86 13.5a21 21 0 0 1 28 0l-3.4 3.6a16 16 0 0 0-21.2 0z M91.2 19a13.5 13.5 0 0 1 17.6 0l-3.4 3.6a8.5 8.5 0 0 0-10.8 0z M96.6 24.6a6 6 0 0 1 6.8 0L100 28.3z"/><rect x="128" y="7" width="52" height="27" rx="8" fill="none" stroke="${c}" stroke-width="2.6" opacity=".45"/><rect x="132" y="11" width="44" height="19" rx="5"/><path d="M183.5 15.5v10a4 4 0 0 0 0-10z" opacity=".45"/></svg></span>`;
  $$('.phone[data-img]').forEach((p) => {
    const dark = p.classList.contains('dark');
    p.innerHTML = `<div class="scr"><img src="${p.dataset.img}" alt="" loading="lazy" decoding="async"><div class="sb"><span>9:41</span>${icons(dark ? '#fff' : '#15161a')}</div><div class="di"></div></div>`;
  });

  // Headline words rise one by one.
  $$('[data-words]').forEach((h) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part;
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span');
          n.replaceWith(w); s.append(n); w.append(s);
        }
      });
    };
    walk(h);
    $$('.w > span', h).forEach((s, i) => s.style.setProperty('--d', `${0.08 + i * 0.07}s`));
  });

  // Reveal on enter.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.rv, [data-words]').forEach((el) => io.observe(el));

  // The logo halves part as the page settles.
  requestAnimationFrame(() => setTimeout(() => $('#heroMark')?.classList.add('split'), 250));
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { e.target.classList.add('split'); o.disconnect(); } }, { threshold: .6 })
    .observe($('#finalMark'));

  // Count-ups. The HTML holds the final value; only numbers that start below the
  // fold count up from zero, and never with reduced motion.
  const fmt = (n) => n.toLocaleString('en-US');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, plus = el.hasAttribute('data-plus');
      const t0 = performance.now(), dur = reduce ? 1 : 1600;
      const tick = (t) => {
        const k = ease(clamp((t - t0) / dur));
        el.textContent = fmt(Math.round(to * k)) + (plus && k === 1 ? '+' : '');
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: .5 });
  if (!reduce) $$('[data-count]').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight) return;
    el.textContent = '0';
    countIO.observe(el);
  });

  // Demo toggle.
  const tg = $('#demoToggle');
  const flip = () => { tg.classList.toggle('on'); tg.setAttribute('aria-checked', tg.classList.contains('on')); };
  tg?.addEventListener('click', flip);
  tg?.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); } });

  // Smooth FAQ open/close.
  $$('.faq details').forEach((d) => {
    const s = $('summary', d), a = $('.ans', d);
    s.addEventListener('click', (e) => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        a.animate([{ height: a.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.7,0,.84,0)' })
          .onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  // Film: plays while on screen, sound on request.
  const film = $('#film-frame'), video = $('#filmVideo'), snd = $('#soundBtn');
  if (video) {
    let inView = false;
    const sync = () => { inView ? video.play().catch(() => {}) : video.pause(); };
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; sync(); }, { threshold: .35 }).observe(video);
    video.addEventListener('loadeddata', sync);
    snd.addEventListener('click', () => {
      video.muted = !video.muted;
      if (!video.muted) { video.currentTime = 0; video.play(); }
      $('#sndOff').hidden = !video.muted; $('#sndOn').hidden = video.muted;
      snd.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Turn sound off');
    });
  }

  // Nav glass after scrolling.
  const nav = $('#nav');

  // Story: ads leave one by one. The HTML ships the end state (ads gone, final
  // counts). On wide screens the scroll position drives it; on narrow screens it
  // plays once when it comes into view; with reduced motion it stays at the end.
  const story = $('#how'), ads = $$('#page .ad'), shield = $('#shield');
  const cAds = $('#cAds'), cTrk = $('#cTrk'), cKb = $('#cKb');
  const wide = () => innerWidth > 900;
  const setCounts = (removed, k) => {
    cAds.textContent = removed;
    cTrk.textContent = Math.round(ease(clamp(k)) * 17);
    cKb.textContent = fmt(Math.round(ease(clamp(k)) * 1840)) + ' KB';
  };
  if (story && !reduce) {
    ads.forEach((ad) => ad.classList.remove('gone'));
    setCounts(0, 0);
    if (!wide()) {
      new IntersectionObserver(([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        const t0 = performance.now(), dur = 2600;
        const play = (t) => {
          const k = clamp((t - t0) / dur);
          let removed = 0;
          ads.forEach((ad) => { const gone = k >= +ad.dataset.at; ad.classList.toggle('gone', gone); if (gone) removed++; });
          setCounts(removed, k / .85);
          if (k < 1) requestAnimationFrame(play);
        };
        requestAnimationFrame(play);
      }, { threshold: .4 }).observe($('#page'));
    }
  }

  // Scroll-linked frame.
  const stage = $('#stage'), par = $$('[data-par]'), mac = $('#macShot');
  let lastY = -1;
  const frame = () => {
    const y = scrollY, vh = innerHeight;
    if (y !== lastY) {
      lastY = y;
      nav.classList.toggle('scrolled', y > 10);

      if (!reduce && stage) {
        const r = stage.getBoundingClientRect();
        const k = clamp(1 - r.top / vh);
        par.forEach((el) => {
          const f = +el.dataset.par;
          const tilt = el.classList.contains('p-center') ? (1 - clamp(k * 1.6)) * 14 : 0;
          el.style.transform = `translateY(${(y * f).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`;
        });
      }

      if (story && !reduce && wide()) {
        const r = story.getBoundingClientRect();
        const p = clamp(-r.top / (r.height - vh));
        let removed = 0;
        ads.forEach((ad) => { const gone = p >= +ad.dataset.at; ad.classList.toggle('gone', gone); if (gone) removed++; });
        shield.style.opacity = p > .08 && p < .9 ? 1 : 0;
        shield.style.setProperty('--sy', `${20 + p * 70}%`);
        setCounts(removed, p / .85);
      }

      if (!reduce && film) {
        const r = film.getBoundingClientRect();
        const k = ease(clamp((vh - r.top) / (vh * .85)));
        film.style.transform = `scale(${(0.84 + k * 0.16).toFixed(4)})`;
        film.style.borderRadius = `${(56 - k * 20).toFixed(1)}px`;
      }

      if (!reduce && mac) {
        const r = mac.getBoundingClientRect();
        const k = clamp((vh - r.top) / (vh * .9));
        mac.style.transform = `perspective(1400px) rotateX(${((1 - ease(k)) * 18).toFixed(2)}deg) scale(${(0.9 + ease(k) * 0.1).toFixed(3)})`;
      }
    }
  };

  // Lenis smooth scrolling when available; plain scroll otherwise.
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return;
      e.preventDefault(); lenis.scrollTo(t, { offset: -40 });
    }));
  }
  const loop = (t) => { lenis?.raf(t); frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
