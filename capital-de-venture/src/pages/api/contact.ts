import type { APIRoute } from 'astro';
import { createClient } from '@libsql/client/web';

export const prerender = false;

const TO = 'capitaldeventure@gmail.com';
const json = (body: object, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const esc = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const POST: APIRoute = async ({ request }) => {
  let data: Record<string, unknown>;
  try { data = await request.json(); } catch { return json({ ok: false, error: 'invalid request.' }, 400); }

  if (data.website) return json({ ok: true }); // honeypot: bots fill this, humans never see it

  const name = String(data.name ?? '').trim().slice(0, 120);
  const email = String(data.email ?? '').trim().slice(0, 200);
  const message = String(data.message ?? '').trim().slice(0, 4000);
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: 'please fill in your name, a valid email and a message.' }, 400);
  }

  const env = import.meta.env;
  let saved = false, emailed = false;

  // 1. store the pitch in turso
  if (env.TURSO_DATABASE_URL && env.TURSO_AUTH_TOKEN) {
    try {
      const db = createClient({ url: env.TURSO_DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });
      await db.execute('CREATE TABLE IF NOT EXISTS pitches (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime(\'now\')))');
      await db.execute({ sql: 'INSERT INTO pitches (name, email, message) VALUES (?, ?, ?)', args: [name, email, message] });
      saved = true;
    } catch (err) { console.error('turso error', err); }
  }

  // 2. email the pitch straight to the firm inbox (reply goes to the sender)
  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: 'capital de venturé <onboarding@resend.dev>',
          to: [TO],
          reply_to: email,
          subject: `new pitch from ${name}`,
          html: `<p><b>name:</b> ${esc(name)}<br><b>email:</b> ${esc(email)}</p><p style="white-space:pre-wrap">${esc(message)}</p>`,
        }),
      });
      emailed = res.ok;
      if (!res.ok) console.error('resend error', await res.text());
    } catch (err) { console.error('resend error', err); }
  }

  if (!saved && !emailed) return json({ ok: false, error: 'we could not send your message. please email us at capitaldeventure@gmail.com.' }, 500);
  return json({ ok: true });
};
