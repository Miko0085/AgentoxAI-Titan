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
