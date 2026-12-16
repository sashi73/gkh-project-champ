// GET/POST /.netlify/functions/crm-optout?c=<contact>&t=<token>  (GKH Project Champ: the opt-out link in Muffy's outreach emails)
// GET shows a page with one button (so a mail scanner opening the link changes nothing); POST opts the person out, which is also
// what a mail app's one-click "Unsubscribe" sends (RFC 8058). Once opted out, Champ never emails that person again.
const page = (title, msg, form) => new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title + '</title>' +
  '<body style="font:16px/1.6 Arial,sans-serif;color:#1f2937;max-width:520px;margin:12vh auto;padding:0 20px"><h1 style="font-size:22px;color:#14532d">' + title + '</h1><p>' + msg + '</p>' + (form || '') +
  '<p style="color:#6b7280;font-size:13px;margin-top:40px">Global Knowledge House (GKH) · Sydney and Kuala Lumpur</p></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export default async (req) => {
  const u = new URL(req.url), c = String(u.searchParams.get('c') || '').slice(0, 30), t = String(u.searchParams.get('t') || '').slice(0, 40);
  if (!/^C[A-Z0-9]{6,20}$/.test(c) || !/^[a-f0-9]{24}$/.test(t)) return page('Link not valid', 'This opt-out link is not complete. You can also reply to the email with the word "unsubscribe".');
  if (req.method === 'POST') {
    try { const C = await import('../lib/crm.mjs'), r = await C.optOut(c, t);
      if (r.error) return page('Link not valid', r.error + ' You can also reply to the email with the word "unsubscribe".');
      return page('You are opted out', 'You will not receive further emails from Global Knowledge House about Project Champ. Thank you.');
    } catch (e) { console.log('crm opt-out: ' + e.message); return page('Please try again', 'Something went wrong. Please try again in a minute, or reply to the email with the word "unsubscribe".'); }
  }
  const q = 'c=' + encodeURIComponent(c) + '&amp;t=' + encodeURIComponent(t);
  return page('Stop these emails', 'Press the button and Global Knowledge House will not email you again about Project Champ.',
    '<form method="post" action="/.netlify/functions/crm-optout?' + q + '"><button style="font:600 16px Arial;background:#14532d;color:#fff;border:0;border-radius:8px;padding:12px 22px;cursor:pointer">Opt me out</button></form>');
};
