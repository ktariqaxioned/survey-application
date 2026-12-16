# Phase 2 data model and development seed

The KTL model is registered alongside the existing survey collections. No KTL front-end routes or Microsoft SSO are included in this phase.

## Collections

| Collection                   | Purpose                                                                                                                                                                                                       |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `users`                      | Adds Country, Regional, Global and Admin roles; assigned markets/regions, active state and last sign-in. Legacy `user` remains for existing survey registration and survey tests, with no KTL access.         |
| `ktl-regions`, `ktl-markets` | Admin-managed region and market hierarchy. A market belongs to one region. In-use records must be deactivated instead of deleted.                                                                             |
| `ktl-reference-lists`        | Specialty and the four product vocabularies (`competitor`, `ax`, `cx`, `rx`).                                                                                                                                 |
| `ktl-questions`              | Question wording, five level texts, domain, section/order, required/active state, score group, archetype, reverse switch, and per-tier question minimums.                                                     |
| `ktl-scoring-rules`          | Versioned, append-only action thresholds and Readiness next-stage values. A scoring-related question change creates a new version; a wording edit refreshes current result text without changing the version. |
| `ktls`                       | Seven identity fields, archived flag, profile status and one pointer to the current submitted profile/result.                                                                                                 |
| `ktl-profile-drafts`         | At most one shared draft per KTL (`ktl` is unique), with an editor lock and optional answers/products.                                                                                                        |
| `ktl-submissions`            | Append-only dated answer and product snapshots, submitter, rule version, and calculated result. Answer snapshots retain question code/title and selected level text.                                          |
| `ktl-audit-events`           | Append-only before/after change log. User credential fields are removed from snapshots.                                                                                                                       |

## Access and lifecycle decisions

- Country users are restricted to assigned market IDs; Regional users to markets in assigned regions; Global users and Admins to all markets. The same row constraint applies to KTLs, drafts and submissions. Non-Admins cannot read archived KTLs or their profiles. Market changes sync the scope field on drafts and submissions so existing direct links and API reads follow the KTL's current market immediately.
- Hooks check the target KTL/market on create and mutation, overwrite client-supplied market/editor/submitter/result fields, prevent a non-Admin market move, and reject edits to another user's draft. Submission update/delete is denied; a trusted internal context is reserved for market-scope sync or privacy purge. The audit log is immutable even through normal Local API override.
- Submission calculates current scores and clears the draft. An Admin rule/question change re-scores each KTL's **current result** without changing past submission snapshots. Domain/tier edits re-score that KTL. Newly required but unanswered questions count zero in recalculation and mark `needs-update`.
- KTL roles are added to Payload authentication. A deactivated account is denied on login and when loading an existing frontend session. The existing password survey login and public registration remain to avoid breaking survey behavior; replacing them with Microsoft SSO is a later migration.
- Any future server-side Local API call on behalf of a user must pass `user` and `overrideAccess: false`; Payload's default Local API access bypass would otherwise skip these collection rules.

## Development seed

With local Postgres and `.env` configured, run:

```sh
pnpm seed:ktl:dev
```

The command is development-only and repeatable. It creates missing synthetic records: an Admin, two regions/markets, the six playbook specialties, four synthetic product items, P01–P30 with Appendix D question minimums, provisional rule v1 (Influence 7, Advocacy 8), and seven fictional KTLs. The KTLs cover Not started, Draft, Submitted and Needs update; Activate, Engage, Develop and Monitor; GAIN and SKIN question applicability; multiple archetypes; and a P21 level-4 flag. The seed uses `.test` email addresses, a random unprinted password and no real personal data. Its shortened answer-level wording is **development fixture text**, not approved Galderma copy; replace it with the full signed-off Appendix A language before production.

## Provisional decisions and later work

The PDF's draft defaults remain provisional: fixed action thresholds 7/8 (OI-09), tier baseline qualification (OI-10), ASCENT treatment and Readiness next-stage values (OI-11), P25–P27 domain applicability (OI-13), P21 counted as selected and level-4 flagged (OI-14), and calculated LMT/LME Influence 11 / Combined 23 instead of the Excel's 6 / 18 (OI-27). The scoring code currently uses LMT/LME as ASCENT's primary baseline; the dashboard's required dual LMT/LME and APEX display is for the UI phase. The seed does not include ASCENT examples.

The essential Admin workspace and results/exploration screens are now documented in [Phase 5](phase-5.md) and [Phase 6](phase-6.md). Microsoft SSO, privacy export/purge, one-off production import, and remaining Admin gaps are still future work. The seed is a development fixture, not an import tool. Existing survey routes and collections are unchanged.
