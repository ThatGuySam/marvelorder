# Optional account sync

My list and Seen work locally without this service. The account controls stay hidden until the timeline Worker has all four bindings. Only the two sets of catalog keys travel to the service. Signing out keeps the browser's copy. A shared device should clear site data when the next person takes over.

## Provisioning

1. From `preview/mount/account` run `bun install --frozen-lockfile --ignore-scripts` before bundling the Worker. Use Node compatibility in Wrangler.
2. The timeline Worker already has a migrated ACCOUNT_DB. For a fresh environment only, create a dedicated Cloudflare D1 database. Apply `preview/mount/account/0001.sql` to the empty database once using Wrangler D1 execute. Bind the database as `ACCOUNT_DB` in the timeline Worker config. Keep this separate from public contributions.
3. Onboard `notify.marvelorder.com` in [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/). Verify DNS and confirm Workers Paid for public recipients. Then move the `EMAIL` binding and `MAIL_FROM` in ../wrangler.jsonc out of their comment. Wrangler restricts the native EMAIL binding to MAIL_FROM. Keep BETTER_AUTH_SECRET unset in production until delivery tests pass. Generate at least 32 random bytes for that secret and store it through Wrangler. Never put credentials in the client bundle. Only the HTTPS marvelorder.com origin is accepted.
4. Before enabling sign-in publicly, set a sender quota, confirm data retention and deletion procedures for sessions, rate limits, sign-in codes and watch data, and test in two browser profiles with a controlled mailbox. Remove the sender binding to disable the feature without deleting the database.

The [Better Auth email OTP plugin](https://better-auth.com/docs/plugins/email-otp) creates an account on the first successful code check. [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/) delivers a five-minute code. The endpoint accepts only sign-in codes, code verification and sign-out. Never log codes or request bodies.

## Sync behavior

Select Sync now after signing in or editing. The first sync copies a populated library to an empty one. If both have different picks, choose whether to combine them or replace one side. Combining keeps account order and appends local extras. The browser stores the last common snapshot per account. If only one side changed, the next sync applies that change, including removals. If both changed, the user chooses again. A version check prevents a stale write if another device updates between reading and saving.

## Local tests

Run `node preview/mount/account/test.mjs` on Node 24+ using the machine queue. The test exercises real Better Auth against an in-memory SQLite implementation of the D1 methods with outbound email intercepted. It does not provision cloud resources or test a real mailbox. The initial schema came from `schema.mjs`, which regenerates the initial migration against an empty database. For subsequent upgrades add incremental migrations instead of replacing the initial one.
