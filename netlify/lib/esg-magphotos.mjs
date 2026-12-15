// GKH Project Champ: 🖼 the report photos and the magazine's photo layout, kept on the server so they follow the report everywhere
// (any language, any computer, any member of the team).
//  · The photos themselves go to the R2 bucket (Cloudflare) when it is set up, otherwise to the database; each is stored once, by a
//    fingerprint (the first 24 hex of the SHA-256 of the picture), in the reporting entity's file list.
//  · The photo library: the groups of "Photos for the report" (general, environment, social, governance, the leader's portrait,
//    the back cover), each a list of fingerprints with their credit.
//  · The layout: for each document (the Sustainability Statement or the ESG Report), which photo sits in each place (the cover, or
//    chapter N). The first English magazine fills it with the photos it used; a swap changes one place; every later magazine, in
//    every language, uses the same photos in the same places.
import * as kv from './kv.mjs';

const KINDS = /^(statement|report)$/, SLOT = /^(cover|ahead|ch:\d{1,3}|team:[0-3])$/, HASH = /^[a-f0-9]{24}$/, MAX = 1600000;
const GROUPS = { gen: 10, E: 10, S: 10, G: 10, leader: 1, back: 1, team: 4 };
const cleanId = (id) => String(id || '').replace(/[^A-Z0-9]/gi, '').slice(0, 24);
const filesKey = (id) => 'esgmagfiles:' + id, libKey = (id) => 'esgmaglib:' + id, layoutKey = (id, kind) => 'esgmag:' + id + ':' + kind;

async function entity(id) { const E = await import('./esg.mjs'); return E.get(id); }
const obj = async (k) => { const v = await kv.get(k).catch(() => null); return v && typeof v === 'object' ? v : null; };

// 📸 one photo stored once (by fingerprint), in R2 when it is set up; returns its fingerprint
async function store(e, data) {
  const u = String(data || ''), m = u.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { error: 'That is not a JPG, PNG or WebP picture.', code: 400 };
  if (u.length > MAX) return { error: 'That picture is too large (up to about 1 MB after it is made smaller).', code: 413 };
  const { createHash } = await import('node:crypto'), h = createHash('sha256').update(u).digest('hex').slice(0, 24);
  const F = (await obj(filesKey(e.id))) || {}; if (F[h]) return { h, stored: F[h].split(':')[0] };
  let where = 'kv';
  try { const R2 = await import('./r2.mjs'); if (R2.ready()) { const url = R2.presign('PUT', 'esgmag/' + e.id + '/' + h + '.' + (m[1] === 'jpeg' ? 'jpg' : m[1]), { expires: 300 });
    const r = url ? await fetch(url, { method: 'PUT', body: Buffer.from(m[2], 'base64'), headers: { 'content-type': 'image/' + m[1] } }) : null; if (r && r.ok) where = 'r2:' + m[1]; } } catch (x) { /* falls back to the database */ }
  if (where === 'kv') await kv.set('esgmagimg:' + e.id + ':' + h, { u, at: Date.now() });
  const F2 = (await obj(filesKey(e.id))) || {}; F2[h] = where; await kv.set(filesKey(e.id), F2);   // read again: another photo may have been added meanwhile
  return { h, stored: where.split(':')[0] };
}

// 🖼 one stored photo, as a picture the browser can use
export async function photo(id, h) {
  id = cleanId(id); h = String(h || ''); if (!id || !HASH.test(h)) return { error: 'Unknown photo', code: 400 };
  const F = (await obj(filesKey(id))) || {}, f = F[h]; if (!f) return { error: 'That photo is not there any more.', code: 404 };
  if (f.startsWith('r2:')) { const ext = f.slice(3), R2 = await import('./r2.mjs'); const url = R2.presign('GET', 'esgmag/' + id + '/' + h + '.' + (ext === 'jpeg' ? 'jpg' : ext), { expires: 120 });
    const r = url ? await fetch(url).catch(() => null) : null; if (r && r.ok) return { url: 'data:image/' + ext + ';base64,' + Buffer.from(await r.arrayBuffer()).toString('base64') };
    return { error: 'The photo could not be read from storage.', code: 502 }; }
  const x = await obj('esgmagimg:' + id + ':' + h); return x && x.u ? { url: x.u } : { error: 'That photo is not there any more.', code: 404 };
}

// 📚 the photo library: add a photo (returns its fingerprint), read the groups, set the groups
export async function libPut(id, data) { const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 }; return store(e, data); }
export async function lib(id) { const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 }; const L = (await obj(libKey(e.id))) || {}; return { groups: L.groups || null, at: L.at || 0 }; }
export async function libSet(id, groups, by) {
  const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  const F = (await obj(filesKey(e.id))) || {}, G = {};
  Object.keys(GROUPS).forEach((g) => { G[g] = (Array.isArray((groups || {})[g]) ? groups[g] : []).map((p) => ({ h: String((p && p.h) || ''), c: String((p && p.c) || '').slice(0, 200) })).filter((p) => HASH.test(p.h) && F[p.h]).slice(0, GROUPS[g]); });
  G.teamN = [2, 3, 4].indexOf(+(groups || {}).teamN) >= 0 ? +groups.teamN : 4;   // how many consultant photos the magazine shows
  await kv.set(libKey(e.id), { groups: G, at: Date.now(), by: String(by || '').slice(0, 80) }); return { ok: true, groups: G };
}

// 📐 the layout of one document: place → photo fingerprint
export async function layout(id, kind) {
  const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  if (!KINDS.test(String(kind))) return { error: 'Unknown document', code: 400 };
  const L = (await obj(layoutKey(e.id, kind))) || {}, slots = {}; Object.keys(L.slots || {}).forEach((k) => { if (L.slots[k] && L.slots[k].h) slots[k] = L.slots[k].h; });
  return { slots, at: L.at || 0 };
}
export async function put(id, kind, slot, data, by) {
  const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  if (!KINDS.test(String(kind)) || !SLOT.test(String(slot))) return { error: 'Unknown place for a photo', code: 400 };
  const r = await store(e, data); if (r.error) return r;
  const L = (await obj(layoutKey(e.id, kind))) || { slots: {} }; L.slots = L.slots || {}; L.slots[slot] = { h: r.h, at: Date.now(), by: String(by || '').slice(0, 80) }; L.at = Date.now();
  await kv.set(layoutKey(e.id, kind), L); return r;
}
// ↩ places back to the AI's choice (null), or onto a photo already stored
export async function setSlots(id, kind, slots) {
  const e = await entity(id); if (!e) return { error: 'This reporting entity was not found', code: 404 };
  if (!KINDS.test(String(kind))) return { error: 'Unknown document', code: 400 };
  const F = (await obj(filesKey(e.id))) || {}, L = (await obj(layoutKey(e.id, kind))) || { slots: {} }; L.slots = L.slots || {}; let n = 0;
  Object.keys(slots || {}).slice(0, 200).forEach((k) => { if (!SLOT.test(k)) return; const h = slots[k];
    if (h == null) { if (L.slots[k]) { delete L.slots[k]; n++; } } else if (HASH.test(String(h)) && F[h]) { L.slots[k] = { h, at: Date.now() }; n++; } });
  L.at = Date.now(); await kv.set(layoutKey(e.id, kind), L); return { ok: true, changed: n };
}
