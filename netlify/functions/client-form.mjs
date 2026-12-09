// POST /.netlify/functions/client-form  (GKH Project Champ: the client's own ESG data form, reached through a private link)
// Body: { t: the link's token, action: 'get' | 'save' | 'upload', answers?, monthly?, achieve?, contact?, submit?, confirm?, file fields, website (hidden: bots fill it) }
// The token is the only key: no account, and the client sees only its own request. netlify/lib/esg-clientform.mjs does the work.
import { cors, json } from '../lib/shared.mjs';

const hits = new Map();
function limited(ip) {   // 300 calls an hour per address: a person saving as they type and uploading files, and no guessing
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 3600e3);
  list.push(now); if (list.length > 301) list.splice(0, list.length - 301); hits.set(ip, list); if (hits.size > 5000) hits.clear();
  return list.length > 300;
}

export default async (req, context) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors() });
  if (req.method !== 'POST') return json(405, { error: 'Method not allowed' });
  const ip = (context && context.ip) || req.headers.get('x-nf-client-connection-ip') || req.headers.get('x-forwarded-for') || 'local';
  if (limited(ip)) return json(429, { error: 'Too many tries from this connection. Please wait an hour and try again.' });
  let raw; try { raw = await req.text(); } catch { return json(400, { error: 'Invalid request' }); }
  if (raw.length > 5200000) return json(413, { error: 'That file is too big: files up to 3.5 MB can be uploaded here.' });
  let b; try { b = JSON.parse(raw); } catch { return json(400, { error: 'Invalid request' }); }
  if (!b || typeof b !== 'object') return json(400, { error: 'Invalid request' });
  if (b.website) return json(200, { ok: true });   // a bot: keep nothing
  if (b.action !== 'upload' && raw.length > 600000) return json(413, { error: 'That is more than the form holds.' });
  const CF = await import('../lib/esg-clientform.mjs');
  try {
    const r = b.action === 'save' ? await CF.formSave(b.t, b) : b.action === 'upload' ? await CF.formUpload(b.t, b) : await CF.formGet(b.t);
    return r.error ? json(r.code || 400, { error: r.error }) : json(200, r);
  } catch (e) {
    console.log('client form: ' + e.message);
    return json(500, { error: 'Sorry, that did not save. Please try again in a minute.' });
  }
};
