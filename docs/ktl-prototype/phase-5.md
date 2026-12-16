# Phase 5 — Results and exploration screens

Phase 5 adds the results dashboard, network Map, and print view using the Phase 2 collections and Phase 3 scoring snapshot. It does not add a separate review workflow.

## Routes

| Route | Purpose |
| --- | --- |
| `/ktls/[id]` | Current submitted-result dashboard, with draft-in-progress notice and links to edit, update, Map, and print. |
| `/map` | Combined, client-side filters over accessible, submitted, non-archived KTLs; synchronized quadrant and archetype counts/lists. |
| `/ktls/[id]/print` | A4 portrait print layout for the complete submitted dashboard and question score breakdown. The browser print dialog can save as PDF. |

## Dashboard contents

The dashboard shows identity and profile status, the last submission while an update draft is open, Influence/Advocacy/Readiness/Combined actuals, maxima and minimums, the action quadrant and its thresholds, current-tier fit and unmet minimum reasons, all six archetype scores/maxima/baselines/qualification, question-level archetype points, improvement and strength lists, domain-matched suggested activities, portfolio selections, and an expandable score breakdown with answers and tier minimums. Submission and scoring rule version details are included.

## Map behavior

Filters combine across name, market, domain, tier, archetype, and action. Search highlights matches in both KTL lists; quadrant counts, six archetype counts, and all visible lists derive from the same filtered set. Quadrant lists sort by combined Influence and Advocacy descending. The tier filter is included as a provisional convenience; the PDF notes it as out of scope for MVP (OI-19). Threshold values are read from the latest scoring-rule record.

## Print behavior

The print route checks the authenticated user's KTL market access through Payload before loading the profile or its submission. Print CSS specifies A4 portrait, repeats table headers, avoids splitting ordinary sections and table rows, allows long score tables to span pages, and includes a confidentiality footer, generation date/by, scoring version, submission details, and page counters. The browser controls are hidden when printing.

## Access

All three pages require a KTL-enabled Country, Regional, Global, or Admin user. KTL and submission reads use Payload access functions (`overrideAccess: false`); market scope is therefore applied on direct URLs as well as normal navigation. Map queries also apply the permitted market scope before returning data to the browser. The Map reads only submitted, non-archived KTLs.

## Provisional assumptions carried forward

- Influence and Advocacy action thresholds remain 7 and 8 unless a later versioned rule set changes them.
- ASCENT uses the LMT baseline and compares against APEX for next-stage fit; tier selection remains a people decision.
- Readiness, archetype qualification, per-question minimums, P21 flagging, and P25–P27 domain applicability follow the provisional Phase 1/2 rules.
- Missing scoring rules use an unavailable-state fallback on results; Map threshold display has a 7/8 fallback only when no versioned rule record exists.
- Suggested activities are recommendations from the active catalog entries matched to qualified archetypes and applicable domain; no engagement tracking or review process is modeled.

## Remaining gaps

- PDF page numbering uses CSS paged-media counters, whose rendering depends on the browser's print implementation. Validate the final pagination in the supported browser before release.
- This phase has not been visually exercised against real production-length answer wording. The print layout is designed to split long breakdowns, but exact page density will vary with content.
- The phase-specific tier filter is intentionally retained and labeled provisional despite PDF OI-19; confirm with the product owner before treating it as final MVP behavior.
- Profile review/approval and engagement planning remain outside the documented MVP scope.
