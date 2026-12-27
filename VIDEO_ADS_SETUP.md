# Video advertising integration

## What is now in the website

- `video-ads.html`: a Video.js player integrated with Google's IMA SDK for publisher-authorized VAST video ads.
- `ad-config.js`: the owner-controlled VAST tag and licensed video URL settings.
- `index.html`: a Video Player card links to the new page.

The player remains safely disabled until both HTTPS URLs are configured. No demo revenue, fake impressions, autoplay, forced viewing, or rewarded-view promises are added.

## Provider research

- **HilltopAds** publicly lists Video VAST as a publisher ad format and advertises weekly payouts with a $20 threshold. Confirm accepted payment methods, country eligibility, and the exact payout options in the publisher account before relying on it: https://hilltopads.com/publishers
- **Adsterra** publicly lists Pakistan (PKR) among supported local-currency bank-transfer countries and describes publisher payout methods. This confirms a Pakistan payout route is advertised, but the current public evidence reviewed here does not establish that every Adsterra publisher account receives a VAST video tag. Do not paste a banner/Social Bar/Popunder script into the VAST field: https://adsterra.com/blog/payouts-in-local-currency/

These are provider options, not an assertion that an account has been approved or that a specific VAST tag has been issued.

## Required publisher-side activation

A real VAST tag is account-specific and is generated only after the publisher network accepts the site and enables the relevant format. The website owner must use a valid publisher account and follow the provider's age, identity, tax, and payment requirements. Never share passwords, identity documents, bank details, or private account tokens in source code or chat.

Once an approved VAST tag and a licensed video URL are available, set them in `ad-config.js`:

- `vastTagUrl`: the exact HTTPS VAST tag URL supplied by the publisher network.
- `contentVideoUrl`: an HTTPS video URL owned by the site owner or licensed for use.
- `contentVideoType`: the matching MIME type, normally `video/mp4`.

Google's IMA SDK documentation: https://developers.google.com/interactive-media-ads

Google Ad Manager video inventory setup and eligibility are separate from ordinary AdSense display ads:
- https://support.google.com/admanager/answer/1734048
- https://support.google.com/admanager/answer/1406467

## Earnings and payout

The ad network's publisher dashboard is the source of truth for valid impressions, RPM/eCPM, estimated revenue, invalid-traffic adjustments, minimum thresholds, and payout status. The static website does not fabricate earnings or collect payment credentials. A live owner earnings dashboard would require a secure authenticated backend and an official provider reporting API; do not expose private API keys in browser JavaScript.
