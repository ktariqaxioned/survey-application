'use server'

import config from '@payload-config'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'

export type SubmissionState = { error?: string; success?: boolean }

export async function submitSurvey(
  _previous: SubmissionState,
  formData: FormData,
): Promise<SubmissionState> {
  const user = await requireUser()
  const surveyID = Number(formData.get('survey'))
  if (!Number.isSafeInteger(surveyID) || surveyID < 1)
    return { error: 'This survey link is invalid.' }

  const payload = await getPayload({ config })
  const survey = await payload.findByID({
    collection: 'surveys',
    id: surveyID,
    overrideAccess: false,
    user,
  })
  const answers =
    survey.questions?.map((question) => {
      const raw = formData.getAll(`question:${question.id}`)
      return {
        question: question.id ?? '',
        prompt: question.prompt,
        type: question.type,
        value:
          question.type === 'multiselect' ? JSON.stringify(raw.map(String)) : String(raw[0] ?? ''),
      }
    }) ?? []

  try {
    await payload.create({
      collection: 'submissions',
      data: {
        survey: surveyID,
        user: user.id,
        answers,
        submittedAt: new Date().toISOString(),
      },
      user,
      overrideAccess: false,
      draft: false,
    })
    return { success: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Your submission could not be saved.'
    return { error: message.replace(/^Error:\s*/, '') }
  }
}
