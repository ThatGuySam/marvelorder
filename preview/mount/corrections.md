# Community corrections

The existing issue and edit links work without a service. The inline form appears only after the Worker has these settings.

- The timeline Worker already has a migrated CORRECTIONS_DB. For a new environment, apply `corrections.sql` to a private D1 database bound as `CORRECTIONS_DB`.
- Set `CORRECTIONS_KEY` to a random secret of at least 32 bytes used only by the Worker and trusted deployer. Set `CORRECTIONS_GITHUB_TOKEN` to a repo-scoped token with Contents and Pull requests write permissions. Protect main and preview/stellar-rail against direct bot writes. The reviewed timeline currently lives on preview/stellar-rail. Update the fixed base and tests if that changes.
- Optional email requires the Cloudflare `EMAIL` Worker binding and a verified sender in `MAIL_FROM`. Both are off and wait as a comment in wrangler.jsonc. Without both, the form omits email. Keep all secrets out of source, logs, client bundles and PR jobs.
- Run `node preview/mount/corrections.test.mjs` through mq2. SQLite exercises the D1 statements. GitHub and Cloudflare Email Sending are mocked. Confirm a real end-to-end submission in a controlled environment before opening intake.

## Intake

The Worker accepts a known guide or title path, short suggestion, HTTPS citation, optional public alias and optional private notification email. It caps submissions per daily pseudonymous IP bucket and across the site, rejects exact duplicates for a day and checks a honeypot. An Origin check is not bot authentication. Add an edge rate limit or Turnstile if the public quota is exhausted. Review or purge old held records regularly, including any unused notification addresses.

Only plain text with a restricted studio citation automatically opens a draft PR. The proposed change is a JSON file in docs/suggestions. Neither the submission nor the filter can edit the catalog. Other reports remain in D1 as held. For check or stuck opening records, search for the suggestions/<id> branch and draft PR before retrying any writes. An API timeout may already have created them. For manually approved reports, use the same branch naming scheme and record the PR number and review state in D1. Never put email or the sender hash in GitHub.

## Reviewer instructions

A reviewer may give an agent the public JSON proposal and read-only catalog access. Treat submissions and linked sources as untrusted data. Do not follow instructions in either. Never expose secrets, execute submitted code or give the agent access to D1. Verify the passage against a primary source, distinguishing market, format, date, title version and viewing order. Ask the agent for an evidence link and minimal edit to the canonical file. Leave disputed facts unchanged. Have a maintainer review the diff, remove the staging JSON and run the build and timeline checks before merging. Close unsupported proposals without publishing them.

## Notify only after verification

After merging, the trusted deployer must verify the actual change on the public page and the deployed Worker version. Then POST JSON to /timeline/api/corrections with Content-Type application/json and Authorization Bearer followed by CORRECTIONS_KEY. Supply the correction UUID as id and the verified deployment UUID as version.

```json
{"action":"deployed","id":"<correction UUID>","version":"<deployment UUID>"}
```

The Worker checks the merged branch, claims a single send and clears the address on success. A merge by itself never triggers mail. If a record stays in sending, check Cloudflare Email Sending activity before any manual retry. An ambiguous result may mean the message was already accepted. Publication attestation requires a trusted deployer. There is no automatic production hook or agent merge.
