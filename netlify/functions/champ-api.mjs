// https://gkhpmo.com/api/v1/…  (GKH Project Champ: 🔌 the partner API: a partner's application reads one client's ESG data, evidence and reports)
// Every request is signed with the partner's private key (kept in their HSM) and checked against the certificate in the grant; see netlify/lib/partner-api.mjs.
const hits = new Map();
const limited = (ip) => { const now = Date.now(), L = (hits.get(ip) || []).filter((t) => now - t < 60e3); L.push(now); if (L.length > 241) L.splice(0, L.length - 241); hits.set(ip, L); if (hits.size > 5000) hits.clear(); return L.length > 240; };
const J = (status, body, extra) => new Response(JSON.stringify(body, null, 1), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...(extra || {}) } });

export default async (req, context) => {
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'local';
  if (limited(ip)) return J(429, { error: 'Too many calls from this address.' });
  const u = new URL(req.url), pathQ = u.pathname + u.search, path = u.pathname.replace(/^\/api/, '').replace(/^\/\.netlify\/functions\/champ-api/, '');
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: 'GET' } });
  let body = ''; if (req.method !== 'GET' && req.method !== 'HEAD') { const len = Number(req.headers.get('content-length') || 0); if (len > 64e3) return J(413, { error: 'Too large.' }); body = await req.text().catch(() => ''); }
  try {
    const P = await import('../lib/partner-api.mjs'), c = await P.check(req, pathQ, body, ip);
    if (c.error) return J(c.status, { error: c.error });
    const r = await P.handle(c.grant, req.method, path, ip, u.origin);
    await P.done(c.grant, { ip, path: pathQ, status: r.status, error: r.body && r.body.error });
    if (r.location) return new Response(null, { status: 302, headers: { Location: r.location, 'Cache-Control': 'no-store' } });
    if (r.file) return new Response(r.file, { status: 200, headers: { 'Content-Type': r.type || 'application/octet-stream', 'Content-Disposition': "attachment; filename*=UTF-8''" + encodeURIComponent(r.name || 'file'), 'Cache-Control': 'no-store' } });
    return J(r.status, r.body);
  } catch (e) { console.log('champ-api: ' + e.message); return J(503, { error: 'Champ could not answer just now. Try again in a minute.' }); }
};
export const config = { path: '/api/v1/*' };
