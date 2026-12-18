# GKH Project Champ: partner API (Champ-Signature v1)

The partner API lets one named partner's application read **one client's** ESG data, evidence and reports from Project Champ. It only reads. Access is given by GKH for a single client, can be limited to signed-off data, ends on an agreed date, and can be revoked at once. Every call is logged.

## 1. What GKH needs from you

- **Your certificate (public part only)** in PEM form (`-----BEGIN CERTIFICATE-----`). The key pair is made in your HSM and the private key never leaves it. Use **EC P-256** (preferred) or **RSA 2048+**. Never send a private key.
- **A technical contact email.**
- **Optional:** the fixed IP addresses your application calls from. Calls from other addresses are then refused.

## 2. What GKH sends you

- **Base URL:** `https://gkhpmo.com/api/v1`
- **Key id:** `gkh_…` (identifies your certificate; not a secret)
- **Certificate fingerprint (SHA-256):** read it back to GKH by phone before first use, so both sides know the right certificate was loaded.

## 3. Signing every request

Send these headers with every request:

| Header | Value |
|---|---|
| `X-Champ-Key` | your key id |
| `X-Champ-Date` | current UTC time, ISO 8601, e.g. `2026-12-18T02:10:00Z` (within 5 minutes of Champ's clock) |
| `X-Champ-Nonce` | a new random value for every request: 16 to 64 of `A-Z a-z 0-9 _ -` |
| `X-Champ-Signature` | base64 of the signature over the text below |

The text to sign is six lines joined by `\n` (UTF-8, no trailing newline):

```
CHAMP-V1
GET
/api/v1/reports
2026-12-18T02:10:00Z
<nonce>
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
```

Line 3 is the path and query exactly as sent. Line 6 is the lowercase hex SHA-256 of the body (for GET, the empty string, as shown).

- **EC P-256:** ECDSA with SHA-256. The signature may be DER or raw `r||s` (64 bytes, as PKCS#11 HSMs return it).
- **RSA:** RSA-PSS with SHA-256 (MGF1-SHA256, salt 32), or PKCS#1 v1.5 with SHA-256.

A nonce is accepted once. At most 120 calls a minute.

## 4. What you can read

| Request | Needs | Returns |
|---|---|---|
| `GET /api/v1/ping` | any | your access: client, what you may read, end date, server time |
| `GET /api/v1/reports` | any | the client's reporting years, whether each is signed off, and links |
| `GET /api/v1/reports/{id}` | data | every figure, the calculated emissions, scores, scenario analysis, and the signed-off fingerprint (SHA-256) |
| `GET /api/v1/reports/{id}/evidence` | evidence | the evidence files in the client's Sustainability Vault |
| `GET /api/v1/reports/{id}/evidence/{fileId}` | evidence | the file (a redirect to a download link valid for 5 minutes) |
| `GET /api/v1/reports/{id}/documents` | reports | the written statement and report, and the auditor's evidence packs |
| `GET /api/v1/reports/{id}/documents/{statement or report}` | reports | the written text, by section |
| `GET /api/v1/reports/{id}/packs/{made}` | reports | the evidence pack ZIP (a redirect to a download link) |

To check signed-off data: the `signed_off.fingerprint` is the SHA-256 of the `data` object with its keys sorted at every level. `unchanged_since` is true while the data is as it was when the directors signed.

## 5. Errors

Errors are JSON `{ "error": "…" }` with 401 (signing, key or date), 403 (not allowed or wrong IP), 404, 409 (not signed off yet, where your key reads signed-off data only) or 429 (too many calls).

## 6. Reference client

`tools/champ-api-client.mjs` in the Project Champ repository signs through PKCS#11 (OpenSC `pkcs11-tool`), so it works with an HSM:

```
CHAMP_HSM_PIN=… node champ-api-client.mjs --base https://gkhpmo.com/api/v1 --key gkh_… \
  --pkcs11-module /path/to/your/pkcs11.so --pkcs11-id 01 GET /reports
```

By default it hashes the text with SHA-256 and has the HSM sign the digest with plain ECDSA (`CKM_ECDSA`), which every PKCS#11 HSM supports. It was tested against SoftHSM v2 as a stand-in for an HSM.
