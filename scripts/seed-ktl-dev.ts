import 'dotenv/config'
import { getPayload, type Where } from 'payload'
import config from '../src/payload.config'
import { rescoreKTL } from '../src/lib/ktl/rescore'

if (process.env.NODE_ENV === 'production') throw new Error('The KTL seed is development-only.')

const payload = await getPayload({ config })
const demoPassword = 'KtlDemo!2026'
const one = async <T>(
  collection:
    | 'users'
    | 'ktl-regions'
    | 'ktl-markets'
    | 'ktl-reference-lists'
    | 'ktl-questions'
    | 'ktl-scoring-rules'
    | 'ktls'
    | 'ktl-activities'
    | 'ktl-archetypes'
    | 'ktl-actions',
  where: Where,
): Promise<T | undefined> => {
  const result = await payload.find({ collection, where, limit: 1, depth: 0, overrideAccess: true })
  return result.docs[0] as T | undefined
}

async function seed() {
  const email = 'ktl-seed-admin@example.test'
  let admin = await one<{ id: number; collection?: 'users' }>('users', { email: { equals: email } })
  if (!admin)
    admin = await payload.create({
      collection: 'users',
      data: {
        name: 'Synthetic KTL Seed Admin',
        email,
        password: demoPassword,
        role: 'admin',
        active: true,
      },
      context: { allowAdminRole: true },
    })
  const user = { ...admin, collection: 'users' as const }

  const regionNames = ['Synthetic Europe', 'Synthetic Asia']
  const regions: Record<string, number> = {}
  for (const name of regionNames) {
    const existing = await one<{ id: number }>('ktl-regions', { name: { equals: name } })
    regions[name] =
      existing?.id ??
      (await payload.create({ collection: 'ktl-regions', data: { name, active: true }, user })).id
  }
  const markets: Record<string, number> = {}
  for (const [name, region] of [
    ['Demo France', 'Synthetic Europe'],
    ['Demo India', 'Synthetic Asia'],
  ] as const) {
    const existing = await one<{ id: number }>('ktl-markets', { name: { equals: name } })
    markets[name] =
      existing?.id ??
      (
        await payload.create({
          collection: 'ktl-markets',
          data: { name, region: regions[region], active: true },
          user,
        })
      ).id
  }
  const demoUsers = [
    {
      email: 'ktl-country@example.test',
      name: 'Synthetic Country Reviewer',
      role: 'country',
      markets: [markets['Demo France']],
    },
    {
      email: 'ktl-regional@example.test',
      name: 'Synthetic Regional Reviewer',
      role: 'regional',
      regions: [regions['Synthetic Europe']],
    },
    { email: 'ktl-global@example.test', name: 'Synthetic Global Reviewer', role: 'global' },
  ] as const
  for (const fixture of demoUsers) {
    const existing = await one<{ id: number }>('users', { email: { equals: fixture.email } })
    const data = { ...fixture, password: demoPassword, active: true }
    if (existing) {
      await payload.update({
        collection: 'users',
        id: existing.id,
        data: data as never,
        user,
        overrideAccess: true,
        context: { allowAdminRole: true },
      })
    } else {
      await payload.create({
        collection: 'users',
        data: data as never,
        user,
        overrideAccess: true,
        context: { allowAdminRole: true },
      })
    }
  }
  const existingAdmin = await one<{ id: number }>('users', { email: { equals: email } })
  if (existingAdmin)
    await payload.update({
      collection: 'users',
      id: existingAdmin.id,
      data: { password: demoPassword, active: true },
      user,
      overrideAccess: true,
    })
  const specialties = [
    'Plastic Surgeon',
    'Dermatologist',
    'Aesthetic GP',
    'Dentist',
    'Nurse Practitioner',
    'Other',
  ]
  let specialtyID = 0
  for (const label of specialties) {
    const existing = await one<{ id: number }>('ktl-reference-lists', {
      and: [{ kind: { equals: 'specialty' } }, { label: { equals: label } }],
    })
    const id =
      existing?.id ??
      (
        await payload.create({
          collection: 'ktl-reference-lists',
          data: { kind: 'specialty', label, active: true },
          user,
        })
      ).id
    if (label === 'Dermatologist') specialtyID = id
  }
  for (const [kind, label] of [
    ['competitor', 'Synthetic competitor product'],
    ['ax', 'Synthetic Ax product'],
    ['cx', 'Synthetic Cx product'],
    ['rx', 'Synthetic Rx product'],
  ] as const) {
    const existing = await one('ktl-reference-lists', {
      and: [{ kind: { equals: kind } }, { label: { equals: label } }],
    })
    if (!existing)
      await payload.create({
        collection: 'ktl-reference-lists',
        data: { kind, label, active: true },
        user,
      })
  }

  const titles = [
    'Injector experience',
    'Speaker experience',
    'Speaker engagement',
    'Scientific differentiation',
    'Presentation skills',
    'Live demonstration',
    'Coachability',
    'Education & training',
    'Mentorship & coaching',
    'Advanced cases & assessment',
    'Scientific expertise',
    'Publications',
    'Social media / digital presence',
    'Scientific credibility',
    'On-camera delivery',
    'Virtual facilitation',
    'Digital fluency',
    'Content discipline',
    'Advisory role',
    'Relationship with Galderma',
    'Competitor activity',
    'Faculty leadership',
    'Strategic contribution',
    'Galderma portfolio experience',
    'Launch readiness (Ax)',
    'Launch readiness (Cx)',
    'Launch readiness (Rx)',
    'Consultation excellence & patient journey',
    'Practice growth capability',
    'Clinic operations & team enablement',
  ]
  const mins = [
    [2, 3, 4, 4],
    [1, 2, 3, 4],
    [0, 1, 2, 4],
    [2, 3, 4, 4],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [1, 2, 3, 4],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [1, 2, 3, 4],
    [0, 1, 2, 3],
    [1, 2, 3, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [2, 3, 3, 4],
    [1, 1, 1, 1],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [3, 3, 4, 4],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
    [0, 1, 2, 3],
  ]
  const general = new Set([5, 6, 7, 9, 10, 12, 14, 15, 16, 17, 18, 22, 23])
  const groups = {
    influence: new Set([1, 2, 3, 11, 13, 19]),
    advocacy: new Set([4, 8, 20, 21, 24]),
  }
  const sections = [
    'Training and education',
    'Research',
    'Digital',
    'Advisory and leadership',
    'Portfolio and launch readiness',
    'Business',
  ]
  const questionIDs: number[] = []
  for (let index = 0; index < 30; index++) {
    const number = index + 1
    const code = `P${String(number).padStart(2, '0')}`
    const existing = await one<{ id: number }>('ktl-questions', { code: { equals: code } })
    if (existing) {
      questionIDs.push(existing.id)
      continue
    }
    const archetype =
      number <= 10
        ? 'trainer'
        : number <= 12
          ? 'research'
          : number <= 18
            ? 'digital'
            : number <= 23
              ? 'strategy'
              : number <= 27
                ? 'marketing'
                : 'business'
    const section =
      number <= 10
        ? sections[0]
        : number <= 12
          ? sections[1]
          : number <= 18
            ? sections[2]
            : number <= 23
              ? sections[3]
              : number <= 27
                ? sections[4]
                : sections[5]
    const levels = general.has(number)
      ? [
          'Not assessed / No evidence',
          'Emerging',
          'Developing independently',
          'Advanced',
          'Exemplary / Leads others',
        ]
      : number === 21
        ? [
            'Limited competitor awareness',
            'Occasional competitor product use',
            'National competitor engagement',
            'Competitor research collaboration',
            'Strong competitor ties — flag for review',
          ]
        : [
            `No demonstrated ${titles[index].toLowerCase()}`,
            `Emerging ${titles[index].toLowerCase()}`,
            `Established ${titles[index].toLowerCase()}`,
            `Advanced ${titles[index].toLowerCase()}`,
            `Leading ${titles[index].toLowerCase()}`,
          ]
    const created = await payload.create({
      collection: 'ktl-questions',
      user,
      overrideAccess: true,
      data: {
        code,
        title: titles[index],
        description: `Assessment of ${titles[index].toLowerCase()}.`,
        section,
        order: number,
        domain: number === 1 || number === 6 ? 'gain' : 'both',
        required: true,
        active: true,
        answerLevels: {
          level0: levels[0],
          level1: levels[1],
          level2: levels[2],
          level3: levels[3],
          level4: levels[4],
        },
        scoreGroup: groups.influence.has(number)
          ? 'influence'
          : groups.advocacy.has(number)
            ? 'advocacy'
            : 'readiness',
        archetype,
        reverseScored: false,
        minimums: {
          lt: mins[index][0],
          lmt: mins[index][1],
          apex: mins[index][2],
          edge: mins[index][3],
        },
      },
    })
    questionIDs.push(created.id)
  }
  if (!(await one('ktl-scoring-rules', { version: { equals: 1 } })))
    await payload.create({
      collection: 'ktl-scoring-rules',
      user,
      overrideAccess: true,
      data: {
        label: 'Provisional v3 defaults',
        version: 1,
        provisional: true,
        influenceThreshold: 7,
        advocacyThreshold: 8,
        readinessNextStage: { lt: 10, lmt: 29, apex: 48 },
        notes: 'Provisional PDF OI-09, OI-11, OI-27.',
      },
    })

  const cases: {
    name: string
    market: 'Demo France' | 'Demo India'
    domain: 'gain' | 'skin'
    status: 'not-started' | 'draft' | 'submitted' | 'needs-update'
    influence: number
    advocacy: number
    flag?: boolean
  }[] = [
    {
      name: 'Dr Rowan Example',
      market: 'Demo France',
      domain: 'gain',
      status: 'not-started',
      influence: 0,
      advocacy: 0,
    },
    {
      name: 'Dr Amara Sample',
      market: 'Demo India',
      domain: 'skin',
      status: 'draft',
      influence: 0,
      advocacy: 0,
    },
    {
      name: 'Dr Morgan Test',
      market: 'Demo France',
      domain: 'gain',
      status: 'submitted',
      influence: 3,
      advocacy: 3,
    },
    {
      name: 'Dr Ellis Fiction',
      market: 'Demo India',
      domain: 'skin',
      status: 'submitted',
      influence: 3,
      advocacy: 0,
    },
    {
      name: 'Dr Casey Placeholder',
      market: 'Demo France',
      domain: 'gain',
      status: 'submitted',
      influence: 0,
      advocacy: 3,
    },
    {
      name: 'Dr Jordan Demo',
      market: 'Demo India',
      domain: 'skin',
      status: 'submitted',
      influence: 0,
      advocacy: 0,
    },
    {
      name: 'Dr Avery Synthetic',
      market: 'Demo France',
      domain: 'gain',
      status: 'needs-update',
      influence: 3,
      advocacy: 3,
      flag: true,
    },
  ]
  for (const item of cases) {
    let ktl = await one<{ id: number; currentSubmission?: unknown }>('ktls', {
      name: { equals: item.name },
    })
    if (!ktl)
      ktl = await payload.create({
        collection: 'ktls',
        user,
        data: {
          name: item.name,
          specialty: specialtyID,
          market: markets[item.market],
          institution: 'Synthetic teaching centre',
          domain: item.domain,
          tier: 'lt',
          dateOfProfiling: new Date().toISOString(),
          profileStatus: 'not-started',
        },
      })
    const answers = questionIDs
      .filter((_, index) => item.domain === 'gain' || ![0, 5].includes(index))
      .map((id, index) => {
        const actualNumber = questionIDs.indexOf(id) + 1
        const level = groups.influence.has(actualNumber)
          ? item.influence
          : groups.advocacy.has(actualNumber)
            ? item.advocacy
            : item.status === 'submitted' || item.status === 'needs-update'
              ? 3
              : 1
        return { question: id, level: item.flag && actualNumber === 21 ? 4 : level }
      })
    if (
      item.status === 'draft' &&
      !(await payload
        .find({ collection: 'ktl-profile-drafts', where: { ktl: { equals: ktl.id } }, limit: 1 })
        .then((r) => r.totalDocs))
    ) {
      await payload.create({
        collection: 'ktl-profile-drafts',
        user,
        data: {
          ktl: ktl.id,
          market: markets[item.market],
          editor: admin.id,
          answers: answers.slice(0, 6),
        },
      })
    }
    if ((item.status === 'submitted' || item.status === 'needs-update') && !ktl.currentSubmission) {
      await payload.create({
        collection: 'ktl-submissions',
        user,
        data: {
          ktl: ktl.id,
          market: markets[item.market],
          submittedBy: admin.id,
          submittedAt: new Date().toISOString(),
          answers,
          result: {},
          ruleVersion: 1,
        },
      })
    }
    if (item.status === 'needs-update')
      await payload.update({
        collection: 'ktls',
        id: ktl.id,
        data: { profileStatus: 'needs-update' },
        context: { ktlInternal: true },
        overrideAccess: true,
      })
  }
  const archetypeFixtures = [
    ['trainer', 'Trainer', 'Training, coaching, speaking and education contribution.'],
    ['research', 'Research Partner', 'Research experience and scientific publications.'],
    ['digital', 'Digital Contributor', 'Digital presence, virtual engagement and content.'],
    ['strategy', 'Strategy Adviser', 'Advisory, leadership and strategic relationship roles.'],
    ['marketing', 'Marketing Partner', 'Portfolio experience and product launch readiness.'],
    ['business', 'Business Adviser', 'Patient journey, practice growth and clinic operations.'],
  ] as const
  for (const [key, label, description] of archetypeFixtures) {
    const existing = await one('ktl-archetypes', { key: { equals: key } })
    if (!existing)
      await payload.create({
        collection: 'ktl-archetypes',
        user,
        data: { key, label, description, active: true },
      })
  }
  const actionFixtures = [
    [
      'activate',
      'Activate',
      'High influence and high advocacy. Engage through GAIN/SKIN activities and nurture the partnership.',
    ],
    [
      'engage',
      'Engage',
      'High influence and lower advocacy. Build a relevant relationship through science or research.',
    ],
    [
      'develop',
      'Develop',
      'Lower influence and high advocacy. Invest against a defined future capability or visibility need.',
    ],
    [
      'monitor',
      'Monitor',
      'Lower influence and lower advocacy. Reassess periodically without major investment.',
    ],
  ] as const
  for (const [key, label, description] of actionFixtures) {
    const existing = await one('ktl-actions', { key: { equals: key } })
    if (!existing)
      await payload.create({
        collection: 'ktl-actions',
        user,
        data: { key, label, description, active: true },
      })
  }
  const activityFixtures = [
    ['Facilitate a peer learning session', 'trainer', 'both'],
    ['Co-author a regional evidence review', 'research', 'gain'],
    ['Host a digital case discussion', 'digital', 'both'],
    ['Join a market advisory roundtable', 'strategy', 'both'],
    ['Support launch education', 'marketing', 'skin'],
    ['Share a practice excellence case study', 'business', 'both'],
  ] as const
  for (const [name, archetype, domain] of activityFixtures) {
    const existing = await one('ktl-activities', { name: { equals: name } })
    if (!existing)
      await payload.create({
        collection: 'ktl-activities',
        user,
        data: { name, archetype, domain, active: true },
      })
  }
  for (const item of cases) {
    const ktl = await one<{ id: number }>('ktls', { name: { equals: item.name } })
    if (!ktl) continue
    await rescoreKTL({ payload, user } as never, ktl.id)
    if (item.status === 'needs-update') {
      await payload.update({
        collection: 'ktls',
        id: ktl.id,
        data: { profileStatus: 'needs-update' },
        context: { ktlInternal: true },
        overrideAccess: true,
      })
    }
  }
  console.log(`Synthetic KTL seed ready: 7 records; demo accounts use password ${demoPassword}.`)
}

try {
  await seed()
} finally {
  await payload.destroy()
}
process.exit(0)
