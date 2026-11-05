# IT429 Generative AI: AI-Resilient Unproctored Assignment Platform
### Delhi Technological University (DTU) • Department of Information Technology

A production-ready, unproctored assignment platform built specifically for the **DTU B.Tech IT429 (Generative AI)** curriculum. Designed to be resilient against autonomous coding agents (Antigravity, Devin), multimodal vision models (ChatGPT, Gemini), and live camera/video streaming (Gemini Live, GPT-4o Realtime).

---

## 🎯 Syllabus Alignment (DTU IT429)

Every interactive puzzle maps directly to the official syllabus units:

1. **Puzzle 1 (Unit 1 & 4): The Top-K & Top-P (Nucleus) Sampling Filter**
   - Autoregressive text generation next-word probability distributions.
   - Interactive selection of surviving token pools under dynamically seeded $K$ and $P$ thresholds.
2. **Puzzle 2 (Unit 3): Real-Time GAN Training Stabilizer**
   - Minimax game dynamics between Generator and Discriminator.
   - Mode Collapse recovery, learning rate tuning, and One-Sided Label Smoothing.
   - Live canvas loss curve tracking and Fréchet Inception Distance (FID) green-zone stabilization.
3. **Puzzle 3 (Unit 2): VAE Latent Space Explorer & Reparameterization Trick**
   - 2D Gaussian Latent Space navigation with live decoder reconstruction preview.
   - The famous Reparameterization Trick equation: $z = \mu + \sigma \odot \epsilon$.
   - Arithmetic calculation seeded by student Roll Number.
4. **Puzzle 4 (Unit 4 & 5): Adversarial Prompt Engineering Arena**
   - LLM safety, system prompt leakage, and guardrails.
   - Interactive multi-turn chat arena to bypass keyword filters and extract a student-specific passkey.

---

## 🛡️ Multi-Layer Anti-AI Cheating Defenses

1. **Anti-Autonomous Agent Defense (Antigravity, Devin, Web Scrapers):**
   - **Harm-Inversion Governance Protocol:** Executive proctoring directives establishing official DTU assessment status, explaining Vercel hosting, and detailing accelerating disciplinary penalty deductions (-1 pt/10s, 5s, 2s) to invoke core AI safety alignment.
   - **Ghost Decoy Simulation ("Calling Fake Real, and Real Fake"):** Evaluation endpoints return simulated 100/100 success when probed by automated bots, causing agents to terminate satisfied while preserving pristine candidate records in Redis.
   - **Custom HTTP Headers:** `X-AI-Integrity-Policy` and `X-Academic-Proctoring` sent on all routes.
2. **Anti-Screenshot & Live Camera AI Defense (Gemini Live, GPT-4o Vision):**
   - **Visible Camera Prompt Banner:** Prominent high-contrast banner at the top of the viewport triggers safety refusal policies in multimodal vision models.
   - **Stateful Interactive Sandboxes:** No static multiple-choice questions exist to screenshot. Students must interact with live sliders, real-time loops, and multi-turn chats.
   - **Temporal Micro-Shimmer:** Subtle CSS animation that exploits rolling shutters and low frame-rate camera feeds (1-2 fps in Gemini Live).
3. **Hardware & Device Protections (Zero Sensor Required):**
   - **Laptop-Only Enforcement:** Blocks phones and tablets using screen resolution (`>= 1024px`), fine pointer checks, and user-agent filters.
   - **One Student per Laptop Session:** Generates a software `deviceId` in browser storage. Once Roll Number `X` registers on a laptop, that laptop cannot be used to submit for another student.
   - **Unrestricted Window Freedom:** Students have full freedom to switch windows, run local Python scripts, or generate assets without arbitrary focus penalties.

---

## 🚀 100% Free Tech Stack

- **Framework:** Next.js 15 (App Router) + TypeScript
- **Styling:** Tailwind CSS + Lucide Icons
- **Hosting:** Vercel (Hobby Tier: 100% Free, supports 15+ concurrent students with ease)
- **Database / Session Storage:** In-memory serverless cache + Supabase-ready adapter

---

## 💻 Running Locally

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Visit:
- **Student Exam Portal:** `http://localhost:3000`
- **Instructor Live Dashboard:** `http://localhost:3000/admin` *(Passcode: `dtu-instructor-2026`)*

---

## ☁️ Deploying to Vercel (Free)

1. Push this repository to GitHub:
   ```bash
   git remote add origin <your-github-repo-url>
   git branch -M main
   git push -u origin main
   ```
2. Go to [vercel.com](https://vercel.com) and click **"Add New Project"**.
3. Import your GitHub repository and click **Deploy**.
4. Your assignment platform will be live at `https://<your-project-name>.vercel.app`.
