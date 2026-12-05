import Lenis from 'lenis';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

// intro: shown once per visit, then the hero sequence starts
const pre = document.getElementById('pre');
const ready = () => {
  document.body.classList.add('ready');
  if (pre) { pre.style.opacity = '0'; pre.style.pointerEvents = 'none'; setTimeout(() => pre.remove(), 1100); }
};
const seen = sessionStorage.getItem('cdv-intro') === '1';
if (still || seen) ready();
else { sessionStorage.setItem('cdv-intro', '1'); setTimeout(ready, 2100); }
setTimeout(ready, 4000);

// smooth inertial scroll
let lenis: Lenis | null = null;
if (!still) {
  lenis = new Lenis({ lerp: 0.085, anchors: true });
  const raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

// scroll progress, parallax logo, statement words
const bar = document.getElementById('bar');
const logo = document.querySelector<HTMLElement>('[data-parallax]');
const statement = document.getElementById('statement');
if (statement) {
  statement.innerHTML = (statement.textContent ?? '').trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
}
const words = statement ? [...statement.querySelectorAll<HTMLElement>('.w')] : [];
const tick = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  if (logo && !still) {
    const r = logo.getBoundingClientRect(), p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    logo.style.transform = `translateY(${p * -50}px) rotate(${p * -8}deg) scale(${1 - Math.abs(p) * 0.06})`;
  }
  if (statement) {
    const r = statement.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (innerHeight * 0.55 + r.height * 0.6)));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }
};
addEventListener('scroll', tick, { passive: true });
addEventListener('resize', tick);
tick();

// reveal headings
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.2 });
document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

// spotlight on hover
document.querySelectorAll<HTMLElement>('[data-spot]').forEach((el) => {
  el.addEventListener('pointermove', (e) => {
    const b = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - b.left}px`);
    el.style.setProperty('--my', `${e.clientY - b.top}px`);
  });
});

if (fine && !still) {
  // custom cursor
  const cur = document.getElementById('cur');
  if (cur) {
    cur.classList.remove('hidden');
    let x = 0, y = 0, cx = 0, cy = 0;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.style.opacity = '1'; });
    const loop = () => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cur.style.left = cx + 'px'; cur.style.top = cy + 'px'; requestAnimationFrame(loop); };
    loop();
    document.querySelectorAll('a, button, input, textarea, [data-spot]').forEach((el) => {
      el.addEventListener('pointerenter', () => { cur.style.width = cur.style.height = '64px'; cur.style.backgroundColor = 'rgba(201,162,75,.12)'; });
      el.addEventListener('pointerleave', () => { cur.style.width = cur.style.height = '36px'; cur.style.backgroundColor = 'transparent'; });
    });
  }
  // magnetic buttons
  document.querySelectorAll<HTMLElement>('[data-mag]').forEach((el) => {
    el.style.transition = 'transform .3s cubic-bezier(.2,.7,.2,1)';
    el.addEventListener('pointermove', (e) => {
      const b = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * 0.25}px, ${(e.clientY - b.top - b.height / 2) * 0.35}px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  });
}
