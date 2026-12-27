# Video advertising integration

This repository is a static, browser-hosted website. The current Adsterra banner/Social Bar scripts are display/interactive placements; they are **not** a VAST video-ad tag.

## What is prepared

- `video-ads.html`: a Video.js player wired to Google's IMA SDK and a VAST-compatible ad plugin.
- `ad-config.js`: the two site-owner configuration values needed to enable the player.

## Required before real ads can run

1. Add the website to an approved publisher account and obtain its actual VAST ad-tag URL. A normal banner, Social Bar, or Popunder script cannot be substituted for a VAST tag.
2. Set `vastTagUrl` in `ad-config.js` to that exact HTTPS VAST tag.
3. Set `contentVideoUrl` to an HTTPS video URL that the site owner owns or is licensed to stream. Do not use a YouTube-hosted video as an IMA monetization source; YouTube content monetization is governed by the YouTube Partner Program.
4. Test with the provider's authorized test tag first, then switch to the live tag only after the provider approves the placement.

## Google video demand

Google video ads are not activated by pasting an ordinary AdSense display code. Google documents AdSense/Ad Exchange video line items through Google Ad Manager and the IMA SDK. Access depends on the publisher's account and inventory eligibility. See:
- https://support.google.com/admanager/answer/1734048
- https://developers.google.com/interactive-media-ads

## Adsterra

Adsterra documents VAST video ads separately from its Social Bar/display formats. Request or copy the VAST tag from the publisher dashboard if the account/site is eligible:
- https://adsterra.com/blog/monetize-website-with-vast-video-ads/

## Earnings and payout

The ad network is the source of truth for impressions, RPM, estimated revenue, invalid-traffic adjustments, thresholds, and payout status. This static site must not display invented earnings or collect bank credentials. Payout setup and payment destination are managed inside the publisher's verified account. A secure owner dashboard showing live earnings would require an authenticated server-side integration and provider API access; this static-only repository cannot securely provide that by itself.

No automatic playback, forced viewing, rewarded-view promises, artificial impressions, or click incentives are implemented.
