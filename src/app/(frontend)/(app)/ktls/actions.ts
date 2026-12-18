'use server'

import config from '@payload-config'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'
import { requireUser } from '@/lib/auth/requireUser'
import { relationID } from '@/access/ktl'

export type KTLFormState = { error?: string; message?: string; fieldErrors?: Record<string, string> }

const value = (data: FormData, key: string) => String(data.get(key) ?? '').trim()

export async function saveKTLDetails(
  _previous: KTLFormState,
  data: FormData,
): Promise<KTLFormState> {
  const user = await requireUser()
  if (user.active === false) return { error: 'You do not have access to KTL records.' }
  const id = Number(value(data, 'id'))
  const payload = await getPayload({ config })
  const parsed = {
    name: value(data, 'name'),
    specialty: Number(value(data, 'specialty')),
    market: Number(value(data, 'market')),
    institution: value(data, 'institution'),
    domain: value(data, 'domain'),
    tier: value(data, 'tier'),
    dateOfProfiling: value(data, 'dateOfProfiling'),
  }
  if (!parsed.dateOfProfiling) parsed.dateOfProfiling = new Date().toISOString().slice(0, 10)
  const errors: Record<string, string> = {}
  if (!parsed.name) errors.name = 'Enter the KTL name.'
  if (!Number.isSafeInteger(parsed.specialty) || parsed.specialty < 1)
    errors.specialty = 'Choose a specialty.'
  if (!Number.isSafeInteger(parsed.market) || parsed.market < 1) errors.market = 'Choose a market.'
  if (!parsed.institution) errors.institution = 'Enter an institution.'
  if (!['gain', 'skin', 'both'].includes(parsed.domain)) errors.domain = 'Choose a domain.'
  if (!['lt', 'lmt', 'ascent', 'apex', 'edge'].includes(parsed.tier)) errors.tier = 'Choose a tier.'
  if (!parsed.dateOfProfiling || Number.isNaN(Date.parse(parsed.dateOfProfiling)))
    errors.dateOfProfiling = 'Choose a valid profiling date.'
  if (parsed.domain === 'skin' && parsed.tier === 'ascent')
    errors.tier = 'ASCENT is not available for SKIN-only KTLs.'
  if (Object.keys(errors).length) return { fieldErrors: errors }
  try {
    if (id)
      await payload.findByID({ collection: 'ktls', id, user, overrideAccess: false, depth: 0 })
    const duplicates = await payload.find({
      collection: 'ktls',
      user,
      overrideAccess: false,
      limit: 2,
      depth: 0,
      where: {
        and: [
          { name: { equals: parsed.name } },
          { market: { equals: parsed.market } },
          ...(id ? [{ id: { not_equals: id } }] : []),
        ],
      },
    })
    if (duplicates.totalDocs)
      return {
        error: `A KTL named ${parsed.name} already exists in this market. Open that record before creating another.`,
      }
    if (id) {
      await payload.update({
        collection: 'ktls',
        id,
        data: parsed as never,
        user,
        overrideAccess: false,
      })
      revalidatePath('/ktls')
      revalidatePath('/overview')
      revalidatePath(`/ktls/${id}/profile`)
      redirect(`/ktls/${id}/profile`)
    }
    const created = await payload.create({
      collection: 'ktls',
      data: { ...parsed, profileStatus: 'not-started' } as never,
      user,
      overrideAccess: false,
    })
    revalidatePath('/ktls')
    revalidatePath('/overview')
    redirect(`/ktls/${created.id}/profile`)
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'digest' in error &&
      String(error.digest).startsWith('NEXT_REDIRECT')
    )
      throw error
    return { error: error instanceof Error ? error.message : 'Could not save KTL details.' }
  }
}

export async function saveProfilingDate(ktlID: number, dateOfProfiling: string): Promise<KTLFormState> {
  const user = await requireUser()
  if (user.active === false) return { error: 'You do not have access to KTL records.' }
  if (!Number.isSafeInteger(ktlID) || ktlID < 1) return { error: 'This profile link is invalid.' }
  if (!dateOfProfiling || Number.isNaN(Date.parse(dateOfProfiling)))
    return { error: 'Choose a valid profiling date.' }
  const payload = await getPayload({ config })
  try {
    await payload.update({
      collection: 'ktls',
      id: ktlID,
      data: { dateOfProfiling },
      user,
      overrideAccess: false,
    })
    revalidatePath(`/ktls/${ktlID}`)
    revalidatePath(`/ktls/${ktlID}/profile`)
    return { message: 'Profiling date saved.' }
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'Could not save the profiling date.' }
  }
}

export async function saveProfileDraft(
  _previous: KTLFormState,
  data: FormData,
): Promise<KTLFormState> {
  const user = await requireUser()
  if (user.active === false) return { error: 'You do not have access to KTL profiles.' }
  const ktlID = Number(value(data, 'ktl'))
  const payload = await getPayload({ config })
  try {
    if (!Number.isSafeInteger(ktlID) || ktlID < 1) return { error: 'This profile link is invalid.' }
    const ktl = await payload.findByID({
      collection: 'ktls',
      id: ktlID,
      user,
      overrideAccess: false,
      depth: 0,
    })
    const draftResult = await payload.find({
      collection: 'ktl-profile-drafts',
      where: { ktl: { equals: ktlID } },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    const draft = draftResult.docs[0]
    const answers = data
      .getAll('answer')
      .map(String)
      .filter(Boolean)
      .map((entry) => {
        const [question, level] = entry.split(':')
        return { question: Number(question), level: Number(level) }
      })
    if (
      answers.some(
        (answer) =>
          !Number.isSafeInteger(answer.question) ||
          !Number.isInteger(answer.level) ||
          answer.level < 0 ||
          answer.level > 4,
      )
    )
      return { error: 'An answer selection is invalid. Review the questionnaire and try again.' }
    const products = (kind: string) => data.getAll(kind).map(Number).filter(Number.isSafeInteger)
    const profile = {
      ktl: ktlID,
      market: relationID(ktl.market),
      editor: user.id,
      answers,
      ...(data.has('competitorProducts')
        ? { competitorProducts: products('competitorProducts') }
        : {}),
      ...(data.has('axProducts') ? { axProducts: products('axProducts') } : {}),
      ...(data.has('cxProducts') ? { cxProducts: products('cxProducts') } : {}),
      ...(data.has('rxProducts') ? { rxProducts: products('rxProducts') } : {}),
    }
    if (draft)
      await payload.update({
        collection: 'ktl-profile-drafts',
        id: draft.id,
        data: profile as never,
        user,
        overrideAccess: false,
      })
    else
      await payload.create({
        collection: 'ktl-profile-drafts',
        data: profile as never,
        user,
        overrideAccess: false,
      })
    revalidatePath('/ktls')
    revalidatePath('/overview')
    revalidatePath(`/ktls/${ktlID}`)
    revalidatePath(`/ktls/${ktlID}/profile`)
    return { message: 'Draft saved. Your submitted results remain unchanged until submission.' }
  } catch (error) {
    return {
      error:
        error instanceof Error
          ? error.message.replace(/^Error:\s*/, '')
          : 'Could not save this draft.',
    }
  }
}

export async function submitKTLProfile(
  _previous: KTLFormState,
  data: FormData,
): Promise<KTLFormState> {
  const user = await requireUser()
  if (user.active === false) return { error: 'You do not have access to submit KTL profiles.' }
  const ktlID = Number(value(data, 'ktl'))
  const payload = await getPayload({ config })
  try {
    if (!Number.isSafeInteger(ktlID) || ktlID < 1) return { error: 'This profile link is invalid.' }
    const ktl = await payload.findByID({
      collection: 'ktls',
      id: ktlID,
      user,
      overrideAccess: false,
      depth: 0,
    })
    const draftResult = await payload.find({
      collection: 'ktl-profile-drafts',
      where: { ktl: { equals: ktlID } },
      limit: 1,
      depth: 0,
      user,
      overrideAccess: false,
    })
    const draft = draftResult.docs[0]
    if (draft && relationID(draft.editor) !== user.id && user.role !== 'admin')
      return { error: 'This profile is being updated by someone else.' }
    const answers = data
      .getAll('answer')
      .map(String)
      .filter(Boolean)
      .map((entry) => {
        const [question, level] = entry.split(':')
        return { question: Number(question), level: Number(level) }
      })
    if (
      answers.some(
        (answer) =>
          !Number.isSafeInteger(answer.question) ||
          !Number.isInteger(answer.level) ||
          answer.level < 0 ||
          answer.level > 4,
      )
    )
      return { error: 'An answer selection is invalid. Review the questionnaire and try again.' }
    const products = (kind: string) => data.getAll(kind).map(Number).filter(Number.isSafeInteger)
    const submission = await payload.create({
      collection: 'ktl-submissions',
      data: {
        ktl: ktlID,
        market: relationID(ktl.market),
        submittedBy: user.id,
        submittedAt: new Date().toISOString(),
        answers,
        ...(data.has('competitorProducts')
          ? { competitorProducts: products('competitorProducts') }
          : {}),
        ...(data.has('axProducts') ? { axProducts: products('axProducts') } : {}),
        ...(data.has('cxProducts') ? { cxProducts: products('cxProducts') } : {}),
        ...(data.has('rxProducts') ? { rxProducts: products('rxProducts') } : {}),
        result: {},
        ruleVersion: 0,
      } as never,
      user,
      overrideAccess: false,
    })
    revalidatePath('/ktls')
    revalidatePath('/overview')
    redirect(`/ktls/${ktlID}?submitted=${submission.id}`)
  } catch (error) {
    if (
      error &&
      typeof error === 'object' &&
      'digest' in error &&
      String(error.digest).startsWith('NEXT_REDIRECT')
    )
      throw error
    return {
      error:
        error instanceof Error
          ? error.message.replace(/^Error:\s*/, '')
          : 'Could not submit this profile.',
    }
  }
}
