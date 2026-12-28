# Cloudflare Email Routing → Worker → Discord (with Optional Gmail Forwarding)

Runbook for **`contact@guroo.tech`** on the **`guroo.tech`** zone in Cloudflare Email Routing, backed by the **`guroo-email-to-discord`** Worker.

## Architecture & Workflow Diagram

```text
  Sender (e.g., deepak@biswas-ai.com / deepak.biswas19@gmail.com)
         │
         ▼
  contact@guroo.tech  (Cloudflare Email Routing MX / SPF / DKIM)
         │
         ├──► Worker: guroo-email-to-discord (email() handler)
         │       ├── Parses headers + extracts plain-text / multipart body
         │       ├── POSTs Discord embed ──► Discord Channel Webhook
         │       └── Optional: message.forward() ──► root.edu.agents@gmail.com
         │
         └── Outbound replies (current reality):
                 Replies are sent manually from root.edu.agents@gmail.com
                 (smtp.gmail.com cannot authenticate contact@guroo.tech as a
                 standalone SMTP sender without an external domain-verified relay).
```

> **Note on "Acknowledge" buttons:** Standard Discord webhook `POST` payloads do not support interactive buttons. Use reactions for zero-infra triage, or upgrade to a Discord Bot + Interactions endpoint later.

## Present Setup (Verified)
- **Domain & Routing:** `guroo.tech` Routing rules route `contact@guroo.tech` → `guroo-email-to-discord` (**Active**); Catch-all is **Drop**.
- **Worker Secret:** `DISCORD_WEBHOOK_URL` is stored as an encrypted Production secret in Cloudflare Workers (never commit webhook URLs to Git).
- **Observability:** Workers Logs are enabled (`100%` sampling). Earlier `404` / `Handler does not export a fetch() function.` errors came from HTTP/browser hits to `guroo-email-to-discord.root-edu-agents.workers.dev`, not email routing.

## Setup Steps (From Scratch / Recreation)
1. Create a Discord Webhook in **Server Settings → Integrations → Webhooks → New Webhook**.
2. Enable Cloudflare Email Routing for `guroo.tech` and verify destination addresses (such as `root.edu.agents@gmail.com`).
3. Create the Worker **`guroo-email-to-discord`** starting from Hello World.
4. Add `DISCORD_WEBHOOK_URL` as a Production secret under **Settings → Variables and Secrets**.
5. Deploy `src/index.js` with the `email()` handler.
6. Set the routing rule for `contact@guroo.tech` to **Send to a Worker** → `guroo-email-to-discord`.
7. Send a test email to `contact@guroo.tech` and confirm the Discord embed renders cleanly without MIME boundaries.

## Upload to Git
```bash
git init
git add .
git commit -m "feat: add guroo-email-to-discord worker and runbook"
git branch -M main
git remote add origin <YOUR_GIT_REMOTE_URL>
git push -u origin main
```
