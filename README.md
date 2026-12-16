<div align="center">
  <img src="public/agentox-fav.png" alt="AgentoxAI Logo" width="80" />
  <h1>Titan Dialer</h1>
  <p><strong>Self-hosted Twilio softphone — runs as a mobile PWA on your iPhone</strong></p>
  <p>
    <a href="#-features">Features</a> ·
    <a href="#-why-titan">Why Titan?</a> ·
    <a href="#-screenshots">Screenshots</a> ·
    <a href="#-quick-start">Quick Start</a> ·
    <a href="#-environment-variables">Environment Variables</a> ·
    <a href="#-deploy">Deploy</a>
  </p>
  <img src="https://img.shields.io/badge/Node.js-18%2B-green?logo=node.js" />
  <img src="https://img.shields.io/badge/React-18-blue?logo=react" />
  <img src="https://img.shields.io/badge/Twilio-Voice%20SDK-red?logo=twilio" />
  <img src="https://img.shields.io/badge/PWA-iOS%2016.4%2B-black?logo=apple" />
  <img src="https://img.shields.io/badge/License-MIT-yellow" />
</div>

---

Titan is a **lightweight, fully self-hosted softphone** built on Twilio Voice. Add it to your iPhone home screen and get a fully functional business phone — dial pad, call history, SMS, contacts, billing overview, and missed-call push notifications — with zero monthly SaaS fees.

---

## ✨ Features

| Feature | Details |
|---------|---------|
| 📞 **Outbound calls** | Dial any number from the in-app keypad |
| 📲 **Inbound calls** | Receive calls on your Twilio number in the app |
| 🔔 **Missed call push notifications** | Get an iPhone notification even when the app is closed (iOS 16.4+) |
| 📋 **Call history** | Full log of all calls — answered, missed, declined — with duration |
| 💬 **SMS** | Send & receive text messages from your Twilio number |
| 👥 **Contacts** | Save numbers with names; calls resolve contact names automatically |
| 💳 **Billing overview** | See your Twilio account balance at a glance |
| 🔒 **Auth-gated** | Username/password login with JWT session — not publicly accessible |
| 📱 **iPhone PWA** | Install via Safari → Add to Home Screen; runs fullscreen like a native app |
| 🎛️ **Mute** | Mute/unmute microphone during active calls |
| 🔁 **Redial** | One-tap redial from call history or contacts |
| 🗃️ **PostgreSQL** | Persistent storage via any Postgres database (works great with Neon free tier) |

---

## 🤔 Why Titan?

> **"I ran FreePBX for a week and got hit by an attack swarm — malicious SIP scanners hammering the server 24/7. I needed something private, simple, and secure."**

Here's how Titan compares to popular alternatives:

| | **Titan** | FreePBX | 3CX (free) | Twilio Flex |
|---|---|---|---|---|
| **Attack surface** | Minimal — no SIP, no PBX, just HTTPS | ❌ Huge — SIP ports exposed globally | ❌ SIP exposed | ✅ SaaS |
| **Self-hosted** | ✅ Full control | ✅ | ⚠️ Limited | ❌ |
| **iOS PWA** | ✅ Native feel | ❌ | ❌ | ✅ |
| **Setup time** | ~30 mins | Hours/days | Hours | Hours |
| **Monthly cost** | Twilio usage only | Server + licensing | Licensing | $150+/user |
| **Missed call push** | ✅ Web Push | ❌ | ❌ | ✅ |
| **Custom branding** | ✅ | ❌ | ❌ | ✅ |
| **Codebase size** | ~1,500 lines | Massive | Closed source | Closed source |

**The key advantage**: Because Titan uses Twilio's WebRTC gateway (not raw SIP), there are **no exposed SIP ports** for scanners to exploit. Your entire server can have all ports closed except 80/443.

---

## 📸 Screenshots

<div align="center">

| Login | Dialer | Active Call |
|-------|--------|-------------|
| <img src="public/branding/screenshot-login.jpeg" width="180" /> | <img src="public/branding/screenshot-dialer.jpeg" width="180" /> | <img src="public/branding/screenshot-active-call.jpeg" width="180" /> |

| Recent Calls | SMS | Billing |
|-------------|-----|---------|
| <img src="public/branding/screenshot-recent.jpeg" width="180" /> | <img src="public/branding/screenshot-sms.jpeg" width="180" /> | <img src="public/branding/screenshot-billing.jpeg" width="180" /> |

*Running as a PWA on iPhone — installed from Safari → Add to Home Screen*

<img src="public/branding/screenshot-home-icon.jpeg" width="200" />

</div>

---

## Development security notice

**DO NOT MERGE OR DEPLOY this hardening branch.** Outbound calls are disabled; the old upstream instructions below are historical and not approved for a live deployment. Use [the security hardening record](docs/SECURITY-HARDENING-001.md) for isolated QA only. No real Twilio credentials or routing changes.

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+
- A **Twilio account** ([sign up free](https://www.twilio.com/try-twilio))
- A **PostgreSQL database** (free: [Neon](https://neon.tech))
- A **public HTTPS domain** (for Twilio webhooks — e.g. via [nginx](nginx-titan.conf) + [Certbot](https://certbot.eff.org/))

### 1. Clone & install

```bash
git clone https://github.com/AgentoxAI/Titan.git
cd Titan
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
# Fill in all values — see Environment Variables section below
```

### 3. Build the React frontend

```bash
npm run build
```

### 4. Start the server

```bash
node server/index.js
```

The app is now running on **port 3001**. See [Deploy](#-deploy) to put it behind nginx with SSL.

### 5. Configure Twilio webhooks

In your [Twilio Console](https://console.twilio.com):

1. **TwiML App** (`Voice → TwiML Apps → your app`):
   - Voice Request URL: `https://YOUR_DOMAIN/voice` (POST)

2. **Phone Number** (`Phone Numbers → your number → Voice & Fax`):
   - A Call Comes In: `https://YOUR_DOMAIN/voice/incoming` (POST)

### 6. Install on iPhone

1. Open `https://YOUR_DOMAIN` in **Safari** on iPhone
2. Tap **Share** → **Add to Home Screen**
3. Tap the new icon from your home screen
4. Sign in → tap **Launch Dialer** → allow notifications when prompted

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in each value:

### Twilio

| Variable | Description | Where to find it |
|----------|-------------|-----------------|
| `TWILIO_ACCOUNT_SID` | Your Twilio account identifier | [Console Dashboard](https://console.twilio.com) → Account SID |
| `TWILIO_API_KEY` | API Key SID (not your account key) | Console → API Keys → Create API Key → copy SID |
| `TWILIO_API_SECRET` | API Key secret | Shown once when you create the API Key — save it immediately |
| `TWILIO_TWIML_APP_SID` | Your TwiML App SID | Console → Voice → TwiML Apps → Create → copy SID |
| `TWILIO_ALLOW_INCOMING_CALLS` | Enable inbound calls | Set to `true` |
| `FROM_NUMBER` | Your Twilio phone number | Console → Phone Numbers → Active Numbers → copy in E.164 format e.g. `+15125466534` |
| `TWILIO_IDENTITY` | Display name for the Twilio client | Any string, e.g. `MyCompany` |

> **How to create an API Key:**  
> Console → Account → API Keys → Create new API Key → Standard → Save SID + Secret

> **How to create a TwiML App:**  
> Console → Voice → TwiML Apps → Create → set Voice Request URL to `https://YOUR_DOMAIN/voice` (you can update this later)

### Database

| Variable | Description | Where to find it |
|----------|-------------|-----------------|
| `DATABASE_URL` | PostgreSQL connection string | [Neon](https://neon.tech): New project → Dashboard → Connection string (select **pooled** + `?sslmode=require`) |

> Titan auto-creates all required tables on first start — no migration scripts needed.

### App Auth

| Variable | Description | Example |
|----------|-------------|---------|
| `APP_USERNAME` | Login username for the app | `admin` |
| `APP_PASSWORD` | Login password — use a strong password | `MyStr0ngP@ssword!` |
| `JWT_SECRET` | Secret for signing JWT sessions — use a long random string | Generate: `openssl rand -base64 48` |

### Web Push Notifications (for iOS missed-call alerts)

| Variable | Description | How to get it |
|----------|-------------|--------------|
| `VAPID_PUBLIC_KEY` | VAPID public key | Run: `npx web-push generate-vapid-keys` |
| `VAPID_PRIVATE_KEY` | VAPID private key | Generated alongside public key above |
| `VAPID_MAILTO` | Contact email for push service | `mailto:you@example.com` |

> Generate VAPID keys locally. Never commit the private key; only the public key is sent to the browser:
> ```bash
> npx web-push generate-vapid-keys
> ```

---

## 🏗️ Architecture

```
Browser / iPhone PWA
       │  WebRTC (via Twilio Voice SDK)
       │
       ▼
  Twilio Cloud ◄──── /voice/incoming webhook ──── Your Server (Node/Express)
       │                                                    │
       │  JWT-protected API (/titan-api/*)                  │
       └─────────────────────────────────────────►  PostgreSQL (Neon)
                                                            │
                                                   push_subscriptions
                                                   call_logs
                                                   contacts
```

**Key design decisions:**
- **No SIP exposure** — all voice traffic goes through Twilio's WebRTC gateway. Your server only exposes HTTPS.
- **Single process** — Express serves both the API and the React production build. No separate frontend server needed.
- **Allowlist middleware** — only explicitly defined paths are reachable; everything else returns 404. This blocks common scanner paths (`.env`, `wp-admin`, `phpmyadmin`, etc.).
- **JWT auth** — all API routes are protected. Twilio webhooks (`/voice/*`) are the only unauthenticated endpoints — secured by Twilio's own webhook validation.

---

## 🌐 Deploy

Titan is designed to run on any Linux VPS behind nginx. A sample nginx config is included:

```bash
sudo cp nginx-titan.conf /etc/nginx/sites-available/YOUR_DOMAIN
sudo ln -s /etc/nginx/sites-available/YOUR_DOMAIN /etc/nginx/sites-enabled/
sudo certbot --nginx -d YOUR_DOMAIN
sudo nginx -t && sudo systemctl reload nginx
```

See [`nginx-titan.conf`](nginx-titan.conf) for the full configuration with comments.

### Running with PM2 (recommended for production)

```bash
npm install -g pm2
pm2 start server/index.js --name titan
pm2 save
pm2 startup
```

---

## 🔐 Security Notes

- ✅ **`.env` is gitignored** — your secrets never leave your machine
- ✅ **No SIP ports** — zero attack surface from SIP scanners (the FreePBX problem)
- ✅ **Allowlist middleware** — unknown paths return 404, not application errors
- ✅ **JWT sessions** — short-lived tokens, no persistent sessions stored server-side
- ✅ **All API routes require auth** — Twilio webhooks are the only unauthenticated routes
- ⚠️ **Use a strong `APP_PASSWORD`** — this is your only login credential
- ⚠️ **Rotate `JWT_SECRET` if compromised** — all active sessions will be invalidated
- ⚠️ **Keep Twilio API Secret private** — it has full API access to your Twilio account

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Twilio Voice SDK v2 |
| Backend | Node.js, Express |
| Database | PostgreSQL (via `pg`) |
| Voice | Twilio Programmable Voice (WebRTC) |
| SMS | Twilio Messaging API |
| Push Notifications | Web Push (VAPID) |
| Deployment | nginx + Certbot (SSL) |

---

## 📄 License

MIT — free to use, modify, and self-host.

---

<div align="center">
  Built with ❤️ by <a href="https://agentox.ai">AgentoxAI</a>
  <br/>
  <img src="public/agentox-fav.png" width="32" />
</div>
