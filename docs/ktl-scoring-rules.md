# KTL scoring rules explained

This guide explains the scoring requirements in *KTL Tool – Business Requirements (MVP)*, version 0.3. Several rules are provisional and await Galderma workshop decisions.

## The four parts of a score

| Measure | Meaning | GAIN maximum |
| --- | --- | ---: |
| Influence | Points from questions mapped to influence | 24 |
| Advocacy | Points from questions mapped to advocacy | 20 |
| Readiness | Points from questions outside Influence and Advocacy | 76 |
| Combined | Influence plus Advocacy | 44 |

Each question also belongs to an archetype. An archetype is a role such as Trainer or Research Partner. Its score uses the same question points grouped by role.

## How question points work

An answer at level 0, 1, 2, 3 or 4 normally earns that many points. If reverse scoring is enabled, points equal 4 minus the answer level. The MVP starts with no reverse-scored questions.

Only questions applicable to the KTL's domain count. P01 Injector experience and P06 Live demonstration apply to GAIN only. For SKIN, omit both from scores, maximums and minimums. SKIN maxima are Influence 20, Advocacy 20 and Readiness 72.

A newly added required question with no answer counts as zero until answered. The four product fields never count toward scores.

## Influence and Advocacy

The score groups use the following questions in the provisional mapping.

| Group | Questions |
| --- | --- |
| Influence | P01, P02, P03, P11, P13, P19 |
| Advocacy | P04, P08, P20, P21, P24 |
| Readiness | P05, P06, P07, P09, P10, P12, P14–P18, P22, P23, P25–P30 |

The provisional action thresholds are Influence 7 and Advocacy 8. Admins can set these thresholds.

| Influence | Advocacy | Recommended action |
| --- | --- | --- |
| 7 or more | 8 or more | Activate |
| 7 or more | Below 8 | Engage |
| Below 7 | 8 or more | Develop |
| Below 7 | Below 8 | Monitor |

For example, Influence 10 and Advocacy 6 gives Engage. Every submitted KTL gets one action. Readiness does not determine the action.

## Readiness

Readiness adds the points of every applicable question outside Influence and Advocacy. For example, if three Readiness questions earn 3, 2 and 1 points, they contribute 6 points to the total. Add the remaining Readiness questions in the same way.

Readiness helps assess the current tier and whether the next-stage value has been reached. It is separate from the action decision.

## Tiers and minimums

A tier is the KTL's current level. The reference scoring table gives a minimum for each question at each tier. Group minimums are the sums of the relevant question minimums.

| GAIN minimum | LT/LE | LMT/LME | APEX | EDGE |
| --- | ---: | ---: | ---: | ---: |
| Influence | 5 | 11 | 17 | 22 |
| Advocacy | 9 | 12 | 15 | 17 |
| Combined | 14 | 23 | 32 | 39 |
| Readiness | 0 | 19 | 38 | 57 |
| Readiness next stage | 10 | 29 | 48 | N/A |

SKIN excludes P01 and P06 from the sums. Appendix D uses 11 and 23 for LMT/LME Influence and Combined based on question sums. The source Excel has inconsistent totals of 6 and 18 (OI-27).

### Current level fit

- **Does not meet** means at least one applicable question or total is below its minimum.
- **Meets** means every applicable minimum is met.
- **Exceeds** means every minimum is met and Readiness reaches the next-stage value.

For example, LMT/LME requires 3 points on P01 for GAIN. A score of 2 fails that minimum even if the total is high. Readiness 30 reaches the next-stage value of 29, but Exceeds also requires all other minimums to be met.

The tool never automatically changes the tier. ASCENT is assessed against both LMT/LME and APEX, with both results shown. Appendix D has no separate ASCENT column.

## Archetypes

An archetype is a role assessed using a specific group of questions. A KTL can qualify for multiple roles or none.

| Archetype | Questions | LT/LE | LMT/LME | APEX | EDGE |
| --- | --- | ---: | ---: | ---: | ---: |
| Trainer | P01–P10 | 6 | 16 | 26 | 35 |
| Research Partner | P11–P12 | 1 | 3 | 5 | 7 |
| Digital Contributor | P13–P18 | 1 | 7 | 13 | 18 |
| Strategy Adviser | P19–P23 | 3 | 7 | 10 | 14 |
| Marketing Partner | P24–P27 | 3 | 6 | 10 | 13 |
| Business Adviser | P28–P30 | N/A | 3 | 6 | 9 |

These are GAIN baselines. SKIN omits P01 and P06 from the Trainer baseline. Business Adviser is not assessed at LT/LE.

An archetype result is Does not meet below the current baseline, Meets at or above it, and Exceeds at or above the next tier's baseline. EDGE has no next tier.

For example, an LMT/LME Trainer score of 18 meets the baseline of 16. A score of 26 reaches the APEX baseline and exceeds. Meets and Exceeds both qualify the KTL for the role.

## Question minimums in detail

The table gives the minimum points for each question from Appendix D. P01 and P06 apply only to GAIN. A zero minimum means zero satisfies that question's tier requirement.

| Question | Criterion | LT/LE | LMT/LME | APEX | EDGE |
| --- | --- | ---: | ---: | ---: | ---: |
| P01 | Injector experience | 2 | 3 | 4 | 4 |
| P02 | Speaker experience | 1 | 2 | 3 | 4 |
| P03 | Speaker engagement | 0 | 1 | 2 | 4 |
| P04 | Scientific differentiation | 2 | 3 | 4 | 4 |
| P05 | Presentation skills | 0 | 1 | 2 | 3 |
| P06 | Live demonstration | 0 | 1 | 2 | 3 |
| P07 | Coachability | 0 | 1 | 2 | 3 |
| P08 | Education & training | 1 | 2 | 3 | 4 |
| P09 | Mentorship & coaching | 0 | 1 | 2 | 3 |
| P10 | Advanced cases & assessment | 0 | 1 | 2 | 3 |
| P11 | Scientific expertise | 1 | 2 | 3 | 4 |
| P12 | Publications | 0 | 1 | 2 | 3 |
| P13 | Social media / digital presence | 1 | 2 | 3 | 3 |
| P14 | Scientific credibility | 0 | 1 | 2 | 3 |
| P15 | On-camera delivery | 0 | 1 | 2 | 3 |
| P16 | Virtual facilitation | 0 | 1 | 2 | 3 |
| P17 | Digital fluency | 0 | 1 | 2 | 3 |
| P18 | Content discipline | 0 | 1 | 2 | 3 |
| P19 | Advisory role | 0 | 1 | 2 | 3 |
| P20 | Relationship with Galderma | 2 | 3 | 3 | 4 |
| P21 | Competitor activity | 1 | 1 | 1 | 1 |
| P22 | Faculty leadership | 0 | 1 | 2 | 3 |
| P23 | Strategic contribution | 0 | 1 | 2 | 3 |
| P24 | Galderma portfolio experience | 3 | 3 | 4 | 4 |
| P25 | Launch readiness (Ax) | 0 | 1 | 2 | 3 |
| P26 | Launch readiness (Cx) | 0 | 1 | 2 | 3 |
| P27 | Launch readiness (Rx) | 0 | 1 | 2 | 3 |
| P28 | Consultation excellence & patient journey | 0 | 1 | 2 | 3 |
| P29 | Practice growth capability | 0 | 1 | 2 | 3 |
| P30 | Clinic operations & team enablement | 0 | 1 | 2 | 3 |

### Follow a calculation

Suppose a GAIN KTL at LMT/LME scores 3 on P01, 2 on P02, 1 on P03, 3 on P11, 2 on P13 and 1 on P19. Influence is 3 + 2 + 1 + 3 + 2 + 1 = 12 out of 24. This exceeds the action threshold of 7 and meets the tier's Influence minimum of 11.

If Advocacy is 10, the action is Activate because 10 is at least 8. Advocacy still falls below the LMT/LME minimum of 12. The tier fit is Does not meet even if Readiness is 30.

For an individual question, compare its points with the corresponding column. If P01 were 2, it would also fail the LMT/LME minimum of 3. For the Trainer archetype, add P01 through P10, then compare that sum with the Trainer baseline of 16.

## Development guidance

Elements to improve are questions below the current tier minimum. Elements to leverage are questions at or above the next tier minimum, or scoring 4 for EDGE. Both lists are grouped by archetype.

Suggested activities come from the qualifying archetypes and the KTL's domain. For Both, include GAIN and SKIN activities. P21 level 4 flags the profile for review.

## When results are calculated

Scoring runs on submission, on changes to scoring rules or mappings or minimums, and when a KTL's domain or tier changes. Results record the rule version and scoring date. Older submissions retain their original results.

## Decisions still open

The requirements identify provisional decisions for action thresholds (OI-09), archetype qualification (OI-10), level fit and ASCENT (OI-11), reverse scoring (OI-14), and improvement and leverage (OI-15). OI-27 records the inconsistent Excel totals.

## Source

*KTL Tool – Business Requirements (MVP)*, sections M2.7–M2.8 and M6, Appendices D and E. Values and examples above follow the document's provisional rules.
