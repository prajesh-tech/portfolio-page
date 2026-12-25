(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const ready = fn => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn();

  /* 1. Stars + theme toggle state */
  ready(() => {
    const layer = document.createElement('div');
    layer.id = 'stars-layer'; layer.setAttribute('aria-hidden', 'true');
    [[14,65,3,.2],[24,78,4,.8],[28,58,2.5,1.4],[48,34,3.5,.5],[32,22,2.5,1.1],[62,72,3,1.7],[18,42,2,.9],[8,12,2,.3],[70,88,2.5,1.2],[84,30,3,.6],[40,90,2,1.5],[90,60,2.5,.1]]
      .forEach(([t,l,s,d]) => { const e = document.createElement('span'); e.className='star'; e.style.cssText=`top:${t}%;left:${l}%;width:${s}px;height:${s}px;animation-delay:${d}s`; layer.appendChild(e); });
    document.body.prepend(layer);
    const btn = document.getElementById('theme-toggle-btn');
    const sync = () => btn && btn.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'));
    sync(); new MutationObserver(sync).observe(document.documentElement, {attributes:true, attributeFilter:['class']});
  });

  /* 2. Smooth cursor: one rAF loop, runs only while moving, time-based easing (no lag build-up) */
  if (fine && !reduce) ready(() => {
    const el = document.createElement('div'); el.className = 'sc'; el.setAttribute('aria-hidden','true');
    el.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2.5 20 21l-8-4-8 4z"/></svg>';
    document.body.appendChild(el);
    let x=0,y=0,tx=0,ty=0,rot=0,trot=0,last=0,raf=0,shown=false;
    const tick = t => {
      const dt = Math.min(t - last, 50); last = t;
      const k = 1 - Math.exp(-dt / 35), kr = 1 - Math.exp(-dt / 90);
      x += (tx - x) * k; y += (ty - y) * k;
      let d = ((trot - rot + 540) % 360) - 180; rot += d * kr;
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${rot}deg)`;
      raf = (Math.abs(tx-x) > .1 || Math.abs(ty-y) > .1 || Math.abs(d) > .5) ? requestAnimationFrame(tick) : 0;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - tx, dy = e.clientY - ty;
      if (!shown) { x = tx = e.clientX; y = ty = e.clientY; shown = true; document.documentElement.classList.add('sc-active'); }
      if (Math.hypot(dx, dy) > 3) trot = Math.atan2(dy, dx) * 180 / Math.PI + 90;
      tx = e.clientX; ty = e.clientY;
      const t = e.target;
      el.classList.toggle('on', !(t.closest && t.closest('input,textarea,select')));
      el.classList.toggle('hot', !!(t.closest && t.closest('a,button,[role=tab]')));
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    }, {passive:true});
    document.documentElement.addEventListener('mouseleave', () => el.classList.remove('on'));
  });

  /* 3. Ripple on every button-like control (nav links excluded) */
  if (!reduce) {
    const SEL = 'button,a[class*="font-label-badge"],a[aria-label="Contact Prajesh"]';
    const wave = (host, cx, cy) => {
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.classList.add('rp-host');
      const r = host.getBoundingClientRect(), d = Math.hypot(Math.max(cx, r.width-cx), Math.max(cy, r.height-cy)) * 2;
      const w = document.createElement('span'); w.className = 'rp-wave';
      w.style.cssText = `width:${d}px;height:${d}px;left:${cx-d/2}px;top:${cy-d/2}px`;
      host.appendChild(w); w.addEventListener('animationend', () => w.remove());
    };
    document.addEventListener('pointerdown', e => {
      const h = e.target.closest && e.target.closest(SEL); if (!h || e.button) return;
      const r = h.getBoundingClientRect(); wave(h, e.clientX - r.left, e.clientY - r.top);
    });
    document.addEventListener('click', e => {
      if (e.detail !== 0) return; const h = e.target.closest && e.target.closest(SEL); if (!h) return;
      const r = h.getBoundingClientRect(); wave(h, r.width/2, r.height/2);
    });
  }

  /* 4. Border glow on card modules */
  ready(() => {
    const tone = c => /\bai\b/.test(c.dataset.category || '') ? 'violet' : 'sky';
    const groups = [
      ['.project-card', tone], ['#experience .spotlight-card', () => 'emerald'],
      ['#education .rounded-xl.shadow-sm', () => 'amber'], ['main section.rounded-2xl.shadow-sm', () => 'emerald']
    ];
    const cards = [];
    groups.forEach(([sel, f]) => document.querySelectorAll(sel).forEach(c => { c.dataset.glow = f(c); cards.push(c); }));
    const ease = x => 1 - Math.pow(1 - x, 3);
    const sweep = c => { if (reduce) return; const t0 = performance.now(), D = 2200;
      const s = now => { const p = Math.min((now - t0) / D, 1);
        c.style.setProperty('--ang', (110 + 355 * ease(p)) + 'deg');
        c.style.setProperty('--edge', Math.sin(Math.PI * p) * 80);
        if (p < 1) requestAnimationFrame(s); else { c.style.removeProperty('--edge'); c.style.removeProperty('--ang'); } };
      requestAnimationFrame(s); };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { sweep(en.target); io.unobserve(en.target); } }), {threshold:.4}) : null;
    cards.forEach(c => {
      c.insertAdjacentHTML('afterbegin', '<span class="bg-halo" aria-hidden="true"></span><span class="bg-ring" aria-hidden="true"></span>');
      let f = 0;
      c.addEventListener('pointermove', e => { if (f) return; f = requestAnimationFrame(() => { f = 0;
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, cx = r.width/2, cy = r.height/2, dx = x - cx, dy = y - cy;
        const k = Math.min(dx ? cx/Math.abs(dx) : Infinity, dy ? cy/Math.abs(dy) : Infinity);
        c.style.setProperty('--edge', (Math.min(Math.max(1/k, 0), 1) * 100).toFixed(2));
        c.style.setProperty('--ang', ((Math.atan2(dy, dx) * 180/Math.PI + 450) % 360).toFixed(1) + 'deg'); }); }, {passive:true});
      c.addEventListener('pointerleave', () => c.style.setProperty('--edge', 0));
      c.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { c.style.setProperty('--ang','45deg'); c.style.setProperty('--edge', 100); } });
      c.addEventListener('focusout', () => c.style.setProperty('--edge', 0));
      io && io.observe(c);
    });
  });
})();
