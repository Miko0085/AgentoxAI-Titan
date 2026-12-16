# Security hardening — tranche 1 (development only)

Baseline: 05d266729d728fd86594d30c0af70aa49e3dd89b. Do not merge or deploy. Existing main push workflow deploys by SSH.

- SEC-01: signed form webhooks, pinned PUBLIC_ORIGIN and AccountSid. Reverse proxies must preserve original request path and query; do not reconstruct the URL from client-controlled headers. Auth Token is server-only and used for signature verification, API Key for existing REST/Voice token operations.
- SEC-05: certificate/hostname verification with system trust or DATABASE_CA_PEM; plaintext only for explicit loopback development/test. No TLS overrides in URL.
- SEC-03/04 partial: no default JWT secret or empty credentials; server selects configured single-operator Voice identity and 15-minute token TTL. Session storage, brute force controls, multi-user isolation, token refresh and logout are still open.
- SEC-02 mitigation only: outgoing grant and actual outbound Dial are disabled. Re-enable only after destination, user authorization, rate/concurrency and spending controls, including tests.
- Request-body size limits and no-store for private routes; remove existing unredacted request logger. Remaining logs/errors need review.
- No production credentials, calls, SMS, or infrastructure changes.

Generate independent secrets locally using a CSPRNG (e.g. node -p "require('crypto').randomBytes(32).toString('hex')"). Set PUBLIC_ORIGIN to exact HTTPS origin of isolated deployment. Keep Auth Token and API Key on the server. Do not copy production credentials.

Isolated test commands (from checkout, no .env, no production secrets):
```sh
npm ci --ignore-scripts
node --test tests/security-foundation.test.js
npm audit --json
npm run build
```

These are not a claim that tests ran. Review lifecycle scripts before any non-isolated installation. No existing deployment workflow is changed. Live Twilio validation, real PostgreSQL TLS verification, user session work, SMS, iPhone, dependency audit and remaining security tests are release blockers.

## Local QA evidence — 2026-12-16
Owner-provided console output for 1e7ab7c5362616a2c33859eb8b583eecf0a13a38, Node 24.15.0: npm ci completed, 6/7 tests passed, Twilio signing test failed because getExpectedTwilioSignature was not exported by installed SDK; React build succeeded. npm audit reported 115 vulnerable package entries (8 critical, 36 high, 62 moderate, 9 low). No automatic force fix. Corrected test uses an independent HMAC fixture while retaining actual SDK validateRequest. Re-run required. This is not a CI result or production approval.

## Tranche 2 — authentication (development only)

SEC-03: PostgreSQL-backed opaque 256-bit sessions, HMAC digests only at rest, strict Secure HttpOnly host-only cookies, absolute 8-hour expiry, server revocation, session rotation on login, exact Origin check for unsafe methods, old bearer JWTs rejected, DB failure closed. Frontend uses /auth/session and cookie-based API calls. SESSION_SECRET replaces JWT_SECRET; generate with node -p "require('crypto').randomBytes(32).toString('hex')". Use a fresh secret in isolated environments. Old browser JWTs are removed; existing users must sign in again. Changing operator username/password or SESSION_SECRET invalidates old sessions. Do not copy production credentials.

Login attempts use a single persistent atomic bucket: 10 attempts per 15 minutes across the deployment. This avoids proxy-IP spoofing and unbounded per-IP state, but permits temporary login denial by a hostile client; edge/per-IP controls remain necessary. All attempts count, including successful ones. Fixed windows allow bursts across the boundary. Single configured operator only; shared business tables and push subscriptions remain unscoped. No multi-user enablement until isolation is implemented. Logout revokes the app session, not already issued Twilio Voice access tokens; their TTL remains 15 minutes. Token refresh and push subscription revocation remain open. No outgoing calls enabled. No deployment.

Run from isolated checkout:
```powershell
node --test tests/security-foundation.test.js tests/auth-session.test.js
npm run build
```
HTTP tests use a loopback server and mock session store; no external calls. PostgreSQL schema, concurrency, expiry and rate window still need real isolated database tests. No updated test results claimed before execution.

## Tranche 3 — dependency migration preparation (2026-12-16)

Owner-provided local QA log on security-hardening-001 after tranche 2: 9/9 security tests PASS (including actual Twilio signature fixture), 0 skipped, elapsed 2343 ms; frontend build PASS, JS gzip 100.25 kB and CSS gzip 4.12 kB; working tree clean/up to date. Log excerpt does not contain an explicit SHA; expected revision was e6add268790d1e6a9193a8292e249d292dc357b1. No PostgreSQL or real Twilio integration was exercised.

Twilio Node SDK 4+ requires identity at AccessToken construction; version 6 requires Node >=20. See https://github.com/twilio/twilio-node/blob/main/UPGRADE.md. The code now passes identity and TTL in constructor options and retains no outgoing grant. Express built-in JSON/form parsers replace the direct body-parser import; compressed request bodies are rejected. Added dependency compatibility tests for Voice tokens, TwiML and signed requests through real Express parser. New tests/build pending.

Dependency candidates must be generated on an isolated local worktree, using actual npm registry metadata. No hand-edited lockfile, no automatic audit fix, no lifecycle scripts. First upgrade direct Express within major 4 (avoid Express 5 routing changes), Twilio server SDK within major 6; move both to runtime dependencies, remove direct body-parser (Express still uses it transitively). Keep frontend/Voice SDK unchanged in this step. Select exact versions from local registry and verify fresh lockfile via npm ci, audit and tests; do not treat latest version as proof of safety. Existing deploy workflow uses Node 18 and is incompatible with Twilio 6; do not deploy, migrate runtime separately. Registry DNS unavailable in agent runtime. Manifest and lock remain unchanged in this preparation commit; candidate update not yet applied or verified.
