import { APIError, type CollectionBeforeChangeHook, type CollectionConfig } from 'payload'

import { isAdmin, isAuthenticated } from '../access/accounts'

type Question = {
  id?: string | null
  prompt: string
  type: 'text' | 'textarea' | 'select' | 'multiselect'
  required?: boolean | null
  options?: { label: string }[] | null
}

type AnswerInput = {
  question: string
  value: string | string[]
}

const validateSubmission: CollectionBeforeChangeHook = async ({ data, operation, req }) => {
  if (operation !== 'create' || !data) return data
  if (!req.user || !isAuthenticated({ req })) {
    throw new APIError('Only signed-in users can submit surveys.', 403)
  }

  const surveyID = data.survey
  if (typeof surveyID !== 'number' && typeof surveyID !== 'string') {
    throw new APIError('Choose a survey.', 400)
  }

  const survey = await req.payload.findByID({
    collection: 'surveys',
    id: surveyID,
    depth: 0,
    overrideAccess: true,
  })
  const now = Date.now()
  if (
    survey.status !== 'published' ||
    Date.parse(survey.startsAt) > now ||
    Date.parse(survey.endsAt) < now
  ) {
    throw new APIError('This survey is not currently open.', 400)
  }

  const answers = data.answers as AnswerInput[] | undefined
  const questions = survey.questions as Question[] | undefined
  if (!Array.isArray(questions) || !Array.isArray(answers)) {
    throw new APIError('Provide an answer for each required question.', 400)
  }

  const seen = new Set<string>()
  const snapshots = answers.map((answer) => {
    const question = questions.find((item) => item.id === answer.question)
    if (!question || seen.has(answer.question)) {
      throw new APIError('An answer refers to an invalid question.', 400)
    }
    seen.add(answer.question)

    let answerValue: string | string[] = answer.value
    if (question.type === 'multiselect' && typeof answerValue === 'string') {
      try {
        const parsed: unknown = JSON.parse(answerValue)
        answerValue =
          Array.isArray(parsed) &&
          parsed.every((value): value is string => typeof value === 'string')
            ? parsed
            : answerValue
      } catch {
        // Invalid serialized values are rejected by the option validation below.
      }
    }

    const values = Array.isArray(answerValue) ? answerValue : [answerValue]
    const nonEmpty =
      values.every((value) => typeof value === 'string') &&
      values.some((value) => value.trim().length > 0)
    if (question.required && !nonEmpty) {
      throw new APIError(`“${question.prompt}” requires an answer.`, 400)
    }
    if (!nonEmpty && values.every((value) => typeof value === 'string' && !value.trim())) {
      return {
        question: answer.question,
        prompt: question.prompt,
        type: question.type,
        value: question.type === 'multiselect' ? [] : '',
      }
    }

    if (question.type === 'text' || question.type === 'textarea') {
      if (typeof answerValue !== 'string') throw new APIError('Enter text for this question.', 400)
    } else {
      const selected = Array.isArray(answerValue) ? answerValue : [answerValue]
      const options = question.options?.map(({ label }) => label) ?? []
      if (
        (question.type === 'select' && selected.length !== 1) ||
        selected.some((value) => typeof value !== 'string' || !options.includes(value)) ||
        (question.type === 'multiselect' && !Array.isArray(answerValue))
      ) {
        throw new APIError('Select valid options for this question.', 400)
      }
    }

    return {
      question: answer.question,
      prompt: question.prompt,
      type: question.type,
      value: Array.isArray(answerValue) ? JSON.stringify(answerValue) : answerValue,
    }
  })

  for (const question of questions) {
    if (question.required && !seen.has(question.id ?? '')) {
      throw new APIError(`“${question.prompt}” requires an answer.`, 400)
    }
  }

  if (!survey.allowDuplicateSubmissions) {
    const existing = await req.payload.find({
      collection: 'submissions',
      where: {
        and: [{ survey: { equals: survey.id } }, { user: { equals: req.user.id } }],
      },
      limit: 1,
      overrideAccess: true,
    })
    if (existing.totalDocs > 0) {
      throw new APIError('You have already submitted this survey.', 409)
    }
  }

  data.user = req.user.id
  data.answers = snapshots
  return data
}

export const Submissions: CollectionConfig = {
  slug: 'submissions',
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['survey', 'user', 'submittedAt'],
    group: 'Surveys',
  },
  access: {
    admin: isAdmin,
    create: isAuthenticated,
    read: ({ req }) => (isAdmin({ req }) ? true : { user: { equals: req.user?.id } }),
    update: () => false,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [validateSubmission],
    beforeOperation: [
      ({ args, operation }) => {
        if (operation === 'create' && args.data && typeof args.data === 'object') {
          delete (args.data as Record<string, unknown>).submittedAt
        }
      },
    ],
  },
  fields: [
    {
      name: 'survey',
      type: 'relationship',
      relationTo: 'surveys',
      required: true,
      index: true,
      access: { update: () => false },
    },
    {
      name: 'user',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      index: true,
      access: { create: () => false, update: () => false },
    },
    {
      name: 'answers',
      type: 'array',
      required: true,
      minRows: 1,
      access: { update: () => false },
      fields: [
        { name: 'question', type: 'text', required: true },
        { name: 'prompt', type: 'text', required: true },
        {
          name: 'type',
          type: 'select',
          required: true,
          options: ['text', 'textarea', 'select', 'multiselect'],
        },
        {
          name: 'value',
          type: 'textarea',
          required: true,
        },
      ],
    },
    {
      name: 'submittedAt',
      type: 'date',
      required: true,
      defaultValue: () => new Date().toISOString(),
      access: { create: () => false, update: () => false },
    },
  ],
  timestamps: false,
  versions: false,
}
