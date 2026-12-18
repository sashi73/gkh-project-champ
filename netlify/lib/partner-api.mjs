// GKH Project Champ: 🔌 the partner API. A named partner's application reads ONE client's ESG data, evidence and reports.
// Access is a grant the super user makes for one client organisation: the partner's certificate (public part only), what it may read
// (data, evidence, reports), an end date and, if wanted, the partner's IP addresses. Every request is signed with the partner's private key,
// which never leaves the partner's HSM: Champ checks the signature against the certificate. Grants can be revoked at once, and every call is logged.
//
// Signing (Champ-Signature v1). Headers on every request:
//   X-Champ-Key:       the key id Champ gave for the grant (gkh_…)
//   X-Champ-Date:      the time in UTC, ISO 8601 (2026-12-18T02:10:00Z); within 5 minutes of Champ's clock
//   X-Champ-Nonce:     a fresh random value for every request (16 to 64 of A-Z a-z 0-9 _ -); never reused
//   X-Champ-Signature: base64 of the signature over this text (lines joined by \n, UTF-8):
//       CHAMP-V1
//       <METHOD>                 e.g. GET
//       <path and query>         e.g. /api/v1/reports?x=1
//       <X-Champ-Date>
//       <X-Champ-Nonce>
//       <SHA-256 of the body, lowercase hex>   (of the empty string for GET)
//   EC P-256 keys sign with ECDSA SHA-256 (DER or raw r||s, as PKCS#11 HSMs give); RSA keys (2048+) with RSA-PSS or PKCS#1 v1.5, SHA-256.
import * as kv from './kv.mjs';
import crypto from 'node:crypto';

export const SCOPES = [['data', 'ESG data and calculated results'], ['evidence', 'Evidence files in the Sustainability Vault'], ['reports', 'Written statement and report, and the auditor\'s evidence packs']];
const SKEW = 5 * 60e3, RATE = 120;
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
export const orgKey = (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

// the partner's certificate (or bare public key): never a private key
export function readCert(pem) {
  pem = String(pem || '').trim();
  if (/PRIVATE KEY/.test(pem)) return { error: 'That is a PRIVATE key. Never send or paste it: ask the partner for the certificate (public part) only, and tell them to make a new key, as this one has been exposed.' };
  let key, cert = null;
  try { if (/BEGIN CERTIFICATE/.test(pem)) { cert = new crypto.X509Certificate(pem); key = cert.publicKey; } else key = crypto.createPublicKey(pem); }
  catch (e) { return { error: 'This is not a certificate or public key in PEM form (it should start with -----BEGIN CERTIFICATE-----).' }; }
  const t = key.asymmetricKeyType, d = key.asymmetricKeyDetails || {};
  if (t === 'ec' && d.namedCurve !== 'prime256v1') return { error: 'Use an EC P-256 key (prime256v1) or RSA 2048 or more.' };
  if (t === 'rsa' && (d.modulusLength || 0) < 2048) return { error: 'The RSA key is too short: use 2048 bits or more.' };
  if (t !== 'ec' && t !== 'rsa') return { error: 'Use an EC P-256 or RSA key.' };
  const now = Date.now();
  if (cert && (Date.parse(cert.validTo) < now)) return { error: 'This certificate expired on ' + cert.validTo + '.' };
  const der = key.export({ type: 'spki', format: 'der' });
  return { pub: key.export({ type: 'spki', format: 'pem' }), alg: t === 'ec' ? 'ECDSA P-256 SHA-256' : 'RSA ' + d.modulusLength + ' SHA-256', fp: sha256(der).replace(/(..)(?=.)/g, '$1:').toUpperCase(),
    subject: cert ? cert.subject.replace(/\n/g, ', ') : '', issuer: cert ? cert.issuer.replace(/\n/g, ', ') : '', validTo: cert ? new Date(Date.parse(cert.validTo)).toISOString() : '' };
}

const pub = (g) => ({ keyId: g.keyId, partner: g.partner, contact: g.contact, orgName: g.orgName, scopes: g.scopes, lockedOnly: !!g.lockedOnly, ips: g.ips, expires: g.expires, created: g.created, by: g.by,
  alg: g.alg, fp: g.fp, subject: g.subject, validTo: g.validTo, revoked: g.revoked || null, lastUsed: g.lastUsed || null, calls: g.calls || 0 });
export async function list(orgName) { const x = (await kv.get('apigrants')) || { list: [] }; const k = orgName ? orgKey(orgName) : ''; return x.list.filter((g) => !k || g.org === k).map(pub); }

export async function create(b, by) {
  const orgName = str(b.orgName, 160), partner = str(b.partner, 120); if (!orgName) return { error: 'Choose the client organisation.' }; if (!partner) return { error: 'Name the partner (for example, Peter Day, his company).' };
  const C = readCert(b.cert); if (C.error) return { error: C.error };
  const scopes = (Array.isArray(b.scopes) ? b.scopes : []).filter((s) => SCOPES.some((x) => x[0] === s)); if (!scopes.length) return { error: 'Tick at least one thing the partner may read.' };
  const exp = /^\d{4}-\d{2}-\d{2}$/.test(String(b.expires || '')) ? Date.parse(b.expires + 'T23:59:59+11:00') : Date.now() + 365 * 864e5;
  if (!(exp > Date.now())) return { error: 'The end date must be in the future.' };
  const ips = String(b.ips || '').split(/[\s,;]+/).map((x) => x.trim()).filter(Boolean).slice(0, 20); if (ips.some((x) => !/^[0-9a-f:.]+$/i.test(x))) return { error: 'IP addresses only, separated by commas (no ranges).' };
  const g = { keyId: 'gkh_' + crypto.randomBytes(10).toString('hex'), org: orgKey(orgName), orgName, partner, contact: str(b.contact, 160), scopes, lockedOnly: !!b.lockedOnly, ips, expires: exp, created: Date.now(), by: str(by, 60),
    pub: C.pub, alg: C.alg, fp: C.fp, subject: C.subject, issuer: C.issuer, validTo: C.validTo, calls: 0 };
  await kv.update('apigrants', (x) => { x.list = (x.list || []).concat([g]).slice(-200); return x; }, () => ({ list: [] }));
  return { grant: pub(g) };
}
export async function revoke(keyId, by, why) {
  let out = null; await kv.update('apigrants', (x) => { (x.list || []).forEach((g) => { if (g.keyId === keyId && !g.revoked) { g.revoked = { at: Date.now(), by: str(by, 60), why: str(why, 200) }; out = pub(g); } }); return x; }, () => ({ list: [] }));
  return out ? { grant: out } : { error: 'No such active key.', code: 404 };
}
export async function log(keyId) { return ((await kv.get('apilog:' + keyId)) || { list: [] }).list.slice().reverse(); }
async function note(g, entry) {
  await kv.update('apilog:' + g.keyId, (x) => { x.list = (x.list || []).concat([{ at: Date.now(), ...entry }]).slice(-300); return x; }, () => ({ list: [] })).catch(() => {});
  if (entry.status < 400) await kv.update('apigrants', (x) => { (x.list || []).forEach((y) => { if (y.keyId === g.keyId) { y.lastUsed = Date.now(); y.calls = (y.calls || 0) + 1; } }); return x; }, () => ({ list: [] })).catch(() => {});
}

export function toSign(method, pathQ, date, nonce, body) { return ['CHAMP-V1', String(method).toUpperCase(), pathQ, date, nonce, sha256(body || '')].join('\n'); }
function verifySig(pubPem, data, sigB64) {
  let sig; try { sig = Buffer.from(String(sigB64 || ''), 'base64'); } catch { return false; } if (!sig.length || sig.length > 1024) return false;
  const key = crypto.createPublicKey(pubPem), t = key.asymmetricKeyType, buf = Buffer.from(data, 'utf8');
  try {
    if (t === 'ec') return sig.length === 64 ? crypto.verify('sha256', buf, { key, dsaEncoding: 'ieee-p1363' }, sig) : crypto.verify('sha256', buf, { key, dsaEncoding: 'der' }, sig);
    return crypto.verify('sha256', buf, { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: crypto.constants.RSA_PSS_SALTLEN_AUTO }, sig) || crypto.verify('sha256', buf, { key, padding: crypto.constants.RSA_PKCS1_PADDING }, sig);
  } catch { return false; }
}

// ✍️ checks a request: the key, its end date and IPs, the clock, the nonce, the rate and the signature. → { grant } or { status, error }
export async function check(req, pathQ, body, ip) {
  const H = (n) => str(req.headers.get(n), 600), keyId = H('x-champ-key'), date = H('x-champ-date'), nonce = H('x-champ-nonce'), sig = H('x-champ-signature');
  if (!keyId || !date || !nonce || !sig) return { status: 401, error: 'Sign every request: X-Champ-Key, X-Champ-Date, X-Champ-Nonce and X-Champ-Signature (see the Champ-Signature v1 guide).' };
  const g = ((await kv.get('apigrants')) || { list: [] }).list.find((x) => x.keyId === keyId);
  if (!g || g.revoked) return { status: 401, error: 'This key is not known or has been revoked.' };
  const fail = async (status, error) => { await note(g, { ip, path: pathQ, status, error }); return { status, error }; };
  if (Date.now() > g.expires) return fail(401, 'This key ended on ' + new Date(g.expires).toISOString().slice(0, 10) + '. Ask GKH to renew it.');
  if (g.validTo && Date.parse(g.validTo) < Date.now()) return fail(401, 'The certificate for this key has expired. Send GKH the new certificate.');
  if (g.ips && g.ips.length && !g.ips.includes(ip)) return fail(403, 'Calls for this key are only accepted from the agreed IP addresses (this one is ' + ip + ').');
  const t = Date.parse(date); if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(date) || !(Math.abs(Date.now() - t) <= SKEW)) return fail(401, 'X-Champ-Date must be the current UTC time (ISO 8601, ending in Z), within 5 minutes of the server\'s clock (' + new Date().toISOString() + ').');
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(nonce)) return fail(401, 'X-Champ-Nonce must be 16 to 64 letters, digits, _ or -, new for every request.');
  if (!verifySig(g.pub, toSign(req.method, pathQ, date, nonce, body), sig)) return fail(401, 'The signature does not match. Sign exactly: CHAMP-V1, method, path and query, date, nonce and the body\'s SHA-256, one per line.');
  let replay = false, busy = false; const min = Math.floor(Date.now() / 60e3);
  await kv.update('apinonce:' + keyId, (x) => { const now = Date.now(); x.list = (x.list || []).filter((n) => now - n[1] < 2 * SKEW); if (x.list.some((n) => n[0] === nonce)) replay = true; else x.list.push([nonce, now]); x.list = x.list.slice(-2000);
    x.n = x.minAt === min ? (x.n || 0) + 1 : 1; x.minAt = min; if (x.n > RATE) busy = true; return x; }, () => ({ list: [] }));
  if (replay) return fail(401, 'This nonce was used already: send a new one with every request.');
  if (busy) return fail(429, 'Too many calls: at most ' + RATE + ' a minute.');
  return { grant: g };
}

// 📚 what the partner may read, all limited to the grant's client organisation
export async function handle(g, method, path, ip, origin) {
  const E = await import('./esg.mjs'), ok = (b) => ({ status: 200, body: b }), no = (status, error) => ({ status, body: { error } }), can = (s) => g.scopes.includes(s);
  if (method !== 'GET') return no(405, 'The partner API only reads: use GET.');
  const idx = ((await kv.get('esg-index')) || { ents: {} }).ents || {};
  const mine = Object.entries(idx).filter(([, x]) => orgKey(x.name) === g.org).map(([id]) => id);
  const ent = async (id) => { if (!mine.includes(id)) return null; const e = await E.get(id); return e && orgKey((e.org || {}).name) === g.org ? e : null; };
  const link = (p) => origin + '/api/v1' + p, seg = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);   // v1/…
  if (seg[0] !== 'v1') return no(404, 'Use /api/v1/…');
  const r = seg.slice(1);
  if (!r.length || r[0] === 'ping') return ok({ ok: true, partner: g.partner, client: g.orgName, may_read: g.scopes, signed_off_data_only: !!g.lockedOnly, key_ends: new Date(g.expires).toISOString(), server_time: new Date().toISOString() });
  if (r[0] !== 'reports') return no(404, 'Not found. Try /api/v1/ping or /api/v1/reports.');
  if (r.length === 1) { const out = []; for (const id of mine) { const e = await E.get(id); if (!e || orgKey((e.org || {}).name) !== g.org) continue; const o = e.org || {};
      out.push({ id: e.id, year: o.year || '', period: { from: o.from || '', to: o.to || '' }, updated: new Date(e.updated || e.created || 0).toISOString(), signed_off: !!e.lock, locked_at: e.lock ? new Date(e.lock.at).toISOString() : null, fingerprint: e.lock ? e.lock.hash : null,
        links: { data: can('data') ? link('/reports/' + e.id) : null, evidence: can('evidence') ? link('/reports/' + e.id + '/evidence') : null, documents: can('reports') ? link('/reports/' + e.id + '/documents') : null } }); }
    return ok({ client: g.orgName, reports: out.sort((a, b) => String(b.period.to || b.year).localeCompare(String(a.period.to || a.year))) }); }
  const e = await ent(r[1]); if (!e) return no(404, 'No such report for ' + g.orgName + '.');
  if (g.lockedOnly && !e.lock) return no(409, 'This report has not been signed off and locked yet: this key only reads signed-off data.');
  if (r.length === 2) { if (!can('data')) return no(403, 'This key may not read ESG data.');
    const c = E.compute(e), em = c.em, hash = await E.dataHash(e);
    return ok({ client: g.orgName, report: { id: e.id, year: (e.org || {}).year, period: { from: (e.org || {}).from, to: (e.org || {}).to }, standards: e.std },
      signed_off: e.lock ? { at: new Date(e.lock.at).toISOString(), by: e.lock.by, fingerprint: e.lock.hash, unchanged_since: e.lock.hash === hash } : null, fingerprint_now: hash,
      data: E.lockedData(e),
      results: { emissions_tco2e: { scope1: em.s1t, scope2_location: em.s2loc, scope2_market: em.s2mkt, scope3: em.s3t, total_location: em.total, total_market: em.totalMkt, intensity_per_million_revenue: em.intensity, factor_set: em.setLabel, scope1_by_source: em.s1, scope3_by_category: em.s3 },
        scores: { esg: c.esg, environment: c.env.score, social: c.soc.score, governance: c.gov.score, readiness_pct: c.readiness }, australia: c.asrs ? { group: c.asrs.group, reliefs: (c.asrs.reliefs || []).filter((x) => x.applies).map((x) => x.name), no_material_climate_risks: c.asrs.noMaterial && c.asrs.noMaterial.statement || null } : null,
        scenario_analysis: c.scen || null } }); }
  if (r[2] === 'evidence') { if (!can('evidence')) return no(403, 'This key may not read evidence.');
    const SV = await import('./esg-vault.mjs'), v = await SV.get((e.org || {}).name).catch(() => null), docs = (v && v.docs) || [];
    if (r.length === 3) return ok({ client: g.orgName, report: e.id, files: docs.map((d) => ({ id: d.id, name: d.name, folder: d.folder || '', month: d.month || d.period || '', size: d.size || null, added: d.at ? new Date(d.at).toISOString() : null, download: link('/reports/' + e.id + '/evidence/' + d.id) })) });
    const d = docs.find((x) => x.id === r[3]); if (!d) return no(404, 'No such file.');
    const f = await SV.file(v.key, d.id); if (f.error) return no(f.code || 404, f.error);
    return f.url ? { status: 302, location: f.url } : { status: 200, file: Buffer.from(f.file, 'base64'), type: f.type, name: f.name }; }
  if (r[2] === 'documents') { if (!can('reports')) return no(403, 'This key may not read reports.');
    if (r.length === 3) { const out = []; for (const k of ['statement', 'report']) { const d = await kv.get('esgdoc:' + e.id + ':' + k).catch(() => null); if (d && d.sections) out.push({ kind: k, written: d.at ? new Date(d.at).toISOString() : null, language: d.lang || 'en', link: link('/reports/' + e.id + '/documents/' + k) }); }
      return ok({ client: g.orgName, report: e.id, documents: out, evidence_packs: (e.packs || []).slice().reverse().map((p) => ({ made: new Date(p.at).toISOString(), size: p.size, signed_off_data: !!p.locked, fingerprint: p.hash, download: link('/reports/' + e.id + '/packs/' + p.at) })) }); }
    const d = await kv.get('esgdoc:' + e.id + ':' + r[3]).catch(() => null); if (!d || !d.sections || !/^(statement|report)$/.test(r[3])) return no(404, 'Not written yet.');
    return ok({ client: g.orgName, report: e.id, kind: r[3], written: d.at ? new Date(d.at).toISOString() : null, language: d.lang || 'en', sections: d.sections }); }
  if (r[2] === 'packs' && r[3]) { if (!can('reports')) return no(403, 'This key may not read reports.');
    const p = (e.packs || []).find((x) => String(x.at) === r[3]); if (!p) return no(404, 'No such evidence pack.');
    const P = await import('./assurance.mjs'), l = await P.linkFor(e.id, p.key); if (l.error) return no(l.code || 404, l.error);
    return l.url ? { status: 302, location: l.url } : { status: 200, file: Buffer.from(l.file, 'base64'), type: 'application/zip', name: l.name }; }
  return no(404, 'Not found.');
}
export async function done(g, entry) { await note(g, entry); }
