'use server'

import {
  saveScoringAction as saveScoringActionImpl,
  restoreScoringAction as restoreScoringActionImpl,
} from '@/data/mutations/scoring'

export async function saveScoringAction(...args: Parameters<typeof saveScoringActionImpl>) {
  return saveScoringActionImpl(...args)
}

export async function restoreScoringAction(...args: Parameters<typeof restoreScoringActionImpl>) {
  return restoreScoringActionImpl(...args)
}
