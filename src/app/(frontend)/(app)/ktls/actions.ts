'use server'

import {
  saveKTLDetails as saveKTLDetailsImpl,
  saveProfilingDate as saveProfilingDateImpl,
  saveProfileDraft as saveProfileDraftImpl,
  submitKTLProfile as submitKTLProfileImpl,
} from '@/data/mutations/ktls'

export type { KTLFormState } from '@/data/mutations/ktls'

export async function saveKTLDetails(...args: Parameters<typeof saveKTLDetailsImpl>) {
  return saveKTLDetailsImpl(...args)
}

export async function saveProfilingDate(...args: Parameters<typeof saveProfilingDateImpl>) {
  return saveProfilingDateImpl(...args)
}

export async function saveProfileDraft(...args: Parameters<typeof saveProfileDraftImpl>) {
  return saveProfileDraftImpl(...args)
}

export async function submitKTLProfile(...args: Parameters<typeof submitKTLProfileImpl>) {
  return submitKTLProfileImpl(...args)
}
