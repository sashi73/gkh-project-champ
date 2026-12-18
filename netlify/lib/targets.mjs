// GKH Project Champ: 🎯 CRM › Targets (the owner only). The listed companies of the ASX, the NZX Main Board and Bursa Malaysia (Main
// and ACE Markets), the sustainability reporting group each one is likely in, and the route to its published contact.
// 1. The list comes from the exchanges' own public lists (fetched, or a CSV you download from the exchange and upload).
// 2. "Size" reads what the web publishes about each company (Monid's free search and page reader) and the AI takes out its revenue,
//    total assets, staff and market value, its website and its investor relations or company secretary page; Champ then works out
//    the group by the rules of its country.
// 3. Champ never collects email addresses in bulk (the Spam Act 2003 bans address-harvesting): a person opens the company's page,
//    and adds the contact published there for that role, one company at a time; that contact goes to the CRM, where the gap analysis
//    and the pitch work as for anyone else, with the opt-out on every email.
import * as kv from './kv.mjs';
import { llmJson } from './ai.mjs';
import * as C from './crm.mjs';

const KEY = 'crm:targets', LAST = 'crm:targets:last';
const str = (v, n = 300) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n);
const nodash = (t) => String(t || '').replace(/\s*[—–]\s*/g, ', ');
export const EX = { ASX: { country: 'Australia', cur: 'AUD', name: 'ASX' }, NZX: { country: 'New Zealand', cur: 'NZD', name: 'NZX Main Board' }, BURSA: { country: 'Malaysia', cur: 'MYR', name: 'Bursa Malaysia' } };
export const STATUSES = ['new', 'sized', 'added', 'skip'];
const tid = () => 'T' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
async function all() { const x = (await kv.get(KEY).catch(() => null)) || {}; return Array.isArray(x.list) ? x.list : []; }
const upd = (fn) => kv.update(KEY, (x) => { x = x && Array.isArray(x.list) ? x : { list: [] }; fn(x.list); return x; }, { list: [] });

// ---------- reading the exchanges' lists ----------
export function csvRows(t) {   // a CSV (or tab-separated) text, quotes and all
  t = String(t || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const head = t.split('\n').slice(0, 12).join('\n'), d = (head.match(/\t/g) || []).length > (head.match(/,/g) || []).length ? '\t' : head.split(';').length > head.split(',').length + 3 ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === d) { row.push(f); f = ''; } else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}
export function money(v) {   // "$1,234,567", "1.2B", "345.6 m", "RM 2.1bn" → a number in whole units, or null
  const s = String(v == null ? '' : v).replace(/[,\s]/g, '').replace(/^(?:A|NZ|US|RM|MYR|AUD|NZD)?\$?/i, '').toLowerCase(); if (!s) return null;
  const m = s.match(/^(-?\d+(?:\.\d+)?)(b|bn|billion|m|mil|mn|million|k|thousand)?$/); if (!m) return null;
  const n = +m[1], u = m[2] || ''; return Math.round(n * (/^b/.test(u) ? 1e9 : /^m/.test(u) ? 1e6 : /^(k|t)/.test(u) ? 1e3 : 1));
}
const COLS = { code: /^(asx code|nzx code|code|stock code|ticker|ticker code|symbol|stock|short code|security code)$/i, name: /^(company name|company|name|issuer|issuer name|stock name|long name|security name|company \/ issuer)$/i,
  sector: /gics|sector|industry/i, market: /^(market|board|listing board|segment|market segment)$/i, mcap: /market ?cap|capitali[sz]ation|mkt ?cap/i };
const FUND = /\b(etf|fund|smartshares|index|units?|notes?|bonds?|warrants?)\b/i;
export function fromRows(rows, ex, market) {   // the rows of an exchange's list → [{code, name, sector, market, mcap}]
  let h = -1, at = {};
  for (let i = 0; i < Math.min(rows.length, 15) && h < 0; i++) { const m = {}; rows[i].forEach((c, j) => { for (const k of Object.keys(COLS)) if (m[k] == null && COLS[k].test(c)) m[k] = j; }); if (m.name != null && (m.code != null || m.sector != null || m.market != null)) { h = i; at = m; } }
  if (h < 0) return { error: 'Champ could not find the column headings (company name and code). Use the exchange\'s own list as it downloads.' };
  const out = [], seen = new Set();
  for (const r of rows.slice(h + 1)) {
    const name = str(r[at.name], 160), code = str(at.code != null ? r[at.code] : '', 12).toUpperCase().replace(/[^A-Z0-9.]/g, '') || name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
    if (!name || !code || seen.has(code)) continue; if (ex !== 'BURSA' && FUND.test(name) && !/limited|ltd|group|holdings|corp/i.test(name)) continue;
    let mk = at.market != null ? str(r[at.market], 40) : str(market, 40);
    if (ex === 'BURSA') { if (/leap/i.test(mk)) continue; mk = /ace/i.test(mk) ? 'ACE Market' : 'Main Market'; } else mk = EX[ex].name;
    seen.add(code); out.push({ code, name, sector: at.sector != null ? str(r[at.sector], 80) : '', market: mk, mcap: at.mcap != null ? money(r[at.mcap]) : null });
  }
  return { items: out };
}
export function parseNzx(html) {   // the NZX Main Board page: Code | Company | Price | Change | Volume | Value | Capitalisation
  const strip = (x) => String(x).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, '\'').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  const out = [];
  for (const m of String(html || '').matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const td = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) => strip(x[1])); if (td.length < 3 || !/^[A-Z0-9]{2,6}$/.test(td[0])) continue;
    const name = td[1]; if (FUND.test(name) && !/limited|ltd|group|holdings|corp/i.test(name)) continue;
    out.push({ code: td[0], name: str(name, 160), sector: '', market: EX.NZX.name, mcap: money(td[td.length - 1]) });
  }
  return out;
}
export async function fetchList(ex) {   // straight from the exchange, where it publishes a list a program can read
  const get = (u) => fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0 (GKH Project Champ)', Accept: 'text/html,text/csv,*/*' }, signal: AbortSignal.timeout(25000) }).then(async (r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))));
  try {
    if (ex === 'ASX') { const t = await get('https://www.asx.com.au/asx/research/ASXListedCompanies.csv'); const r = fromRows(csvRows(t), 'ASX'); if (r.error || !r.items.length) throw new Error('the file was not the list'); return r; }
    if (ex === 'NZX') { const items = parseNzx(await get('https://www.nzx.com/markets/NZSX')); if (!items.length) throw new Error('the page had no companies'); return { items }; }
  } catch (e) { return { error: EX[ex].name + ' did not give its list just now (' + str(e.message, 80) + '). Download it from the exchange\'s website and upload the CSV here.' }; }
  return { error: 'Bursa Malaysia does not publish a list a program can read. Download or copy the listed companies (with the market, Main or ACE) from bursamalaysia.com, save it as CSV, and upload it here.' };
}
export async function importList(ex, items, by) {
  if (!EX[ex]) return { error: 'Pick ASX, NZX or Bursa Malaysia.', code: 400 };
  if (!Array.isArray(items) || !items.length) return { error: 'No companies were found in that list.', code: 400 };
  let added = 0, updated = 0; const now = Date.now();
  await upd((L) => { const by2 = new Map(L.map((t) => [t.ex + ':' + t.code, t]));
    for (const it of items.slice(0, 4000)) { const k = ex + ':' + it.code; let t = by2.get(k);
      if (!t) { t = { id: tid(), ex, code: it.code, country: EX[ex].country, cur: EX[ex].cur, status: 'new', created: now }; L.push(t); by2.set(k, t); added++; } else updated++;
      t.name = it.name; if (it.sector) t.sector = it.sector; if (it.market) t.market = it.market; if (it.mcap != null) t.mcap = it.mcap; t.seen = now; t.group = groupOf(t); } });
  const last = { at: now, ex, added, updated, by: str(by, 80) }; await kv.set(LAST + ':' + ex, last); return last;
}

// ---------- which reporting group ----------
const two = (v, th) => [v.rev != null && v.rev >= th[0], v.assets != null && v.assets >= th[1], v.fte != null && v.fte >= th[2]].filter(Boolean).length >= 2;
const known = (v) => [v.rev, v.assets, v.fte].filter((x) => x != null).length;
export function groupOf(t) {   // the group by the rules of the company's country (figures in millions of its currency)
  const s = t.size || {};
  if (t.ex === 'ASX') {
    if (!t.size) return { code: 'unknown', label: 'Not sized yet' };
    if (two(s, [500, 1000, 500]) || s.nger === 'above') return { code: 'G1', label: 'Group 1', from: 'FYs from 1 January 2025', why: s.nger === 'above' ? 'NGER reporter above the publication threshold' : 'two of A$500m revenue, A$1b assets, 500 staff' };
    if (two(s, [200, 500, 250]) || s.nger === 'below') return { code: 'G2', label: 'Group 2', from: 'FYs from 1 July 2026', why: s.nger === 'below' ? 'NGER reporter' : 'two of A$200m revenue, A$500m assets, 250 staff' };
    if (two(s, [100, 50, 100])) return { code: 'G3', label: 'Group 3', from: 'FYs from 1 July 2027', why: 'two of A$100m revenue, A$50m assets, 100 staff (the raised thresholds from 1 July 2027)' };
    if (known(s) < 2) return { code: 'unknown', label: 'Not enough figures', why: 'the web gave fewer than two of revenue, assets and staff' };
    return { code: 'out', label: 'Below Group 3', why: 'under two of A$100m revenue, A$50m assets, 100 staff: voluntary reporting only' };
  }
  const mc = t.mcap != null ? t.mcap : s.mcap != null ? s.mcap * 1e6 : null;
  if (t.ex === 'NZX') {
    if (mc == null) return { code: 'unknown', label: 'Market value not known' };
    return mc >= 1e9 ? { code: 'CRE', label: 'Climate reporting entity', from: 'now (NZ CS 1 to 3)', why: 'listed issuer over NZ$1b' } : { code: 'VOL', label: 'Voluntary', why: 'under the NZ$1b threshold for listed issuers (from 31 March 2026); buyers and lenders may still ask' };
  }
  if (t.market === 'ACE Market') return { code: 'G3', label: 'Group 3 (ACE Market)', from: 'FYs from 1 January 2027', why: 'NSRF: ACE Market issuers' };
  if (mc == null) return { code: 'G2', label: 'Group 2 (or 1)', from: 'FYs from 1 January 2026', why: 'NSRF: Main Market; Group 1 if its market value is RM2b or more (not known yet)' };
  return mc >= 2e9 ? { code: 'G1', label: 'Group 1', from: 'FYs from 1 January 2025', why: 'NSRF: Main Market, market value RM2b or more' } : { code: 'G2', label: 'Group 2', from: 'FYs from 1 January 2026', why: 'NSRF: Main Market under RM2b' };
}

// ---------- sizing a company and finding its contact pages (one at a time, from what the web publishes) ----------
const hostOf = (u) => (String(u || '').split('/')[2] || '').replace(/^www\./, '').toLowerCase();
const NUM = (v) => (v == null || v === '' || isNaN(+v) ? null : Math.round(+v * 10) / 10);
export async function sizeFor(id) {
  const t = (await all()).find((x) => x.id === id); if (!t) return { error: 'Not found', code: 404 };
  const yr = new Date().getFullYear(), cur = t.cur, purpose = 'Find this listed company\'s latest revenue, total assets, number of employees and market value, its own website, and its investor relations or company secretary contact page';
  const res = (await C.webSearch(t.name + ' ' + (t.ex === 'BURSA' ? 'Bursa ' : t.ex + ' ') + t.code + ' annual report ' + (yr - 1) + ' revenue total assets employees', purpose))
    .concat(await C.webSearch(t.name + ' investor relations contact company secretary', purpose));
  if (!res.length) return { error: 'The web search gave nothing for ' + t.name + ' just now. Try again later.', code: 502 };
  const own = res.filter((x) => /investor|annual|financial|about|report/i.test(x.url + ' ' + x.title) && !/marketscreener|morningstar|simplywall|yahoo|google|wikipedia|linkedin|marketindex|intelligentinvestor|bloomberg|reuters|theedge|klsescreener|i3investor/i.test(x.url)).slice(0, 1).map((x) => x.url);
  const pages = own.length ? (await C.webRead(own, purpose)).filter((p) => p.text && p.text.length > 200) : [];
  const r = await llmJson([{ role: 'system', content: 'You are GKH\'s market analyst. From web search results and a page about one listed company, take out its latest published figures and its contact pages. ' +
      'Use only what the results show; null when a figure is not shown. Money in millions of ' + cur + ' (convert only when the results give another currency, and say so). Staff is the number of employees (FTE if given). ' +
      'NGER (Australia only): "above" if it publishes under the National Greenhouse and Energy Reporting scheme above the publication threshold, "below" if it reports under NGER below it, "no" or "unknown". Pages: copy urls exactly from the results, never make one up. ' +
      'Answer JSON {"revenue":number|null,"assets":number|null,"staff":number|null,"market_value":number|null,"fy":"the financial year the figures are for","nger":"above|below|no|unknown","website":"the company\'s own site url or empty","ir_page":"url or empty","cosec_page":"url or empty","contact_page":"url or empty","sure":"high|medium|low","note":"one short sentence"}' },
    { role: 'user', content: JSON.stringify({ company: t.name, code: t.code, exchange: EX[t.ex].name, market: t.market, currency: cur, results: res.slice(0, 16).map((x) => ({ url: x.url, title: x.title, snippet: x.snippet })), page: pages[0] ? { url: pages[0].url, text: String(pages[0].text).slice(0, 12000) } : null }) }],
    { maxTokens: 600, timeoutMs: 90000, temperature: 0.1 }).catch((e) => ({ error: e.message }));
  if (!r || r.error || !r.data) return { error: 'The AI could not read ' + t.name + ': ' + ((r && r.error) || 'no answer'), code: 502 };
  const d = r.data, urls = new Set(res.map((x) => x.url).concat(pages.map((p) => p.url)));
  const site = d.website && [...urls].some((u) => hostOf(u) && hostOf(u) === hostOf(d.website)) ? 'https://' + hostOf(d.website) : '';
  const pageOk = (u) => (u && urls.has(u) ? u : '');   // only a page the search really returned: no made-up addresses
  const size = { rev: NUM(d.revenue), assets: NUM(d.assets), fte: d.staff == null ? null : Math.round(+d.staff) || null, mcap: NUM(d.market_value), cur, fy: str(d.fy, 40), nger: /^(above|below|no)$/.test(d.nger) ? d.nger : 'unknown',
    sure: /^(high|medium|low)$/.test(d.sure) ? d.sure : 'low', note: nodash(str(d.note, 200)), sources: [...urls].filter((u) => pages.some((p) => p.url === u)).concat(res.slice(0, 2).map((x) => x.url)).slice(0, 3), at: Date.now() };
  const route = { website: site, ir: pageOk(d.ir_page), cosec: pageOk(d.cosec_page), contact: pageOk(d.contact_page), at: Date.now() };
  let out = null; await upd((L) => { const x = L.find((y) => y.id === id); if (!x) return; x.size = size; x.route = route; if (x.status === 'new') x.status = 'sized'; x.group = groupOf(x); out = x; });
  return { target: out };
}
export async function sizeBatch(ids, { budgetMs = 12 * 60e3 } = {}) {   // the background job: one company after another until the time is up
  const t0 = Date.now(), done = [], failed = []; ids = (Array.isArray(ids) ? ids : []).map((x) => String(x).replace(/[^A-Z0-9]/g, '').slice(0, 24)).filter(Boolean).slice(0, 40);
  for (const id of ids) { if (Date.now() - t0 > budgetMs) break; const r = await sizeFor(id).catch((e) => ({ error: e.message })); (r.error ? failed : done).push(r.error ? { id, error: str(r.error, 160) } : id); }
  return { done: done.length, failed, left: ids.length - done.length - failed.length };
}

// ---------- a published contact, added by a person, goes to the CRM ----------
export async function addToCrm(id, f, by) {
  const t = (await all()).find((x) => x.id === id); if (!t) return { error: 'Not found', code: 404 };
  const email = str(f.email, 160).toLowerCase().replace(/^mailto:/, ''), page = str(f.page, 400);
  if (!C.workEmail(email) && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return { error: 'That email address doesn\'t look right.', code: 400 };
  if (!/^https?:\/\/\S+\.\S+/.test(page)) return { error: 'Add the page where the company publishes this address.', code: 400 };
  if (!f.published) return { error: 'Tick the box to confirm the company publishes this address for this role (and the page doesn\'t say no marketing emails).', code: 400 };
  const role = str(f.title, 120) || 'Investor relations', name = str(f.name, 120) || role;
  const r = await C.save('', { name, title: role, company: t.name, country: t.country, email, emailSource: 'Published by the company', website: (t.route && t.route.website) || '', kind: 'prospect',
    notes: 'From the ' + EX[t.ex].name + ' target list (' + t.code + (t.market ? ', ' + t.market : '') + '; ' + ((t.group && t.group.label) || 'group not known') + '). Published on ' + page + ' for this role; added by ' + str(by, 60) + ' on ' + new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' }) + '. Consent: conspicuously published and relevant to the role (no "no marketing" statement seen).' }, by);
  if (r.error) return r;
  await upd((L) => { const x = L.find((y) => y.id === id); if (x) { x.crm = r.contact.id; x.status = 'added'; x.contactPage = page; } });
  return { contact: r.contact };
}
export async function setStatus(ids, status) {
  if (!['new', 'skip', 'sized'].includes(status)) return { error: 'Unknown status', code: 400 }; const S = new Set((ids || []).map(String)); let n = 0;
  await upd((L) => L.forEach((x) => { if (S.has(x.id)) { x.status = status === 'new' && x.size ? 'sized' : status; n++; } })); return { changed: n };
}
export async function list() {
  const L = await all(), last = {}; for (const ex of Object.keys(EX)) last[ex] = (await kv.get(LAST + ':' + ex).catch(() => null)) || null;
  return { list: L, last, ex: EX };
}
