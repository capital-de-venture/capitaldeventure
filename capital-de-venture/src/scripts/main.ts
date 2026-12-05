import './premium';
// nav state, mobile menu, cursor glow, contact form, and the hero globe

const nav = document.getElementById('nav');
const onScroll = () => nav?.classList.toggle('bg-black/80', scrollY > 24);
nav?.classList.add('backdrop-blur-md', 'transition-colors', 'duration-500');
addEventListener('scroll', onScroll, { passive: true });
onScroll();

const menu = document.getElementById('menu');
const toggle = document.getElementById('menu-toggle');
toggle?.addEventListener('click', () => {
  const open = menu?.classList.toggle('hidden') === false;
  toggle.setAttribute('aria-expanded', String(open));
});
menu?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => menu.classList.add('hidden')));

const glow = document.getElementById('glow');
if (glow && matchMedia('(hover: hover)').matches) {
  addEventListener('pointermove', (e) => {
    glow.style.background = `radial-gradient(520px circle at ${e.clientX}px ${e.clientY}px, rgba(201,162,75,.10), transparent 60%)`;
    glow.style.opacity = '1';
  });
}

const form = document.getElementById('contact-form') as HTMLFormElement | null;
const status = document.getElementById('form-status');
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const d = Object.fromEntries(new FormData(form)) as Record<string, string>;
  btn.disabled = true; btn.style.opacity = '.5';
  if (status) status.textContent = 'sending your message…';
  try {
    const res = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    const out = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !out.ok) throw new Error(out.error);
    form.reset();
    if (status) status.textContent = 'thank you. your message has reached us and we will reply soon.';
  } catch (err) {
    if (status) status.textContent = (err as Error).message || 'something went wrong. please email us at capitaldeventure@gmail.com.';
  } finally {
    btn.disabled = false; btn.style.opacity = '';
  }
});

// globe
const canvas = document.getElementById('globe') as HTMLCanvasElement | null;
if (canvas) {
  const ctx = canvas.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const D = Math.PI / 180, TILT = 0.4;
  type V = [number, number, number];
  const vec = (lat: number, lon: number): V => [Math.cos(lat * D) * Math.cos(lon * D), Math.sin(lat * D), Math.cos(lat * D) * Math.sin(lon * D)];
  const cities: V[] = ([[40.7, -74], [51.5, -0.1], [25.2, 55.3], [1.35, 103.8], [37.8, -122.4], [-23.5, -46.6], [35.7, 139.7], [6.5, 3.4], [-33.9, 151.2]] as [number, number][]).map(([a, b]) => vec(a, b));
  const routes = [[0, 1], [1, 2], [2, 3], [3, 6], [4, 0], [0, 5], [1, 7], [3, 8], [6, 4]];
  let w = 0, h = 0, r = 0, rot = 0;

  const fit = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2), b = canvas.getBoundingClientRect();
    w = b.width; h = b.height;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    r = Math.min(w, h) * 0.4;
  };
  const xf = ([x, y, z]: V): V => {
    const x1 = x * Math.cos(rot) + z * Math.sin(rot), z1 = -x * Math.sin(rot) + z * Math.cos(rot);
    return [x1, y * Math.cos(TILT) - z1 * Math.sin(TILT), y * Math.sin(TILT) + z1 * Math.cos(TILT)];
  };
  const sx = (p: V) => w / 2 + p[0] * r, sy = (p: V) => h / 2 - p[1] * r;

  const line = (pts: V[], front: string, back: string) => {
    for (let i = 1; i < pts.length; i++) {
      ctx.strokeStyle = pts[i][2] > 0 ? front : back;
      ctx.beginPath(); ctx.moveTo(sx(pts[i - 1]), sy(pts[i - 1])); ctx.lineTo(sx(pts[i]), sy(pts[i])); ctx.stroke();
    }
  };

  const draw = (t: number) => {
    ctx.clearRect(0, 0, w, h);
    const halo = ctx.createRadialGradient(w / 2, h / 2, r * 0.6, w / 2, h / 2, r * 1.5);
    halo.addColorStop(0, 'rgba(201,162,75,.12)'); halo.addColorStop(1, 'rgba(201,162,75,0)');
    ctx.fillStyle = halo; ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 0.7;
    for (let lat = -80; lat <= 80; lat += 20) {
      const pts: V[] = []; for (let lon = 0; lon <= 360; lon += 6) pts.push(xf(vec(lat, lon)));
      line(pts, 'rgba(201,162,75,.45)', 'rgba(201,162,75,.07)');
    }
    for (let lon = 0; lon < 360; lon += 20) {
      const pts: V[] = []; for (let lat = -90; lat <= 90; lat += 6) pts.push(xf(vec(lat, lon)));
      line(pts, 'rgba(201,162,75,.45)', 'rgba(201,162,75,.07)');
    }
    ctx.lineWidth = 1.2;
    routes.forEach(([i, j], n) => {
      const a = cities[i], b = cities[j], om = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), s = Math.sin(om);
      const at = (u: number): V => {
        const k = (1 + 0.22 * Math.sin(Math.PI * u)) / s, p = Math.sin((1 - u) * om) * k, q = Math.sin(u * om) * k;
        return xf([a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q]);
      };
      const pts: V[] = []; for (let u = 0; u <= 1.001; u += 0.04) pts.push(at(u));
      line(pts, 'rgba(233,216,166,.55)', 'rgba(233,216,166,0)');
      const hp = at((t * 0.00022 + n * 0.17) % 1);
      if (hp[2] > 0) { ctx.fillStyle = '#f4e7bd'; ctx.beginPath(); ctx.arc(sx(hp), sy(hp), 2, 0, 7); ctx.fill(); }
    });
    cities.forEach((c, i) => {
      const p = xf(c); if (p[2] <= 0) return;
      const pulse = (Math.sin(t * 0.003 + i) + 1) / 2;
      ctx.fillStyle = `rgba(201,162,75,${0.15 + 0.2 * pulse})`; ctx.beginPath(); ctx.arc(sx(p), sy(p), 5 + pulse * 7, 0, 7); ctx.fill();
      ctx.fillStyle = '#e9d8a6'; ctx.beginPath(); ctx.arc(sx(p), sy(p), 2.4, 0, 7); ctx.fill();
    });
  };

  let last = 0, drag = false, px = 0;
  const loop = (t: number) => {
    if (!drag) rot += (t - last) * 0.00012;
    last = t; draw(t); requestAnimationFrame(loop);
  };
  canvas.addEventListener('pointerdown', (e) => { drag = true; px = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (drag) { rot += (e.clientX - px) * 0.006; px = e.clientX; if (still) draw(0); } });
  ['pointerup', 'pointercancel'].forEach((ev) => canvas.addEventListener(ev, () => (drag = false)));
  new ResizeObserver(() => { fit(); if (still) draw(0); }).observe(canvas);
  fit();
  if (still) draw(0); else requestAnimationFrame(loop);
}
