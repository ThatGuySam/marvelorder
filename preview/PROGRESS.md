# Timeline revision · Dec 12

Starting from 7a2304e on preview/stellar-rail. Separate work on scheduled sync, motion and creator exports. Coordinator owns catalog enrichment, Astro, panels, integration and verification. Keep production untouched.

Before deployment, verify catalog survival during failed updates, named routes and reloads, default placement, touch and zoom recovery, overview frame times, detail navigation, search and watermarked downloads. Review final candidate independently. Provision only a dedicated preview KV for scheduled release observations.

Provisioned the preview-only KV namespace. Astro phase, title and catalog endpoints plus mobile sheets and editorial release notes added. Firefox baseline at 1486 × 952 on this shared machine had 10 and 11 callbacks in 1.2 s on opening overview. Next integrate the scheduled Worker and repeat browser verification.

Sol through Codex handled sync, rail motion and creator research/exports in three scoped jobs. Integrated a packed logo sheet, preview Worker and daily cron. Captured public source test found 42 films and 34 series. Two simulated days preserved all 217 entries. Nine sync tests passed including simulated AI repair. Discovery covers MCU films and series premieres only.

Local Firefox overview at 1486 × 952 with the packed sheet delivered 49 then 56 callbacks over 1.2 s (one then zero gaps over 50 ms). Chromium exercised phase reload, search, detail reload, portrait, zoom, reset and both downloads. WebKit could not start due to missing libicudata.so.74. A real iPhone check remains open.

Pending independent acceptance, deploy the reviewed preview only with the scheduled trigger, AI and dedicated KV bindings. Then check HTML, live catalog, phase reloads, a title and both exports.

The local workerd scheduled invocation caught an unsupported redirect option. Switched to manual handling with rejection of non-success responses. q8831 passed HTML, sitemap, JSON, matching asset bytes and real-source scheduled refresh in local workerd, publishing the first observation to local test storage. q8832 passed all ten tests including the new redirect check. Repeat independent review before deploying.
