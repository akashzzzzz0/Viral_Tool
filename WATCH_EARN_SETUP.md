# Watch & Earn — Phase 1 setup

This phase adds a real video catalogue API, playback session tracking, a D1 schema, and an owner-only catalogue/metrics panel. It deliberately does **not** create cash balances, promise rewards, simulate ad impressions, or count ad clicks. A completed playback record is only a site-side view signal, not proof of a valid advertising impression.

## Cloudflare Pages setup (required once)
1. In Cloudflare Dashboard, create a D1 database named `watch-earn-db`.
2. Run `migrations/0001_watch_earn.sql` in that D1 database.
3. In the Pages project, add a D1 binding named **DB** pointing to that database.
4. Add a Pages secret named **OWNER_ADMIN_TOKEN** with a long random value. Do not put this value in GitHub or browser code.
5. Redeploy the Pages project. The public page is `/watch-earn.html`; the owner panel is `/watch-earn-admin.html`.

## Add videos
Open the owner panel, enter the secret token for that session, and add an HTTPS MP4/WebM URL that you own or are licensed to distribute. The browser streams directly from that host. Use the Publish/Unpublish control to temporarily hide or restore a video. Never add scraped, pirated, or unlicensed media.

## Current boundaries
- Visitor sessions are anonymous in this phase; there is no account system yet.
- Heartbeats require visible, actively playing media and plausible forward playback progress. Short videos use a completion threshold capped at their full duration. This raises the bar for abuse but is not perfect anti-fraud.
- Verified views are analytics only. No points convert to money, no withdrawal is enabled, and no advertising revenue is estimated here.
- Any future cash-reward feature must first verify the ad network's written permission for incentivized traffic, comply with local law and age requirements, and use a secure account/payout provider. Do not reward ad clicks or force ad viewing.
- For safety, do not collect identity documents, bank details, or sensitive personal information in this static phase.
