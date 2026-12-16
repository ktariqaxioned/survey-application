# KTL Excellence Hub — prototype specification

**Source and status.** Based on *KTL Tool – Business Requirements (MVP)*, v0.3, 11 December 2026, especially §§4–9 and Appendices A–E. The PDF is a **draft awaiting Galderma scoring workshops**. “Confirmed in PDF” below means stated in that PDF, **not** signed off by Galderma. “Provisional” means an open item for which this prototype uses the PDF's explicit default. This is a specification only; no application behavior is implemented here.

## 1. Journey and screen map

Galderma staff follow a link from SharePoint/Teams → sign in with Microsoft → access check → KTL list. A permitted user searches for an existing KTL or adds one, enters seven identity fields, then answers the applicable five-level questions and optional product fields. They may save one shared draft. Submission validates required answers, records user/date/rule version, calculates results, and opens the KTL dashboard. From there they can inspect the Map, update details/profile, or open the A4 print view and save a PDF. A later update starts from the last submitted answers; the existing Map/dashboard result remains visible until resubmission. Drafts and not-started records do not appear on the Map. Admins maintain reference data and rules in Payload-style management screens. [PDF pp. 8, 11–13, 28–30, 39–42]

| Screen | Main purpose and route intent | Key transitions |
| --- | --- | --- |
| S1 Sign-in / no access | Microsoft sign-in; distinguish unassigned/inactive user and inaccessible KTL direct link | Successful sign-in → S2 or authorized deep link; denied → no-access |
| S2 KTL list (home) | Search, filter, status, add/open permitted KTLs | Add → S3; submitted row → S6; draft/not started → S4 or read-only S3 |
| S3 Add/edit details | Seven identity fields; duplicate name+market warning | New save → S4; edit → S6/S4 as appropriate |
| S4 Questionnaire | Sectioned, domain-aware answers; draft/save/submit | Submit → S6; save → S2; open draft lock → read-only view |
| S5 Map | Four action quadrants plus six qualifying archetype lists | KTL name → S6; filters/search stay on S5 |
| S6 KTL dashboard | Results and drill-down for one submitted KTL | Edit → S3; update → S4; Map → S5; PDF → S7 |
| S7 Print/PDF | Complete A4 portrait dashboard and browser print/save | Back → S6 |

Main navigation: **KTL list · Map · Admin** (Admin only) · user name/sign out. Admin area A1–A11 is separate from the seven front-end screens. [PDF pp. 11–12]

## 2. Field and feature inventory

| Area | Fields / information | Behaviors and states |
| --- | --- | --- |
| KTL list (S2) | Name, specialty, market, domain, tier, action, current level fit, profile status, date of profiling | Name/institution search; combined market/domain/tier/action/fit/status filters; any-column sort, name A–Z default; count and pagination. Status: Not started, Draft, Submitted, Needs update. Empty state, permission-aware Add. Due for re-profiling after 12 months is **Should/provisional** (OI-30). [KL-01–11] |
| Details (S3) | Required: date of profiling, name, specialty, market, institution **(provisional, OI-25)**, domain, tier. System: creator/created date, updater/updated date, status, rule version. | Date defaults to today and remains editable **(OI-28)**. Specialty from Admin list (six playbook defaults **OI-29**); market from active permitted markets; domain GAIN/SKIN/Both; tier LT/LE, LMT/LME, ASCENT, APEX, EDGE (no ASCENT for SKIN **OI-11**). Warn on duplicate name+market; only Admin changes market. Domain/tier changes trigger relevant re-evaluation. Store no contact details, photos, DOB. [KD-01–06, AD-20] |
| Questionnaire (S4) | 30 scored questions P01–P30; 17 question-specific scales and 13 shared capability scales; each shows title, description, help, exactly five answer texts and 0–4 points **(point display provisional, OI-26)**. Optional multi-select D1 competitor products, D2 Galderma Ax, D3 Cx, D4 Rx; all unscored. | Proposed sections: Training/education P01–10; Research P11–12; Digital P13–18; Advisory/relationship/leadership P19–23 + D1; Portfolio/launch P24–27 + D2–D4; Business P28–30. P01/P06 are GAIN-only; other questions apply to both per v3 **(OI-13)**. Progress count; required-answer summary/focus; one draft locked to its editor; unsaved-change warning; prefilled resubmission; no results while answering. P21 level 4 flag **(OI-14)**. [PQ-01–15, Appendix A] |
| Map (S5) | 2×2: Influence vertical high at top; Advocacy horizontal high at right. Top-left Engage, top-right Activate, bottom-left Monitor, bottom-right Develop. Each quadrant: action, count, editable action text, KTL name and Influence/Advocacy; six archetype lists: qualifying KTL, tier and archetype score. | Submitted, permitted, non-archived KTLs only; combined score descending within quadrants; thresholds shown; market/domain/archetype/action filters and clear; tier filter is **provisional exclusion (OI-19)**; name search highlights; empty text, Needs update and competitor flag markers; links to dashboard. [MP-01–13] |
| Dashboard (S6) | 1 identity/status; 2 Influence and Advocacy x/max, action/meaning and mini-grid; 3 qualifying archetypes and descriptions; 4 tier fit, failed minimums, pathway; 5 six-archetype readiness plans with question points, score/baseline, improve/leverage; 6 suggested activities by domain; 7 four product selections; 8 expandable full question and totals breakdown; 9 rule version/scored date and submitter/date footer. | Sections 1–7 visible; section 8 disclosure; permission-aware edit/update; open-draft notice while showing last submitted result; Download PDF. Missing rule shows an explicit unavailable state. Engagement plan and Review are outside MVP. [DB-01–07] |
| Print (S7) | All dashboard sections 1–9 including expanded breakdown, A4 portrait; KTL name, generated date/by, page number, “Internal – Galderma confidential” on every page. | Authorized browser print/save as PDF; suggested `KTL-Profile_[KTL name]_[YYYY-MM-DD].pdf`; one internal version **(OI-21)**. [PDF-01–06] |

### Essential Admin screens

Use Payload's ready-made admin UI with brand styling, while applying the same access rules to its APIs. [PDF p. 12; AD-01–92]

| Screen | Inventory |
| --- | --- |
| A1 Users | Microsoft email, name, one role, country-market or regional-region assignments, active status, last sign-in; search/filter; retain last active Admin; deactivate instead of deleting historical users. |
| A2 Markets/regions | Region name; market country name + exactly one region; active status; reassignment changes regional visibility immediately. |
| A3 Lists | Specialties and four separate product vocabularies; deactivate items in use. |
| A4 Questions | P01–P30 seed, title/description, five fixed levels, help, section/order, domain applicability, required/active, guidance text; audit changes. |
| A5 Score mapping | Influence or Advocacy or neither (Readiness); one archetype group; reverse-score switch; per-score question roster and maximum. |
| A6 Scoring rules | Influence/Advocacy thresholds, whole-number validation, impact confirmation, version/history and restore. |
| A7 Reference scoring | Per-question tier minimums 0–4 or N/A, derived totals/baselines, Readiness next-stage values, pathway text; ASCENT comparison. |
| A8 Archetypes/activities | Six fixed archetypes with editable names/descriptions; activities tagged by archetype and domain, active state. |
| A9 Action texts | Four fixed actions; editable action, meaning and profile copy. |
| A10 KTL records | Archived list, restore, admin market change, one-KTL data export, name-confirmed permanent deletion. |
| A11 Audit log | Immutable who/when/record/field/before/after; date, user, KTL and change-type filters. |

## 3. Scoring contract and decision register

“Confirmed in PDF” rules are explicitly specified by the draft PDF or its v3 source mapping. “Provisional” rules are the PDF's defaults for open items, **not approved decisions**. Keep rule configuration and displayed results versioned. [PDF pp. 20–24, 30–38, 45–48, 57–59]

| Rule | Status | Prototype value / behavior | PDF IDs / open item |
| --- | --- | --- | --- |
| Question points and totals | Confirmed in PDF | Each applicable answer level is 0–4. Influence = P01,02,03,11,13,19 (max 24 GAIN/Both, 20 SKIN); Advocacy = P04,08,20,21,24 (max 20); Readiness = remaining 19 (max 76 GAIN/Both, 72 SKIN). Combined = Influence + Advocacy. D1–D4 never score. | SC-10,12,14,20–25; AD-40; Appendix A |
| Six archetype groups | Confirmed in PDF | Trainer P01–10; Research Partner P11–12; Digital Contributor P13–18; Strategy Adviser P19–23; Marketing Partner P24–27; Business Adviser P28–30. One question can feed a main score and an archetype. | AD-40,43; SC-23; Appendix A |
| Domain applicability | Confirmed in PDF for P01/P06; **provisional** for the rest | P01 and P06 GAIN-only; omit in SKIN scores, maxima and minimums. P25–27, including Cx/Rx, apply to all domains until OI-13 resolves. | AD-35,62; SC-12; OI-13 |
| Reverse scoring / competitor activity | **Provisional** | All reverse switches off; P21 counts its selected level toward Advocacy and has tier minimum 1. Level 4 adds “Flagged for review”. | AD-41; SC-11; PQ-15; OI-14 |
| Action quadrant | Structure confirmed in PDF; thresholds **provisional** | Fixed, Admin-editable Influence ≥7 and Advocacy ≥8: high/high Activate; high/low Engage; low/high Develop; low/low Monitor. Tier-based thresholds remain an open alternative. | AD-50; SC-30–31; OI-09 |
| Reference minimums | v3 table confirmed in PDF but **draft**; sum correction **provisional** | Seed per-question values from Appendix D; derive archetype and total minimums as sums of applicable question minimums. LMT/LME Influence = **11** and Combined = **23** by sum, overriding Excel's inconsistent 6/18, pending OI-27. LT/LE, LMT/LME, APEX, EDGE Readiness next-stage = 10, 29, 48, N/A. Business Adviser LT/LE = N/A. | AD-60–64; OI-27,11; Appendix D |
| Archetype readiness | **Provisional** | Below current tier baseline = Does not meet; at/above current = Meets; at/above next tier = Exceeds. Meets/Exceeds qualifies; N/A is not assessed; EDGE has no Exceeds. | SC-40–44; OI-10 |
| Current level fit and ASCENT | **Provisional** | Any applicable question or Influence/Advocacy/Combined/Readiness minimum missed = Does not meet; all met = Meets; all met plus Readiness ≥ next-stage = Exceeds. ASCENT is compared with **both** LMT/LME and APEX and displays both results; SKIN has no ASCENT. Tier never auto-changes. | SC-50–56; AD-67; OI-11 |
| Improvement, leverage, activities | **Provisional** for comparisons | Improve = below current tier question minimum; leverage = at/above next tier question minimum (EDGE: score 4). Group by archetype. Show activities for qualifying archetypes and applicable GAIN/SKIN domain; digital-format markers excluded pending definition. | SC-60–63,70,73; OI-15,16 |
| Scoring lifecycle | Confirmed in PDF; new-question handling **provisional** | Score on submission, on rule/mapping/minimum change for all submitted profiles, and on KTL domain/tier change. Version/date each result; retain prior submission snapshots. New required questions count 0 for older submissions and mark Needs update until answered. Drafts never replace published results. | SC-01–04,13; AD-33,42,55–57; PQ-08–09; OI-17 |

**Do not seed an independent hard-coded total minimum table.** Appendix D's per-question values are the source; domain-adjusted sums are calculated. For example, SKIN omits P01 and P06. Scoring workshops must validate all provisional rows before production use. [AD-61–62; Appendix D]

## 4. Visual design direction

These are **prototype tokens, provisional until Galderma brand guidelines are supplied** (GN-05). Preserve the current app's restrained white/slate/teal feel only as a temporary starting point; replace tokens after brand review.

| Element | Direction |
| --- | --- |
| Colours | Canvas `#F8FAFC`, surface `#FFFFFF`, primary ink `#142B3A`, muted ink `#475569`, borders `#CBD5E1`, prototype primary teal `#0F766E` (hover `#115E59`). Outcome accents: Activate `#0F766E`, Engage `#2563A6`, Develop `#A16207`, Monitor `#64748B`; always pair colour with text. Error `#B42318`, warning `#9A6700`, success `#087443`. |
| Typography | System UI stack for dependable Edge/Chrome rendering; body 16px/1.5, metadata 14px, section heading 24px/1.25, page heading 32px/1.2; semibold labels. Numeric scores use tabular figures. |
| Spacing and layout | 8px spacing unit, 4px micro-spacing; 24–32px card padding; 12px corner radius. Desktop content max 1440px; questionnaire reading column narrower, with five answer choices in a scan-friendly row. Map and list need room for about 1,000 records; scroll lists within quadrants, never the whole score page. A4 print uses explicit page breaks and repeated header/footer. |
| States | Inputs: default, hover, visible keyboard focus, selected, required, invalid with inline guidance, disabled and read-only. Cards/rows: hover and keyboard focus; statuses as text badges. Draft lock, Needs update, flagged for review, empty/loading/error, missing rule, and unavailable archetype baseline each need explicit copy. No colour-only score meaning. |
| Accessibility | Keyboard operation and visible focus throughout; semantic table/list headings, labelled inputs and fieldsets; error summary links to first missing answer; progress announced in text; action grid has a text equivalent; disclosure controls announce expanded state; sufficient readable contrast (target WCAG 2.2 AA), 44px target size where practical, zoom/reflow at desktop widths, and print text legible in grayscale. [GN-06, PQ-07] |

## 5. Phased implementation checklist

Each phase is a future implementation slice, not work done in this documentation phase. IDs map to the PDF. Resolve the open items cited above during discovery; record signed-off decisions in the rule version before production data is scored.

- [ ] **0 — Discovery and foundation:** confirm roles/ownership and market hierarchy; obtain Microsoft/IT, hosting, retention and brand decisions; agree import mapping and scoring workshop outcomes. Define domain model for one shared KTL profile, history and immutable audit. [RL-01–07, SI-01–10, AD-10–15, DP-01–07, GN-01–09, IM-01–03; OI-01–05,09–17,20,23–29]
- [ ] **1 — Access, Admin and identity:** Microsoft SSO/no-access, four scoped roles, deactivation, region/market and list administration; KTL create/edit, duplicate warning, archive and admin-only market change. [SI-01–10, RL-01–07, AD-01–23, AD-80–84, KD-01–06]
- [ ] **2 — Profile and rule engine:** seed Appendix A questions/answer levels and Appendix D per-question minimums; Admin A4–A9; draft locking, submissions, snapshots, versioned rescore, domain-aware maxima and provisional decisions visibly marked in admin setup. [AD-30–75, PQ-01–15, SC-01–73, DP-01–03]
- [ ] **3 — User results:** KTL list, Map, dashboard and print view with access checks on every read/download, meaningful empty/denied states and A4 output. [KL-01–11, MP-01–13, DB-01–07, PDF-01–06, SI-05–06]
- [ ] **4 — Migration and release checks:** one-off cleaned KTL import, duplicate/error report and UAT; audit/retention/deletion/export verification; desktop Edge/Chrome, accessibility, scale and security review. [IM-01–08, AD-90–92, AD-82–83, DP-01–07, GN-01–09]

Post-MVP: engagement plan, selected development priorities, review cycle, digital-format recommendation without defined markers, ongoing imports, notifications and broader reporting. [DB-07, SC-63,72–73, IM-08; PDF §8]

## 6. Conflicts with the current repository

The repository is a useful **Next.js 16 + Payload 3 + Postgres** starting point, but its current domain model and flows are for surveys, not KTLs. These are code-to-PDF conflicts, not defects in the existing survey app.

| PDF requirement | Current app observation | Required adaptation later |
| --- | --- | --- |
| Microsoft SSO, Admin-provisioned users only, no local passwords [SI-01–03, RL-01] | `/register` publicly creates password-based Payload users; login uses email/password (`(auth)/actions.ts`, `Users.ts`). | Replace auth flow and disable self-registration/local password access. |
| Country, Regional, Global, Admin scopes and assignments [RL-02–07] | `Users.ts` supports only `user`/`admin`, with no market/region assignment or active state; `accounts.ts` scopes submissions by user. | Add the four roles, assignments and KTL-level access across API/direct links/PDF. |
| KTLs, one shared draft/current submission, 30 fixed-scale questions, results and rule versions [KD, PQ, SC, DP] | Collections are `Surveys` and `Submissions`; surveys have open/close dates, generic text/choice questions and per-user submissions; no KTL, market, reference scoring, draft or result model. | Introduce KTL-specific collections/workflow and versioned scoring; generic survey submissions cannot stand in for shared profiles. |
| S2 KTL list, S5 Map, S6 dashboard, S7 print [KL, MP, DB, PDF] | `/dashboard` lists available surveys and personal responses; `/surveys/[id]` is a questionnaire; `/submissions/[id]` shows an answer receipt. No Map or print view. | Build the specified KTL routes and result surfaces. |
| Admin A1–A11, one-off **KTL** import [AD, IM] | Payload admin exposes Users/Media/Surveys/Submissions; current XLSX import creates surveys and supports repeat use. | Create KTL reference-data/rule/audit screens and a separate controlled one-off KTL import. |
| Galderma terminology/brand and internal-only entry [GN-01,05,09] | Header and UI say “Survey Application,” “Dashboard,” and “Payload admin”; public landing page links to registration. | Apply KTL names/navigation and approved brand tokens; remove public account creation. |

Current role-aware Local API reads explicitly use `overrideAccess: false` on the survey dashboard and detail routes, a useful security pattern to retain for KTL access. The existing Postgres adapter also suits the intended data model, subject to the EU hosting and backup decision. [DP-04]
