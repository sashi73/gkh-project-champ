#!/usr/bin/env node
// GKH Project Champ: 🔌 a reference client for the partner API (Champ-Signature v1). Partners can use it as it is, or copy its signing into their own application.
//
//   node champ-api-client.mjs --base https://gkhpmo.com/api/v1 --key gkh_… <signer> GET /reports [--out file]
//
// Signers (the private key stays where it is; only the text to sign goes in, only the signature comes out):
//   --pkcs11-module /path/to/pkcs11.so --pkcs11-id 01 [--mech ECDSA (default) | ECDSA-SHA256 | SHA256-RSA-PKCS-PSS | SHA256-RSA-PKCS]   an HSM or token through PKCS#11
//        (uses OpenSC's pkcs11-tool; the PIN comes from the CHAMP_HSM_PIN environment variable, never the command line)
//   --key-file key.pem      a key file, for testing only (an HSM keeps the key out of files)
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const a = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < a.length; i++) { if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[i + 1], i++; else pos.push(a[i]); }
const method = (pos[0] || 'GET').toUpperCase(), rel = pos[1] || '/ping';
if (!opt.base || !opt.key || !(opt['key-file'] || opt['pkcs11-module'])) { console.error('Usage: node champ-api-client.mjs --base <https://…/api/v1> --key <gkh_…> (--pkcs11-module <so> --pkcs11-id <id> | --key-file <pem>) GET /reports [--out file]'); process.exit(2); }

export function stringToSign(method, pathQ, date, nonce, body) { return ['CHAMP-V1', method, pathQ, date, nonce, crypto.createHash('sha256').update(body || '').digest('hex')].join('\n'); }
function sign(text) {
  if (opt['key-file']) { const key = crypto.createPrivateKey(fs.readFileSync(opt['key-file']));
    return key.asymmetricKeyType === 'ec' ? crypto.sign('sha256', Buffer.from(text), { key, dsaEncoding: 'der' }) : crypto.sign('sha256', Buffer.from(text), { key, padding: crypto.constants.RSA_PKCS1_PSS_PADDING, saltLength: 32 }); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'champsig-')), inF = path.join(dir, 'in'), outF = path.join(dir, 'sig');
  // the default mechanism, plain ECDSA, signs a SHA-256 digest made here: every PKCS#11 HSM supports it (some lack ECDSA-SHA256)
  const mech = opt.mech || 'ECDSA';
  try { fs.writeFileSync(inF, mech === 'ECDSA' ? crypto.createHash('sha256').update(text).digest() : text);
    const args = ['--module', opt['pkcs11-module'], '--sign', '--id', opt['pkcs11-id'] || '01', '--mechanism', mech, '-i', inF, '-o', outF, '--login', '--pin', process.env.CHAMP_HSM_PIN || ''];
    if (/PSS/.test(opt.mech || '')) args.push('--mgf', 'MGF1-SHA256', '--hash-algorithm', 'SHA256', '--salt-len', '32');
    execFileSync('pkcs11-tool', args, { stdio: ['ignore', 'ignore', 'pipe'] }); return fs.readFileSync(outF);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

const u = new URL(opt.base.replace(/\/+$/, '') + (rel.startsWith('/') ? rel : '/' + rel)), pathQ = u.pathname + u.search;
const date = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'), nonce = crypto.randomBytes(18).toString('base64url'), body = '';
const sig = sign(stringToSign(method, pathQ, date, nonce, body)).toString('base64');
const r = await fetch(u, { method, redirect: 'manual', headers: { 'X-Champ-Key': opt.key, 'X-Champ-Date': date, 'X-Champ-Nonce': nonce, 'X-Champ-Signature': sig } });
if (r.status === 302) { const f = await fetch(r.headers.get('location')); const buf = Buffer.from(await f.arrayBuffer()); fs.writeFileSync(opt.out || 'download.bin', buf); console.log('Saved ' + buf.length + ' bytes to ' + (opt.out || 'download.bin')); process.exit(f.ok ? 0 : 1); }
const type = r.headers.get('content-type') || '';
if (!/json/.test(type)) { const buf = Buffer.from(await r.arrayBuffer()); fs.writeFileSync(opt.out || 'download.bin', buf); console.log('Saved ' + buf.length + ' bytes to ' + (opt.out || 'download.bin')); process.exit(r.ok ? 0 : 1); }
const txt = await r.text(); if (opt.out) fs.writeFileSync(opt.out, txt); console.log(r.status + ' ' + (opt.out ? 'saved to ' + opt.out : txt)); process.exit(r.ok ? 0 : 1);
