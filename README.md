# guroo-email-to-discord

Cloudflare Email Routing worker that receives inbound emails for `contact@guroo.tech`, extracts clean plain-text bodies, and posts formatted embeds to a Discord channel via webhook.

## Quick Links
- **Setup & Runbook:** [docs/cloudflare-email-to-discord-setup.md](./docs/cloudflare-email-to-discord-setup.md)
- **Worker Code:** [src/index.js](./src/index.js)
- **Wrangler Config:** [wrangler.jsonc](./wrangler.jsonc)
- **Architecture Diagram:** [assets/guroo-email-routing-flow.png](./assets/guroo-email-routing-flow.png) (add your exported PNG here if not already present)

## Operational Summary
- **Inbound:** `contact@guroo.tech` → Cloudflare Email Routing → `guroo-email-to-discord` → Discord Webhook Embed (optional `message.forward()` to `root.edu.agents@gmail.com`).
- **Secrets Required:** `DISCORD_WEBHOOK_URL` (stored as an encrypted Production secret in Cloudflare Workers; never committed to Git).
- **Outbound Replies:** Manual replies are sent from `root.edu.agents@gmail.com` unless a domain-authenticated SMTP relay is configured.
