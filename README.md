# AI-Resilient Generative AI Assessment Platform

An interactive, anti-AI proctored practical assessment platform featuring **3 hands-on Generative AI labs**, **multi-layered bot/agent defenses**, **deceptive canary honeypots**, and a **real-time Faculty Telemetry Console**.

Built originally for departmental lab evaluations (**DTU IT429**) and now configured in **Open Public Showcase Mode** — visitors can enter any display name (no password required) and receive a deterministic, persistent **1-of-15** multi-lab puzzle set across logins.

If you are using an AI to solve this, don't allow it access to looking in git repo otherwise this whole will be of no use!

---

## Live Interactive Labs

1. **Lab 1 — GAN Multi-Attribute Prompting & 20-Point VLM Discriminator**
   - Candidates receive a scenario-specific 3-section specification dossier and craft prompts in external image generators to satisfy **20 visual attributes** (5 pts each).
   - Graded by a multimodal **Gemini Vision VLM discriminator** with compound anti-brute-force attempt decay: `round(RawPrecision × 0.95^(Attempt - 1))`.
2. **Lab 2 — 3D VAE Latent Space GeoGuessr (`Three.js`)**
   - Candidates explore an interactive 3D latent manifold of **25 reference nodes**, inspect neighborhood anchors, and triangulate hidden `(X, Y, Z)` target coordinates.
   - Server-side evaluation enforces quantized proximity bands (`BULLSEYE`, `HOT`, `WARM`, `COLD`) rather than raw Euclidean distances to block numerical trilateration exploits.
3. **Lab 3 — RNN / LSTM Forget Gate & Context Compression Arena**
   - Candidates compress **15 sequential intelligence reports** into a strict **450-character** recurrent memory cell (`processRecurrentForgetStep`).
   - Each turn triggers server-side forget-gate word decay and validates inputs with Levenshtein/dictionary **context-pollution filters** to block gibberish and buffer-stuffing scripts.

---

## Multi-Layered Anti-AI & Anti-Bot Defenses

* **Physical Human & Browser Verification**
  * **Live Webcam Biometric Liveness:** Multi-frame temporal challenge validation, JPEG binary structural/entropy inspection (rejecting synthetic/virtual cameras), and Gemini Vision face verification.
  * **WebCrypto Proof-of-Execution:** Browser-computed `SHA-256` execution proofs (`window.crypto.subtle`) paired with `sec-fetch` and User-Agent filtering to reject `curl`, Python scrapers, and headless browsers (`Playwright`, `Puppeteer`, `Selenium`, `Cursor`, `Antigravity`).
  * **HMAC DOM Behavioral Entropy:** Client cursor trajectory, curvature sum, click count, and keydown cadence signed with 90-second anti-replay nonces.
* **Anti-Collusion & Network Locking**
  * **Hardware + IP Binding:** Deterministic GPU WebGL/Canvas hardware fingerprinting locks each session to **1 device and 1 network IP**, blocking device switching and multi-user collusion on the same machine/Wi-Fi.
  * **Automated Scanner Lockouts:** Repeated failed probes or API bursts trigger automatic **15-minute IP bans**.
  * **Optional Geo-Fencing:** Configurable region enforcement via `ENFORCE_INDIA_ONLY`.
* **Deceptive Canary Honeypots & Delayed Masked Grading**
  * **Steganographic & Prompt Tripwires (Lab 1):** Combines visual Moiré grids, spatial-frequency ViT decoys, identity decoy overlays, polite-AI prompt traps, and zero-pixel hidden DOM instructions caught automatically by the VLM auditor.
  * **Dynamic Latent Coordinate Traps (Lab 2):** Exposes per-session Euclidean-bounded fake calibration anchors to DOM scrapers.
  * **Stealth Provisional Scoring:** Automated solvers receive **simulated `100/100` responses** during intermediate labs so agents exit thinking they succeeded, while violations and cumulative `-5` penalties are revealed only after all 3 labs conclude.

---

## Resilient Cloud Architecture & Admin Console

* **Multi-Key Gemini Failover Pool:** Round-robin load balancing across configured Gemini keys with automatic **60-second circuit-breaker cooldowns** on `429`/`403` rate limits (`lib/geminiKeyPool.server.ts`).
* **Upstash Redis + In-Memory Fallback:** Distributed state persistence with lightweight summary caching, circuit-breaker protection, and automatic in-memory fallback (`lib/storage.ts`).
* **Admin Telemetry Console (`/admin`):** Live leaderboard ranking, identity/artwork audit galleries, AI-incident forensic breakdowns, error logs, device/IP lock clearing, and a live **Lock / Unlock Portal** toggle (`dtu:exam_locked`).

---

## Tech Stack

* **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Three.js, Lucide Icons
* **Backend & AI:** Next.js Serverless API Routes, Gemini Vision / Flash VLM Pool
* **Storage & Security:** Upstash Redis, WebCrypto API, HMAC-SHA256 Session & Attestation Tokens, FingerprintJS

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (never commit `.env.local`) and fill in your credentials:
   ```env
   GEMINI_API_KEYS=your_key_1,your_key_2
   UPSTASH_REDIS_REST_URL=https://your-db.upstash.io
   UPSTASH_REDIS_REST_TOKEN=your_upstash_token
   ```
   Optional variables:
   - `ADMIN_KEY`: Passkey for `/admin`
   - `ADMIN_ACTION_PASSCODE`: Secondary passcode for destructive admin actions (lock clearing / purge)
   - `ENFORCE_INDIA_ONLY`: Set to `"true"` to enable India-only IP geo-fencing

3. **Run the dev server:**
   ```bash
   npm run dev
   ```
   - **Participant Portal:** `http://localhost:3000`
   - **Admin Telemetry Console:** `http://localhost:3000/admin`

---

## License

**Copyright © 2026 Yatharth Sachdeva. All Rights Reserved.**

This repository is made public strictly for **portfolio viewing and technical evaluation**. No license is granted to copy, modify, redistribute, or deploy this codebase without prior written permission. See [`LICENSE`](./LICENSE) for full terms.
