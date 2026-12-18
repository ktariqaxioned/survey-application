type Scale = [string, string?][]

export type QuestionCopy = {
  help: string
  scale: Scale
}

const capability: Scale = [
  ['Not assessed / No evidence', 'No observable evidence or insufficient information to evaluate.'],
  ['Emerging', 'Demonstrates early capability but requires significant support, guidance or supervision.'],
  [
    'Developing independently',
    'Demonstrates capability independently in typical situations with acceptable quality and consistency',
  ],
  [
    'Advanced',
    'Consistently demonstrates strong capability and can contribute in broader, more complex or higher-visibility settings.',
  ],
  [
    'Exemplary / Leads others',
    'Recognised strength. Can coach, mentor, assess or lead others in this capability area and serves as a role model.',
  ],
]

const launch: Scale = [
  ['Uses limited products'],
  ['Uses multiple products'],
  ['Regularly uses Galderma products. Broad portfolio knowledge.'],
  ['Primary use of Galderma products. High familiarity across the portfolio.'],
  ['Exclusive use of Galderma products. Familiar with entire portfolio.'],
]

export const questionnaireCopy: Record<string, QuestionCopy> = {
  'Injector experience': {
    help: 'Knowledge of injection techniques across Galderma portfolio e.g. NASHA, OBT, Skinboosters, Toxins, Sculptra',
    scale: [
      ['No experience with Galderma portfolio or techniques'],
      ['Familiar with basic injection techniques across Galderma portfolio'],
      ['Confident with basic injection techniques across Galderma portfolio'],
      ['Extensive knowledge of injection techniques across Galderma portfolio'],
      ['Expert knowledge of injection techniques across Galderma portfolio'],
    ],
  },
  'Speaker experience': {
    help: 'Frequency of speaking at events',
    scale: [
      ['Rarely presents, primarily supports other speakers'],
      ['Occasionally speaks at local events (1-2 annually)'],
      ['Regular presenter at national-level events (3-4 annually)'],
      ['Frequently presents at regional events (5-6 annually)'],
      ['Lead/keynote speaker at major international events (6+ annually)'],
    ],
  },
  'Speaker engagement': {
    help: 'Experience level for speaking at events e.g. local, national, regional, international and global',
    scale: [
      ['Has spoken at small/local events'],
      ['Speaker at national events'],
      ['Speaker at regional events'],
      ['Speaker at international conferences'],
      ['Keynote/plenary speaker at major global events'],
    ],
  },
  'Scientific differentiation': {
    help: 'Knowledge/understanding of the science behind the Galderma portfolio and aligned with the strategy',
    scale: [
      ['No understanding and knowledge of the science behind Galderma portfolio and not aligned with the strategy'],
      ['Understanding and knowing the science behind Galderma at least 1 brand of the portfolio and aligned with the strategy'],
      ['Understanding and knowing the science behind Galderma at least 2 brands of the portfolio and aligned with the strategy'],
      ['Understanding and knowing the science behind Galderma at least 3 brands of the portfolio and aligned with the strategy'],
      ['Understanding and knowing the science behind Galderma IA full portfolio* and aligned with the strategy'],
    ],
  },
  'Presentation skills': {
    help: 'Ability to deliver stage presentations in English with confidence, creating a positive impact and in multiple settings',
    scale: capability,
  },
  'Live demonstration': {
    help: 'Ability to deliver live injection treatment demonstrations in English with confidence and clarity',
    scale: capability,
  },
  Coachability: {
    help: 'Capacity to receive feedback and embrace the learning curve',
    scale: capability,
  },
  'Education & training': {
    help: 'Feedback based on past training events',
    scale: [
      ['< 50% positive feedback from training events'],
      ['50-70% positive feedback from training events'],
      ['70-80% positive feedback from training events'],
      ['80-90% positive feedback from training events'],
      ['90%+ positive feedback from training events'],
    ],
  },
  'Mentorship & coaching': {
    help: 'Ability to mentor and coach other faculty',
    scale: capability,
  },
  'Advanced cases & assessment': {
    help: 'Possession of advanced clinical cases (incl. before and afters to GAIN/SKIN standards)',
    scale: capability,
  },
  'Scientific expertise': {
    help: 'Knowledge/understanding of and contribution to clinical or scientific advancements',
    scale: [
      ['Basic scientific knowledge'],
      ['Demonstrates strong understanding'],
      ['Recognized for clinical/scientific contributions'],
      ['Published/key contributor in scientific discussions'],
      ['Thought leader, contributing to scientific advancements'],
    ],
  },
  Publications: {
    help: 'Number of publications',
    scale: capability,
  },
  'Social media / digital presence': {
    help: 'Level of social media following and engagement',
    scale: [
      ['Minimal engagement'],
      ['Active but small following'],
      ['Moderate following (1k-5k)'],
      ['High following (5k-15k)'],
      ['Large following (15k+) & significant engagement'],
    ],
  },
  'Scientific credibility': {
    help: 'Has an existing body of accurate, relevant and appropriately framed social content',
    scale: capability,
  },
  'On-camera delivery': {
    help: 'Comfort level on camera. Has a natural structure, pace and presence',
    scale: capability,
  },
  'Virtual facilitation': {
    help: 'Ability to facilitate interaction with social content e.g. appropriate responses, discussions',
    scale: capability,
  },
  'Digital fluency': {
    help: 'Confidence with differing social media formats and platforms',
    scale: capability,
  },
  'Content discipline': {
    help: 'Review readiness, compliance awareness and reliability',
    scale: capability,
  },
  'Advisory role': {
    help: 'Insights featured externally e.g. cited in publications and/or media (minor, major, industry, global)',
    scale: [
      ['Occasionally consulted'],
      ['Regularly provides insights'],
      ['Advisory role for minor publications/media'],
      ['Advisory role for major publications/media'],
      ['Regularly featured in key industry/global media'],
    ],
  },
  'Relationship with Galderma': {
    help: 'Engagement and active partnership with Galderma',
    scale: [
      ['Basic awareness of Galderma’s portfolio'],
      ['Engages occasionally with Galderma'],
      ['Regular collaborator at national level'],
      ['Close working relationship with Galderma at an international level'],
      ['Strategic partner in Galderma initiatives'],
    ],
  },
  'Competitor activity': {
    help: 'Competitor awareness, usage and partnership',
    scale: [
      ['Limited competitor awareness'],
      ['Occasional use of competitor products'],
      ['Engages with competitors at national level'],
      ['Actively involved in competitor research / collaborations'],
      ['Strong competitor ties, influencing competitor strategies (flag for review)'],
    ],
  },
  'Faculty leadership': {
    help: 'Viewed as a leader within the faculty',
    scale: capability,
  },
  'Strategic contribution': {
    help: 'Contributes beyond delivery, Curriculum/programme contribution',
    scale: capability,
  },
  'Galderma portfolio experience': {
    help: 'Use of Galderma products and familiarity with the portfolio',
    scale: launch,
  },
  'Launch readiness (Ax)': {
    help: 'Use of Galderma Ax products and familiarity with the portfolio',
    scale: launch,
  },
  'Launch readiness (Cx)': {
    help: 'Use of Galderma Cx products and familiarity with the portfolio',
    scale: launch,
  },
  'Launch readiness (Rx)': {
    help: 'Use of Galderma Rx products and familiarity with the portfolio',
    scale: launch,
  },
  'Consultation excellence & patient journey': {
    help: 'Ability to teach assessment-led consultations, patient management and long-term treatment planning',
    scale: [
      ['No demonstrated consultation teaching capability and primarily focused on individual treatments'],
      ['Strong personal consultation approach, applies treatment planning in own practice'],
      ['Can teach basic consultation frameworks, explain patient journey and planning concepts'],
      ['Regularly teaches consultation models, objection Handling, treatment planning and long-term pathways'],
      ['Recognised faculty capable of teaching consultation excellence, patient journey design and management'],
    ],
  },
  'Practice growth capability': {
    help: 'Ability to teach patient demand generation, conversion and business growth',
    scale: [
      ['No demonstrated business education capability'],
      ['Understands practice growth concepts'],
      ['Has successfully applied growth initiatives within own practice'],
      ['Can coach peers on growth drivers, retention, conversion and business performance'],
      ['Recognised practice-growth educator capable of translating strategy into execution'],
    ],
  },
  'Clinic operations & team enablement': {
    help: 'Ability to teach operational excellence, patient experience and team capability',
    scale: [
      ['No demonstrated involvement in operational or team development topics'],
      ['Understands basic clinic operations and team-management principles'],
      ['Has implemented operational, patient experience or team-development initiatives in own practice'],
      ['Can teach clinic operations, patient experience and team enablement best practices'],
      ['Recognized by peers for operational excellence and capable of coaching other clinics'],
    ],
  },
}

export const tierNames = {
  lt: 'Local trainer',
  lmt: 'Local mentor trainer',
  ascent: 'Accelerated development',
  apex: 'Faculty leader',
  edge: 'Strategic advisory group',
} as const

export function tierLabel(tier: string, domain: string) {
  if (domain === 'skin' && tier === 'lt') return 'LE'
  if (domain === 'skin' && tier === 'lmt') return 'LME'
  return tier.toUpperCase()
}
