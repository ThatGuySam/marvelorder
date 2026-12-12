# Timeline revision · Dec 12

Starting from 7a2304e on preview/stellar-rail. Separate work on scheduled sync, motion and creator exports. Coordinator owns catalog enrichment, Astro, panels, integration and verification. Keep production untouched.

Before deployment, verify catalog survival during failed updates, named routes and reloads, default placement, touch and zoom recovery, overview frame times, detail navigation, search and watermarked downloads. Review final candidate independently. Provision only a dedicated preview KV for scheduled release observations.

Provisioned the preview-only KV namespace. Astro phase, title and catalog endpoints plus mobile sheets and editorial release notes added. Firefox baseline at 1486 × 952 on this shared machine had 10 and 11 callbacks in 1.2 s on opening overview. Next integrate the scheduled Worker and repeat browser verification.
