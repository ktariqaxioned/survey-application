# Phase 6 — Essential Admin experience

## Admin entry points

- Payload Admin: `/admin`. KTL collections are grouped under **KTL governance**, **KTL setup**, **KTL scoring**, and **KTL records**. Existing Payload collection screens handle the routine record editing workflows.
- Scoring workspace: `/ktl-admin/scoring`, linked as **KTL setup** in the signed-in Admin navigation. This custom screen handles threshold/mapping/minimum edits, recalculation impact, version creation, and restore.

Both the custom page and its server actions verify the authenticated user's Admin role. Payload collection and field access remains enforced on REST/Local API operations. Direct create/update/delete access to scoring-rule versions is blocked; version creation is performed only by the Admin-checked server action. Question mapping fields are read-only in the generic editor and editable through the versioned scoring workspace.

## Implemented PDF Admin requirements

| PDF area | Status | Prototype behavior |
| --- | --- | --- |
| A1 / AD-01–23: users and assignments | Implemented for prototype | Payload Users screen edits one of Country, Regional, Global, or Admin; market/region assignments; active state; and last sign-in. Server hooks require assignments for Country/Regional users, check assigned records are active, clear incompatible scope assignments on role changes, and prevent removal/deactivation of the final Admin. Existing password registration remains for the survey app; Microsoft SSO and Admin-only directory provisioning are outside this phase. |
| A2: regions and markets | Implemented | Payload screens edit region/market names, active state, and market-to-region relation. Existing access queries resolve regional markets through the current region assignment, so market reassignment changes scope. In-use regions/markets cannot be deleted. |
| A3: reference lists | Implemented | Specialty and separate competitor/Ax/Cx/Rx vocabularies are editable. Referenced items cannot be deleted; deactivate them instead. |
| A4: questions and answer levels | Implemented | Payload question screen edits code/title/description/help/section/order and five answer-level descriptions. Questions cannot be created/deleted in the Admin UI because the prototype uses the fixed P01–P30 question set. |
| A5: score mapping | Implemented | Custom scoring workspace edits Influence/Advocacy/Readiness group, one archetype, domain applicability, reverse scoring, active/required state, and per-tier question minimums. Each mapping is saved with its rule version. |
| A6: action thresholds and rule versions | Implemented | Whole-number thresholds are bounded by the configured score maxima. Before save/restore, the Admin sees the number of current non-archived submitted profiles affected. Save creates a new immutable version and recalculates that many current results. A restore creates a new version and never rewrites earlier submissions. A stale impact count blocks save and asks the Admin to refresh. |
| A7: minimums and readiness values | Implemented in part | Per-question tier minimums accept whole values 0–4 or blank/N/A. Readiness next-stage values are versioned and bounded by the applicable maximum. Aggregate score and archetype baselines continue to derive from question minimums. Separate editable pathway copy and a dual LMT/LME + APEX ASCENT admin comparison are not included. |
| A8: archetypes and activities | Implemented | Six fixed archetype keys have editable labels/descriptions; activities can be added, edited, and deactivated with archetype/domain tags. Descriptions and action copy flow into dashboard/Map/print output. |
| A9: action texts | Implemented | Four fixed action keys have editable labels and descriptions. The underlying quadrant assignment remains governed by the versioned Influence/Advocacy thresholds. |
| A11: audit log | Implemented in part | Payload Admin exposes an immutable audit collection for read-only inspection and its indexed type, operation, record ID, actor, and date fields. It stores before/after record snapshots. A dedicated KTL/date/user/change-type search screen and per-field before/after event rows are not included. |

## Scoring workflow and data guarantees

The scoring workspace stores a complete per-question scoring snapshot on each rule version: applicability, active/required state, score group, archetype, reverse-score flag, and tier minimums. The scoring engine uses that snapshot, so newer mapping edits do not change the meaning of earlier rule versions. Current KTL result recalculation updates the KTL's current result only; immutable submission snapshots and the rule version originally used at submission remain intact.

A version with no prior question snapshot can still be restored as a new version of its thresholds. For such legacy versions, the UI labels the operation **Restore thresholds as new version** and keeps the current question mappings/minimums, because they cannot be reconstructed from the old record.

## Provisional scoring visibility

The workspace prominently labels the current version **Provisional rules** or **Confirmed rules**, shows this state in version history, and starts new seeded/default rule sets as provisional. The Admin can change that state when recording a new version. PDF-derived defaults remain provisional until the business owner confirms them, including thresholds 7/8, Readiness next-stage values, archetype qualification, ASCENT treatment, and question minimums/domain applicability.

## Remaining PDF requirements outside this prototype phase

- Microsoft SSO, Microsoft-tenant email enforcement, directory provisioning, and removal of local-password/public registration are not implemented; preserving existing survey authentication remains necessary for this prototype.
- KTL one-record export, production import, name-confirmed permanent deletion, and a dedicated archive/restore workflow are not implemented. Admin can edit KTL records and set the archive flag in Payload Admin; deletion is still the generic Payload operation.
- Dedicated field-level audit events and advanced audit filters are not implemented.
- Independent pathway-text administration, dual-baseline ASCENT review, score workshops, production migration/retention controls, and the PDF's broader release/privacy tasks remain outside this phase.

## Validation

- Thresholds: Influence 0–24; Advocacy 0–20; each whole numbers.
- Readiness next-stage values: whole numbers from 0 through the current applicable Readiness maximum (absolute prototype limit 76).
- Question minimums: whole numbers 0–4 or N/A. Server validation repeats all client checks and rejects missing/duplicate question rows, unknown mappings, and threshold values that exceed achievable scores.
- Only active Admins can load this workspace or invoke save/restore. Payload Admin screen access and collection access are enforced separately.
