# Keep small trailer previews in the current cache for now

The 12 December inventory covered all 176 trailer IDs. KV held 117 MP4s and 59 animated WebPs with no expiry, totaling 45,976,216 bytes. The 165 prepared MP4s plus 11 remaining WebPs would occupy 50,390,247 bytes. That is about 5% of the included 1 GB before other KV usage. Coverage counts objects. It does not measure traffic or cache hit rate.

[Workers KV](https://developers.cloudflare.com/kv/platform/pricing/) includes 1 GB. Paid overage is $0.50 per GB-month. The paid plan includes 10 million reads per month and charges $0.50 per additional million. [R2 Standard](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-months across the account. Check current pricing and billing-unit rounding before migration. Egress is free on R2. Worker request and CPU charges can apply to either design.

At the measured average of about 286 KB, 10,000 objects would need about 2.86 GB. With all included storage available that would add about $0.93 per month for paid KV storage alone, or zero storage overage in R2 Standard. Actual costs depend on other usage, reads and writes. This is a scenario, not a bill.

## Decision points

- Preserve current files and cached fallbacks. The [motion handler](../../preview/motion.js) checks KV first, then tries bundled MP4 upgrades for cached WebPs. A KV error can currently prevent asset delivery. Add a tested asset fallback before making this a single point of failure for a larger collection.
- Review storage when total KV reaches 800 MB, or earlier if seeking, larger assets or independent retention become important. This is a proposed warning threshold. Recheck account-wide operation counts too.
- For a larger collection use versioned objects in R2 Standard with catalog metadata in KV. Compare hashes and content types for every key before changing reads. Keep a rollback path and avoid deleting current media during cutover.
